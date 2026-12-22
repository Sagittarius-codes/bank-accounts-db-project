"""
Local cross-check of the Bank Accounts & Transactions project.

Replays the real sql/data.sql, sql/queries.sql and sql/constraint_tests.sql
against an equivalent SQLite schema (SQLite stands in for Oracle: this is a
logic check, NOT an Oracle execution).

- Oracle sequences (seq_person.NEXTVAL, ...) are emulated with counters.
- TO_DATE('YYYY-MM-DD','YYYY-MM-DD') literals become ISO date strings.
- MINUS becomes EXCEPT.
- Referential actions, UNIQUE/CHECK constraints and the disjointness
  triggers are mirrored in SQLite.
"""
import re
import sqlite3
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SQL_DIR = ROOT / "sql"

EXPECTED_COUNTS = {
    "PERSON": 30, "CUSTOMER": 16, "CUSTOMER_PHONE": 17, "EMPLOYEE": 8,
    "BRANCH": 3, "ACCOUNT": 13, "SAVINGS_ACCOUNT": 7, "CHECKING_ACCOUNT": 6,
    "ACCOUNT_OWNER": 17, "TRANSACTION_INITIATOR": 5, "TRANSACTION_LOG": 33,
    "LOAN": 8,
}

SEQUENCES = {"seq_person": 1, "seq_account": 1000, "seq_trans": 5000}

SCHEMA = """
CREATE TABLE PERSON (
    PersonID   INTEGER PRIMARY KEY,
    FirstName  TEXT NOT NULL,
    LastName   TEXT NOT NULL,
    DOB        TEXT
);
CREATE TABLE CUSTOMER (
    CustomerID INTEGER PRIMARY KEY,
    PersonID   INTEGER NOT NULL UNIQUE,
    Email      TEXT UNIQUE,
    FOREIGN KEY (PersonID) REFERENCES PERSON(PersonID)
);
CREATE TABLE CUSTOMER_PHONE (
    CustomerID  INTEGER NOT NULL,
    PhoneNumber TEXT NOT NULL,
    PhoneType   TEXT NOT NULL CHECK (PhoneType IN ('Mobile','Home','Work')),
    PRIMARY KEY (CustomerID, PhoneNumber),
    FOREIGN KEY (CustomerID) REFERENCES CUSTOMER(CustomerID) ON DELETE CASCADE
);
CREATE TABLE EMPLOYEE (
    EmployeeID INTEGER PRIMARY KEY,
    PersonID   INTEGER NOT NULL UNIQUE,
    HireDate   TEXT NOT NULL,
    Salary     REAL NOT NULL CHECK (Salary > 0),
    FOREIGN KEY (PersonID) REFERENCES PERSON(PersonID)
);
CREATE TABLE BRANCH (
    BranchID   INTEGER PRIMARY KEY,
    BranchName TEXT NOT NULL,
    Street     TEXT,
    City       TEXT,
    ManagerID  INTEGER UNIQUE,
    FOREIGN KEY (ManagerID) REFERENCES EMPLOYEE(EmployeeID) ON DELETE SET NULL
);
ALTER TABLE EMPLOYEE ADD COLUMN BranchID INTEGER REFERENCES BRANCH(BranchID) ON DELETE SET NULL;
CREATE TABLE ACCOUNT (
    AccountNo INTEGER PRIMARY KEY,
    BranchID  INTEGER NOT NULL,
    Balance   REAL NOT NULL DEFAULT 0 CHECK (Balance >= 0),
    FOREIGN KEY (BranchID) REFERENCES BRANCH(BranchID)
);
CREATE TABLE SAVINGS_ACCOUNT (
    AccountNo    INTEGER PRIMARY KEY,
    InterestRate REAL NOT NULL CHECK (InterestRate >= 0),
    FOREIGN KEY (AccountNo) REFERENCES ACCOUNT(AccountNo) ON DELETE CASCADE
);
CREATE TABLE CHECKING_ACCOUNT (
    AccountNo      INTEGER PRIMARY KEY,
    OverdraftLimit REAL NOT NULL DEFAULT 0 CHECK (OverdraftLimit >= 0),
    FOREIGN KEY (AccountNo) REFERENCES ACCOUNT(AccountNo) ON DELETE CASCADE
);
CREATE TABLE ACCOUNT_OWNER (
    AccountNo     INTEGER NOT NULL,
    PersonID      INTEGER NOT NULL,
    OwnershipType TEXT NOT NULL CHECK (OwnershipType IN ('Primary','Joint')),
    PRIMARY KEY (AccountNo, PersonID),
    FOREIGN KEY (AccountNo) REFERENCES ACCOUNT(AccountNo) ON DELETE CASCADE,
    FOREIGN KEY (PersonID)  REFERENCES PERSON(PersonID) ON DELETE CASCADE
);
CREATE TABLE TRANSACTION_INITIATOR (
    InitiatorID INTEGER PRIMARY KEY,
    CustomerID  INTEGER UNIQUE,
    EmployeeID  INTEGER UNIQUE,
    FOREIGN KEY (CustomerID) REFERENCES CUSTOMER(CustomerID),
    FOREIGN KEY (EmployeeID) REFERENCES EMPLOYEE(EmployeeID),
    CHECK ((CustomerID IS NOT NULL AND EmployeeID IS NULL) OR
           (CustomerID IS NULL AND EmployeeID IS NOT NULL))
);
CREATE TABLE TRANSACTION_LOG (
    TransID   INTEGER PRIMARY KEY,
    AccountNo INTEGER NOT NULL,
    TransDate TEXT NOT NULL,
    Amount    REAL NOT NULL CHECK (Amount > 0),
    TransType TEXT NOT NULL CHECK (TransType IN ('Deposit','Withdrawal','Transfer')),
    FOREIGN KEY (AccountNo) REFERENCES ACCOUNT(AccountNo) ON DELETE CASCADE
);
ALTER TABLE TRANSACTION_LOG ADD COLUMN InitiatorID INTEGER
    REFERENCES TRANSACTION_INITIATOR(InitiatorID) ON DELETE SET NULL;
CREATE TABLE LOAN (
    LoanNo       INTEGER PRIMARY KEY,
    BranchID     INTEGER NOT NULL,
    PersonID     INTEGER NOT NULL,
    Amount       REAL NOT NULL CHECK (Amount > 0),
    InterestRate REAL NOT NULL CHECK (InterestRate >= 0),
    FOREIGN KEY (BranchID) REFERENCES BRANCH(BranchID),
    FOREIGN KEY (PersonID) REFERENCES PERSON(PersonID)
);
CREATE TRIGGER trg_savings_disjoint
BEFORE INSERT ON SAVINGS_ACCOUNT FOR EACH ROW
WHEN EXISTS (SELECT 1 FROM CHECKING_ACCOUNT WHERE AccountNo = NEW.AccountNo)
BEGIN SELECT RAISE(ABORT, 'Disjointness violation: exists in CHECKING_ACCOUNT'); END;
CREATE TRIGGER trg_checking_disjoint
BEFORE INSERT ON CHECKING_ACCOUNT FOR EACH ROW
WHEN EXISTS (SELECT 1 FROM SAVINGS_ACCOUNT WHERE AccountNo = NEW.AccountNo)
BEGIN SELECT RAISE(ABORT, 'Disjointness violation: exists in SAVINGS_ACCOUNT'); END;
"""


