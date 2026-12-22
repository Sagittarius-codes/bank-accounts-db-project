"""Section 5 - Normalisation to BCNF."""
from docx.shared import Pt, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from rpt_helpers import data_table, code_block, cap, para, bullet, numbered, page_break


def build_section_5(doc):
    doc.add_heading("5. Normalisation to BCNF", level=1)
    para(doc,
         "This section starts from a single, realistic banking spreadsheet \u2014 the kind of table a branch "
         "clerk would keep \u2014 and normalises it step by step to BCNF. At every step the anomalies that the "
         "step removes are named, and the final relations are shown to be exactly the twelve tables of "
         "Section 4.")

    doc.add_heading("5.1 Unnormalised Form (UNF)", level=2)
    para(doc, "The starting point is one wide relation, `BANKING_RECORD`, that records everything a branch "
              "knows about an account, its owners and its transactions in a single row:")
    code_block(doc, """BANKING_RECORD (
    AccountNo, AccountType, InterestRate, OverdraftLimit, Balance,
    BranchID, BranchName, BranchStreet, BranchCity,
    ManagerID, ManagerName,
    CustomerID, CustomerName, CustomerEmail, CustomerDOB,
    CustomerPhones,                       -- repeating group: '0300-...; 051-...'
    OwnershipType,
    TransIDs, TransDates, Amounts, TransTypes, InitiatorNames
)                                         -- repeating group: many transactions""")
    para(doc, "A single row therefore looks like this (only the essential columns are shown):")
    data_table(
        doc,
        ["AccountNo", "Type", "Rate", "Balance", "Branch", "City", "Customer", "Phones", "Transactions"],
        [
            ["1000", "Savings", "8.50", "250,000", "Islamabad Blue Area", "Islamabad",
             "1 Ahmed Khan; 5 Omar Farooq", "0300-5112233; 051-2824411",
             "5000/50,000/Deposit; 5001/15,000/Withdrawal; 5002/25,000/Transfer"],
        ],
        widths=[0.62, 0.6, 0.42, 0.6, 1.15, 0.7, 1.0, 0.85, 1.56],
        size=7.4,
        caption="Table 5.1 \u2014 One row of the UNF relation: two owners, two phones and three transactions packed into one row.",
    )
    para(doc, "**Anomalies present at UNF:**")
    for b in [
        "**Insert anomaly** \u2014 a new customer who has not opened an account cannot be recorded, because a row needs an `AccountNo`.",
        "**Update anomaly** \u2014 the branch city is repeated on every account of that branch and on every transaction of those accounts; one correction must be applied in many rows, and a missed row leaves the database self-contradictory.",
        "**Delete anomaly** \u2014 deleting the last transaction of an account destroys the account, its owners and their phone numbers along with it.",
        "**Not even atomic** \u2014 `CustomerPhones` and the transaction list hold several values in one cell, so the relation has no well-defined primary key.",
    ]:
        bullet(doc, b)

    doc.add_heading("5.2 First Normal Form (1NF)", level=2)
    para(doc, "**Rule:** every attribute must hold a single atomic value, and no repeating groups are allowed.")
    para(doc, "Two repeated groups are extracted into their own relations, one row per value:")
    data_table(
        doc,
        ["New relation", "Key", "What moved out"],
        [
            ["CUSTOMER_PHONE(CustomerID, PhoneNumber, PhoneType)", "(CustomerID, PhoneNumber)", "The `CustomerPhones` list"],
            ["TRANSACTION_LOG(TransID, AccountNo, TransDate, Amount, TransType)", "TransID", "The `TransIDs/TransDates/Amounts/TransTypes` list"],
        ],
        widths=[3.0, 1.75, 1.75],
        size=8.4,
        caption="Table 5.2 \u2014 Repeating groups removed in 1NF.",
    )
    para(doc, "What remains is `ACCOUNT_OWNER_DETAIL` with the composite key "
              "`(AccountNo, CustomerID)`:")
    code_block(doc, """ACCOUNT_OWNER_DETAIL (
    AccountNo, CustomerID, OwnershipType,
    AccountType, InterestRate, OverdraftLimit, Balance,
    BranchID, BranchName, BranchStreet, BranchCity, ManagerID, ManagerName,
    CustomerName, CustomerEmail, CustomerDOB
)
KEY: (AccountNo, CustomerID)""")
    para(doc, "The relation is now in 1NF, but every non-key attribute still depends on only *part* of the "
              "composite key, which is the definition of a 2NF violation. **Anomaly still present:** the "
              "balance of account 1000 is stored once per owner, so a deposit must update two rows; if one "
              "update is missed the two owners disagree about the balance of the same account.")

    doc.add_heading("5.3 Second Normal Form (2NF)", level=2)
    para(doc, "**Rule:** the relation must be in 1NF and every non-key attribute must depend on the "
              "*whole* candidate key, not on part of it.")
    para(doc, "The composite key is `(AccountNo, CustomerID)`, so two partial dependency families exist:")
    code_block(doc, """AccountNo  \u2192 AccountType, InterestRate, OverdraftLimit, Balance,
             BranchID, BranchName, BranchStreet, BranchCity, ManagerID, ManagerName
CustomerID \u2192 CustomerName, CustomerEmail, CustomerDOB, OwnershipType""")
    para(doc, "Splitting on those determinants gives three relations and removes the partial dependencies:")
    data_table(
        doc,
        ["Relation after 2NF", "Key", "Dependencies now honoured"],
        [
            ["ACCOUNT(AccountNo, AccountType, InterestRate, OverdraftLimit, Balance,\nBranchID, BranchName, BranchStreet, BranchCity, ManagerID, ManagerName)", "AccountNo", "All attributes depend on the full key `AccountNo`"],
            ["CUSTOMER(CustomerID, CustomerName, CustomerEmail, CustomerDOB)", "CustomerID", "All attributes depend on `CustomerID`"],
            ["ACCOUNT_OWNER(AccountNo, CustomerID, OwnershipType)", "(AccountNo, CustomerID)", "`OwnershipType` depends on the *pair*, which is why it stays here"],
        ],
        widths=[3.25, 1.2, 2.05],
        size=8.0,
        caption="Table 5.3 \u2014 Partial dependencies removed in 2NF.",
    )
    para(doc, "**Anomaly removed:** the balance is now stored exactly once per account, so the \u201ctwo owners, "
              "two balances\u201d contradiction is impossible. **Anomaly still present:** `ACCOUNT` still carries "
              "`BranchName`, `BranchCity` and `ManagerName`, none of which describe the account itself \u2014 "
              "they describe the branch. This is a transitive dependency.")

    doc.add_heading("5.4 Third Normal Form (3NF)", level=2)
    para(doc, "**Rule:** the relation must be in 2NF and no non-key attribute may depend transitively on "
              "the key (equivalently: for every non-trivial FD X \u2192 A, either X is a superkey or A is prime).")
    para(doc, "`ACCOUNT` contains two transitive chains and one attribute that depends on a *type* rather "
              "than on the account:")
    code_block(doc, """AccountNo \u2192 BranchID \u2192 BranchName, BranchStreet, BranchCity   (transitive)
BranchID  \u2192 ManagerID \u2192 ManagerName                             (transitive)
AccountNo \u2192 AccountType \u2192 InterestRate, OverdraftLimit          (type-dependent)""")
    for s in [
        "The branch attributes are moved to **BRANCH(BranchID, BranchName, Street, City, ManagerID)**, leaving `ACCOUNT` with only `BranchID`.",
        "`ManagerName` is not stored at all: it is derived by joining `BRANCH.ManagerID` to `EMPLOYEE` and then to `PERSON`. Storing a name next to an id would duplicate `PERSON.FirstName/LastName` and break 3NF again.",
        "The type-dependent attributes are moved into the two subtype tables **SAVINGS_ACCOUNT(AccountNo, InterestRate)** and **CHECKING_ACCOUNT(AccountNo, OverdraftLimit)**. A savings account has no overdraft limit and a checking account has no interest rate, so a single wide table would be full of meaningless `NULL`s.",
        "`EMPLOYEE` is split from `PERSON` for the same reason: `Salary` and `HireDate` depend on the *employment*, not on the human being.",
    ]:
        bullet(doc, s)
    para(doc, "**Anomalies removed:** the branch city is now stored once per branch (a city correction is a "
              "single-row update), a manager rename is a single-row update in `PERSON`, and a savings account "
              "can no longer accidentally carry an overdraft limit. **Remaining question:** are there any "
              "determinants left that are not superkeys? That is the BCNF test.")

    doc.add_heading("5.5 Boyce\u2013Codd Normal Form (BCNF)", level=2)
    para(doc, "**Rule:** the relation must be in 3NF and for **every** non-trivial functional dependency "
              "X \u2192 Y, X must be a superkey. BCNF is stricter than 3NF only when a relation has two or "
              "more overlapping candidate keys and a non-key attribute determines part of a key.")
    para(doc, "Checking each of the twelve relations:")
    data_table(
        doc,
        ["Relation", "Non-trivial FDs", "Candidate key(s)", "Determinant is a superkey?", "BCNF"],
        [
            ["PERSON", "PersonID \u2192 FirstName, LastName, DOB", "{PersonID}", "Yes", "Yes"],
            ["CUSTOMER", "CustomerID \u2192 PersonID, Email\nPersonID \u2192 CustomerID, Email\nEmail \u2192 CustomerID, PersonID",
             "{CustomerID}, {PersonID}, {Email}", "Yes (all three are keys)", "Yes"],
            ["CUSTOMER_PHONE", "(CustomerID, PhoneNumber) \u2192 PhoneType", "{CustomerID, PhoneNumber}", "Yes", "Yes"],
            ["EMPLOYEE", "EmployeeID \u2192 PersonID, HireDate, Salary, BranchID\nPersonID \u2192 EmployeeID, \u2026",
             "{EmployeeID}, {PersonID}", "Yes", "Yes"],
            ["BRANCH", "BranchID \u2192 BranchName, Street, City, ManagerID\nManagerID \u2192 BranchID, BranchName, Street, City",
             "{BranchID}, {ManagerID}", "Yes (both are keys)", "Yes"],
            ["ACCOUNT", "AccountNo \u2192 BranchID, Balance", "{AccountNo}", "Yes", "Yes"],
            ["SAVINGS_ACCOUNT", "AccountNo \u2192 InterestRate", "{AccountNo}", "Yes", "Yes"],
            ["CHECKING_ACCOUNT", "AccountNo \u2192 OverdraftLimit", "{AccountNo}", "Yes", "Yes"],
            ["ACCOUNT_OWNER", "(AccountNo, PersonID) \u2192 OwnershipType", "{AccountNo, PersonID}", "Yes", "Yes"],
            ["TRANSACTION_INITIATOR", "InitiatorID \u2192 CustomerID, EmployeeID\nCustomerID \u2192 InitiatorID, EmployeeID\nEmployeeID \u2192 InitiatorID, CustomerID",
             "{InitiatorID}, {CustomerID}, {EmployeeID}", "Yes (all three are keys)", "Yes"],
            ["TRANSACTION_LOG", "TransID \u2192 AccountNo, TransDate, Amount, TransType, InitiatorID", "{TransID}", "Yes", "Yes"],
            ["LOAN", "LoanNo \u2192 BranchID, PersonID, Amount, InterestRate", "{LoanNo}", "Yes", "Yes"],
        ],
        widths=[1.25, 2.15, 1.25, 1.15, 0.6],
        size=7.4,
        caption="Table 5.4 \u2014 Functional dependencies, candidate keys and the BCNF test for every relation.",
    )

    doc.add_heading("5.6 Two subtle cases, explained", level=2)
    para(doc, "**BRANCH has two candidate keys, and that is fine.** `BranchID` determines `ManagerID` (a "
              "branch has one manager) and `ManagerID` determines `BranchID` (a manager manages one branch). "
              "This is the textbook \u201ceach branch has one manager, each manager runs one branch\u201d case. "
              "It looks circular, but BCNF only asks whether each determinant is a superkey \u2014 and both "
              "`BranchID` and `ManagerID` are candidate keys thanks to the `UNIQUE` constraint. The relation "
              "is therefore in BCNF, and no decomposition is needed. Had `ManagerID` *not* been unique, "
              "`ManagerID \u2192 BranchID` would have been a genuine BCNF violation and the schema would have "
              "had to split into `BRANCH(BranchID, \u2026)` and `BRANCH_MANAGER(BranchID, ManagerID)`.")
    para(doc, "**TRANSACTION_INITIATOR has three candidate keys.** `InitiatorID`, `CustomerID` and "
              "`EmployeeID` each determine the whole row, because both role columns are `UNIQUE`. All three "
              "determinants are superkeys, so the union type is in BCNF. Without the two `UNIQUE` "
              "constraints, `CustomerID \u2192 InitiatorID` would not hold and the relation would merely be "
              "in 3NF.")

    doc.add_heading("5.7 A variant that would have violated BCNF (and was rejected)", level=2)
    para(doc, "To show that the BCNF check is not vacuous, consider an extension the bank might ask for: "
              "**loan guarantors**, where each loan may have guarantors and each guarantor vouches for "
              "exactly one person. The tempting single-table design is:")
    code_block(doc, """LOAN_GUARANTOR (LoanNo, PersonID, GuarantorID)
FDs:  (LoanNo, PersonID) \u2192 GuarantorID
      GuarantorID \u2192 PersonID          -- a guarantor backs only one person
Candidate keys: {LoanNo, PersonID}  and  {LoanNo, GuarantorID}""")
    para(doc, "`GuarantorID \u2192 PersonID` has a determinant that is **not** a superkey, so the relation is "
              "in 3NF (because `PersonID` is prime) but **not** in BCNF. The consequence is a real anomaly: "
              "the same guarantor\u2019s person link is repeated for every loan they back, and a correction "
              "can be applied to some rows but not others. The BCNF decomposition splits the determinant out:")
    code_block(doc, """LOAN_GUARANTOR (LoanNo, GuarantorID)      -- key: (LoanNo, GuarantorID)
GUARANTOR      (GuarantorID, PersonID)   -- key: GuarantorID""")
    para(doc, "This variant is documented but **not implemented**: the project brief fixes the twelve tables, "
              "and adding guarantors would change the required table list. It is included here because it "
              "demonstrates the one situation where 3NF and BCNF disagree, which is exactly what the BCNF "
              "step is meant to test.")

    doc.add_heading("5.8 Assumptions Behind the Dependencies", level=2)
    para(doc, "A functional dependency is a claim about the real world, not about the current rows. The "
              "claims used above are:")
    data_table(
        doc,
        ["#", "Assumption", "Consequence in the schema"],
        [
            ["A1", "An account number identifies exactly one account, and an account belongs to exactly one branch.", "`AccountNo` is the PK of ACCOUNT; `BranchID` is NOT NULL."],
            ["A2", "A branch has at most one manager, and a manager manages at most one branch.", "`BRANCH.ManagerID` is UNIQUE (1:1) and nullable."],
            ["A3", "An employee works at exactly one branch at a time.", "`EMPLOYEE.BranchID` is a single FK (nullable only for bootstrap)."],
            ["A4", "A person has at most one customer record and at most one employee record, but may have both.", "`PersonID` UNIQUE in each subtype; no constraint links the two."],
            ["A5", "A customer e-mail address is unique across the bank.", "`CUSTOMER.Email` UNIQUE."],
            ["A6", "A customer may have zero or more phone numbers; the same number may be shared by two customers.", "`CUSTOMER_PHONE` keyed by `(CustomerID, PhoneNumber)`, not by number alone."],
            ["A7", "Every transaction belongs to exactly one account, and its amount is always positive; direction is carried by `TransType`.", "`AccountNo NOT NULL`, `Amount > 0`, `TransType` CHECK."],
            ["A8", "A transaction is initiated by at most one party; a party may initiate many transactions.", "`InitiatorID` nullable FK on the many side."],
            ["A9", "An initiator is either a customer or an employee \u2014 never both, never neither.", "Exclusive-OR CHECK on `TRANSACTION_INITIATOR`."],
            ["A10", "Balance is stored, not derived, and is never negative; overdraft capacity is a separate attribute.", "`Balance >= 0`, `OverdraftLimit >= 0`."],
            ["A11", "Interest rates are stored as percentages (8.50 means 8.5%).", "`NUMBER(5,2)` with `>= 0`."],
            ["A12", "Ownership type is a property of the person\u2013account pair, not of either entity.", "`OwnershipType` lives in `ACCOUNT_OWNER`."],
            ["A13", "A loan belongs to one branch and one borrower; a person may hold several loans.", "`LOAN` FKs NOT NULL, no UNIQUE on `PersonID`."],
            ["A14", "Phone numbers must preserve country codes and leading zeros.", "`VARCHAR2`, never `NUMBER`."],
        ],
        widths=[0.35, 3.05, 3.1],
        size=7.7,
        caption="Table 5.5 \u2014 The assumptions that justify every functional dependency.",
    )

    doc.add_heading("5.9 Anomalies Removed, Step by Step", level=2)
    data_table(
        doc,
        ["Step", "Anomaly that existed", "Anomaly removed by", "How it shows up in the data"],
        [
            ["UNF \u2192 1NF", "Several phones and transactions inside one cell", "`CUSTOMER_PHONE` and `TRANSACTION_LOG`",
             "Customer 101 now has two phone rows instead of one cell."],
            ["1NF \u2192 2NF", "Balance repeated once per account owner", "Split on `AccountNo` and `CustomerID`",
             "Account 1000 stores 250,000 once, not once for Ahmed and once for Omar."],
            ["2NF \u2192 3NF", "Branch city repeated per account; manager name repeated per branch", "`BRANCH` extracted; `ManagerName` derived",
             "Islamabad is stored once, in branch 1."],
            ["2NF \u2192 3NF", "Savings accounts carried a meaningless overdraft limit", "`SAVINGS_ACCOUNT` / `CHECKING_ACCOUNT`",
             "Account 1000 has a rate and no overdraft column at all."],
            ["3NF \u2192 BCNF", "Guarantor\u2019s person link repeated per loan (rejected variant)", "Decomposition into `LOAN_GUARANTOR` + `GUARANTOR`",
             "Not implemented \u2014 documented in 5.7."],
        ],
        widths=[0.85, 2.15, 1.75, 1.75],
        size=7.9,
        caption="Table 5.6 \u2014 Which anomaly each normal form removed.",
    )