def strip_comments(sql: str) -> str:
    out, i, n = [], 0, len(sql)
    in_str = False
    while i < n:
        ch = sql[i]
        if in_str:
            out.append(ch)
            if ch == "'":
                if i + 1 < n and sql[i + 1] == "'":
                    out.append("'")
                    i += 2
                    continue
                in_str = False
            i += 1
            continue
        if ch == "'":
            in_str = True
            out.append(ch)
            i += 1
            continue
        if ch == "-" and i + 1 < n and sql[i + 1] == "-":
            while i < n and sql[i] not in "\r\n":
                i += 1
            continue
        if ch == "/" and i + 1 < n and sql[i + 1] == "*":
            i += 2
            while i + 1 < n and not (sql[i] == "*" and sql[i + 1] == "/"):
                i += 1
            i += 2
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def split_statements(sql: str):
    statements, buf, in_str, i, n = [], [], False, 0, len(sql)
    while i < n:
        ch = sql[i]
        if in_str:
            buf.append(ch)
            if ch == "'":
                if i + 1 < n and sql[i + 1] == "'":
                    buf.append("'")
                    i += 2
                    continue
                in_str = False
        elif ch == "'":
            in_str = True
            buf.append(ch)
        elif ch == ";":
            stmt = "".join(buf).strip()
            if stmt:
                statements.append(stmt)
            buf = []
        else:
            buf.append(ch)
        i += 1
    tail = "".join(buf).strip()
    if tail:
        statements.append(tail)
    return statements


def split_values(text: str):
    parts, buf, in_str, depth, i, n = [], [], False, 0, 0, len(text)
    while i < n:
        ch = text[i]
        if in_str:
            buf.append(ch)
            if ch == "'":
                if i + 1 < n and text[i + 1] == "'":
                    buf.append("'")
                    i += 2
                    continue
                in_str = False
        elif ch == "'":
            in_str = True
            buf.append(ch)
        elif ch == "(":
            depth += 1
            buf.append(ch)
        elif ch == ")":
            depth -= 1
            buf.append(ch)
        elif ch == "," and depth == 0:
            parts.append("".join(buf).strip())
            buf = []
        else:
            buf.append(ch)
        i += 1
    if buf:
        parts.append("".join(buf).strip())
    return parts


def eval_value(token: str):
    token = token.strip()
    m = re.fullmatch(r"(seq_\w+)\.NEXTVAL", token, re.IGNORECASE)
    if m:
        name = m.group(1).lower()
        val = SEQUENCES[name]
        SEQUENCES[name] += 1
        return val
    m = re.fullmatch(r"TO_DATE\('([^']*)'\s*,\s*'[^']*'\)", token, re.IGNORECASE)
    if m:
        return m.group(1)
    if token.upper() == "NULL":
        return None
    if token.startswith("'") and token.endswith("'"):
        return token[1:-1].replace("''", "'")
    return float(token) if "." in token else int(token)


def replay_data(con):
    cur = con.cursor()
    sql = strip_comments((SQL_DIR / "data.sql").read_text(encoding="utf-8"))
    applied = 0
    for stmt in split_statements(sql):
        head = stmt.lstrip().upper()
        if head.startswith("SELECT") or head.startswith("COMMIT"):
            continue
        if head.startswith("INSERT"):
            m = re.match(r"INSERT\s+INTO\s+(\w+)\s*\(([^)]*)\)\s*VALUES\s*\((.*)\)\s*$",
                         stmt, re.IGNORECASE | re.DOTALL)
            if not m:
                raise ValueError(f"Unparsed INSERT: {stmt[:120]}")
            table, cols, vals = m.group(1), m.group(2), m.group(3)
            values = [eval_value(v) for v in split_values(vals)]
            placeholders = ", ".join("?" for _ in values)
            cur.execute(f"INSERT INTO {table} ({cols}) VALUES ({placeholders})", values)
        else:
            cur.execute(stmt)
        applied += 1
    con.commit()
    return applied


def load_queries():
    sql = strip_comments((SQL_DIR / "queries.sql").read_text(encoding="utf-8"))
    out = []
    for stmt in split_statements(sql):
        if not stmt.upper().startswith("SELECT"):
            continue
        lines = [ln for ln in stmt.splitlines() if ln.strip() and not ln.strip().startswith("--")]
        title = next((ln.strip(" -") for ln in lines if ln.strip().startswith("--")), None)
        out.append(re.sub(r"\bMINUS\b", "EXCEPT", stmt, flags=re.IGNORECASE))
    return out


def run_negative_tests(con):
    cur = con.cursor()
    sql = strip_comments((SQL_DIR / "constraint_tests.sql").read_text(encoding="utf-8"))
    tests = [s for s in split_statements(sql) if s.upper().startswith("INSERT")]
    passed = 0
    for stmt in tests:
        stmt = re.sub(r"TO_DATE\('([^']*)'\s*,\s*'[^']*'\)", r"'\1'", stmt, flags=re.IGNORECASE)
        try:
            cur.execute(stmt)
            raise AssertionError(f"Constraint test unexpectedly succeeded: {stmt[:90]}")
        except sqlite3.IntegrityError as exc:
            passed += 1
            print(f"  PASS rejected -> {exc}")
    con.rollback()
    return passed


def main():
    con = sqlite3.connect(":memory:")
    con.execute("PRAGMA foreign_keys = ON;")
    con.executescript(SCHEMA)

    applied = replay_data(con)
    print(f"Replayed {applied} statements from data.sql\n")

    print("=== ROW COUNTS AFTER DELETES ===")
    cur = con.cursor()
    ok = True
    for table, expected in EXPECTED_COUNTS.items():
        actual = cur.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
        mark = "OK " if actual == expected else "MISMATCH"
        ok = ok and actual == expected
        print(f"  [{mark}] {table:22s}: {actual:3d} (expected {expected})")
    if not ok:
        raise SystemExit("Row count mismatch!")

    # Invariants
    orphan_primary = cur.execute("""
        SELECT a.AccountNo FROM ACCOUNT a
        LEFT JOIN ACCOUNT_OWNER o ON o.AccountNo = a.AccountNo AND o.OwnershipType = 'Primary'
        WHERE o.AccountNo IS NULL
    """).fetchall()
    assert not orphan_primary, f"Accounts without a Primary owner: {orphan_primary}"
    assert cur.execute("SELECT COUNT(*) FROM ACCOUNT WHERE Balance < 0").fetchone()[0] == 0
    assert cur.execute("SELECT COUNT(*) FROM TRANSACTION_LOG WHERE InitiatorID IS NULL").fetchone()[0] == 0
    print("\nInvariants: every account has a Primary owner, balances >= 0, all transactions have initiators.")

    print("\n=== QUERY RESULTS ===")
    for idx, sql in enumerate(load_queries(), start=1):
        rows = cur.execute(sql).fetchall()
        label = "ABCDEF"[idx - 1]
        print(f"\nQuery {label} -> {len(rows)} row(s):")
        for r in rows:
            print("  ", r)
        assert rows, f"Query {label} returned 0 rows!"

    print("\n=== CONSTRAINT & TRIGGER NEGATIVE TESTS ===")
    n = run_negative_tests(con)
    assert n == 4, f"Expected 4 negative CHECK tests, ran {n}"

    print("\nALL LOCAL CHECKS PASSED!")


if __name__ == "__main__":
    main()
