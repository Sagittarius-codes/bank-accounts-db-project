-- ============================================================================
-- Sample queries for the Oracle SQL playground (37 examples)
-- Generated from frontend/src/oracle/sampleQueries.js
-- Run any statement individually in SQL Developer or the UI playground.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Basic SELECT
-- ---------------------------------------------------------------------------

-- All persons: Projection, ORDER BY and the PERSON supertype.
SELECT PersonID, FirstName, LastName, DOB
FROM   PERSON
ORDER BY PersonID;

-- Branch directory: Concatenating the composite address back into one string.
SELECT BranchID,
       BranchName,
       Street || ', ' || City AS FullAddress
FROM   BRANCH
ORDER BY BranchID;

-- High-interest savings accounts: Filtering the savings subtype with a numeric predicate.
SELECT AccountNo, InterestRate
FROM   SAVINGS_ACCOUNT
WHERE  InterestRate >= 8
ORDER BY InterestRate DESC, AccountNo;

-- Transactions in a date range: ANSI DATE literals and a BETWEEN predicate.
SELECT TransID, AccountNo, TransDate, Amount, TransType
FROM   TRANSACTION_LOG
WHERE  TransDate BETWEEN DATE '2026-09-01' AND DATE '2026-10-31'
ORDER BY TransDate, TransID;

-- Employees by salary: Sorting and limiting rows with FETCH FIRST.
SELECT EmployeeID, HireDate, Salary
FROM   EMPLOYEE
ORDER BY Salary DESC
FETCH FIRST 5 ROWS ONLY;

-- ---------------------------------------------------------------------------
-- Joins
-- ---------------------------------------------------------------------------

-- Owners and branch (4 tables): BRANCH → ACCOUNT → ACCOUNT_OWNER → PERSON.
SELECT b.BranchName, b.City, a.AccountNo, a.Balance,
       p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName,
       ao.OwnershipType
FROM   BRANCH b
JOIN   ACCOUNT a        ON a.BranchID   = b.BranchID
JOIN   ACCOUNT_OWNER ao ON ao.AccountNo = a.AccountNo
JOIN   PERSON p         ON p.PersonID   = ao.PersonID
WHERE  b.City = 'Islamabad'
ORDER BY a.AccountNo, ao.OwnershipType DESC, p.PersonID;

-- LEFT JOIN: accounts per customer: Keeps customers who own nothing, counting their accounts.
SELECT c.CustomerID,
       p.FirstName || ' ' || p.LastName AS Customer,
       COUNT(ao.AccountNo) AS Accounts
FROM   CUSTOMER c
JOIN   PERSON p        ON p.PersonID  = c.PersonID
LEFT JOIN ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
GROUP BY c.CustomerID, p.FirstName, p.LastName
ORDER BY Accounts, c.CustomerID;

-- Employees, branches and managers: Two joins back to PERSON on the same query.
SELECT e.EmployeeID,
       ep.FirstName || ' ' || ep.LastName AS Employee,
       b.BranchName,
       mp.FirstName || ' ' || mp.LastName AS BranchManager
FROM   EMPLOYEE e
JOIN   PERSON ep ON ep.PersonID = e.PersonID
JOIN   BRANCH b  ON b.BranchID  = e.BranchID
LEFT JOIN EMPLOYEE me ON me.EmployeeID = b.ManagerID
LEFT JOIN PERSON mp   ON mp.PersonID   = me.PersonID
ORDER BY e.EmployeeID;

-- Loans with borrowers and branches: Joining the loan fact table to both of its parents.
SELECT l.LoanNo, p.FirstName || ' ' || p.LastName AS Borrower,
       b.BranchName, b.City, l.Amount, l.InterestRate
FROM   LOAN l
JOIN   PERSON p ON p.PersonID = l.PersonID
JOIN   BRANCH b ON b.BranchID = l.BranchID
ORDER BY l.LoanNo;

-- ---------------------------------------------------------------------------
-- Aggregation
-- ---------------------------------------------------------------------------

-- Balance by city: GROUP BY with COUNT and SUM.
SELECT b.City,
       COUNT(a.AccountNo) AS AccountCount,
       SUM(a.Balance)     AS TotalBalance
FROM   BRANCH b
JOIN   ACCOUNT a ON a.BranchID = b.BranchID
GROUP BY b.City
ORDER BY TotalBalance DESC;

-- Branches over 500,000 (HAVING): Filtering groups after aggregation.
SELECT b.BranchName,
       COUNT(a.AccountNo) AS Accounts,
       SUM(a.Balance)     AS Total
FROM   BRANCH b
JOIN   ACCOUNT a ON a.BranchID = b.BranchID
GROUP BY b.BranchName
HAVING SUM(a.Balance) > 500000
ORDER BY Total DESC;

-- MIN / MAX / AVG / COUNT: The aggregate functions in one row.
SELECT MIN(Balance)  AS MinBalance,
       MAX(Balance)  AS MaxBalance,
       ROUND(AVG(Balance), 2) AS AvgBalance,
       COUNT(*)      AS Accounts
FROM   ACCOUNT;

-- Volume by transaction type: Grouping the transaction log.
SELECT TransType, COUNT(*) AS Cnt, SUM(Amount) AS Total
FROM   TRANSACTION_LOG
GROUP BY TransType
ORDER BY Total DESC;

-- LISTAGG: owners per account: Collapsing a detail set into one delimited string.
SELECT a.AccountNo,
       LISTAGG(p.FirstName || ' ' || p.LastName, ', ')
         WITHIN GROUP (ORDER BY ao.OwnershipType DESC) AS Owners
FROM   ACCOUNT a
JOIN   ACCOUNT_OWNER ao ON ao.AccountNo = a.AccountNo
JOIN   PERSON p         ON p.PersonID   = ao.PersonID
GROUP BY a.AccountNo
ORDER BY a.AccountNo;

-- ---------------------------------------------------------------------------
-- Subqueries
-- ---------------------------------------------------------------------------

-- Accounts above the average balance: Scalar subquery in WHERE and in SELECT.
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName,
       a.AccountNo, a.Balance,
       ROUND((SELECT AVG(Balance) FROM ACCOUNT), 2) AS AvgBalance
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
JOIN   ACCOUNT a        ON a.AccountNo = ao.AccountNo
WHERE  a.Balance > (SELECT AVG(Balance) FROM ACCOUNT)
ORDER BY a.Balance DESC, a.AccountNo, p.PersonID;

-- IN subquery: savings owners: Customers who own at least one savings account.
SELECT CustomerID, PersonID
FROM   CUSTOMER
WHERE  PersonID IN (
         SELECT ao.PersonID
         FROM   ACCOUNT_OWNER ao
         JOIN   SAVINGS_ACCOUNT sa ON sa.AccountNo = ao.AccountNo
       )
ORDER BY CustomerID;

-- EXISTS: persons with loans: Correlated EXISTS stops at the first match.
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS Person
FROM   PERSON p
WHERE  EXISTS (SELECT 1 FROM LOAN l WHERE l.PersonID = p.PersonID)
ORDER BY p.PersonID;

-- NOT EXISTS: persons without accounts: The anti-join pattern, NULL-safe unlike NOT IN.
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS Person
FROM   PERSON p
WHERE  NOT EXISTS (
         SELECT 1 FROM ACCOUNT_OWNER ao WHERE ao.PersonID = p.PersonID
       )
ORDER BY p.PersonID;

-- Scalar subqueries per branch: Two correlated scalar subqueries in the SELECT list.
SELECT b.BranchName,
       (SELECT COUNT(*) FROM ACCOUNT a WHERE a.BranchID = b.BranchID) AS Accounts,
       (SELECT NVL(SUM(a.Balance), 0) FROM ACCOUNT a WHERE a.BranchID = b.BranchID) AS Balance
FROM   BRANCH b
ORDER BY b.BranchID;

-- Inline view (derived table): Aggregating over a subquery in the FROM clause.
SELECT city, ROUND(AVG(balance), 2) AS AvgBalance
FROM   (SELECT b.City AS city, a.Balance AS balance
        FROM   ACCOUNT a JOIN BRANCH b ON b.BranchID = a.BranchID)
GROUP BY city
ORDER BY city;

-- ---------------------------------------------------------------------------
-- Set Operators
-- ---------------------------------------------------------------------------

-- INTERSECT: savings and checking owners: Persons holding both kinds of account.
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   SAVINGS_ACCOUNT sa ON sa.AccountNo = ao.AccountNo
INTERSECT
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao    ON ao.PersonID  = p.PersonID
JOIN   CHECKING_ACCOUNT ca ON ca.AccountNo = ao.AccountNo;

-- MINUS: owners without transactions: Set difference between owners and active owners.
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
MINUS
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   TRANSACTION_LOG tl ON tl.AccountNo = ao.AccountNo;

-- UNION: customers and employees: Union removes duplicates; Ahmed appears twice because of the label.
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS FullName, 'Customer' AS RoleLabel
FROM   CUSTOMER c JOIN PERSON p ON p.PersonID = c.PersonID
UNION
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS FullName, 'Employee' AS RoleLabel
FROM   EMPLOYEE e JOIN PERSON p ON p.PersonID = e.PersonID
ORDER BY 1, 3;

-- UNION ALL: entity counters: Keeps duplicates and is cheaper than UNION.
SELECT 'Customer' AS Role, COUNT(*) AS Cnt FROM CUSTOMER
UNION ALL
SELECT 'Employee', COUNT(*) FROM EMPLOYEE
UNION ALL
SELECT 'Person',   COUNT(*) FROM PERSON
UNION ALL
SELECT 'Account',  COUNT(*) FROM ACCOUNT;

-- ---------------------------------------------------------------------------
-- CTE & Window Functions
-- ---------------------------------------------------------------------------

-- CTE: branch totals: A WITH clause reused like a temporary view.
WITH branch_totals AS (
  SELECT BranchID, SUM(Balance) AS Total
  FROM   ACCOUNT
  GROUP BY BranchID
)
SELECT b.BranchName, bt.Total
FROM   branch_totals bt
JOIN   BRANCH b ON b.BranchID = bt.BranchID
ORDER BY bt.Total DESC;

-- ROW_NUMBER: top 3 salaries: Numbering rows inside an inline view.
SELECT *
FROM (
  SELECT p.FirstName || ' ' || p.LastName AS Employee,
         e.Salary,
         ROW_NUMBER() OVER (ORDER BY e.Salary DESC) AS rn
  FROM   EMPLOYEE e
  JOIN   PERSON p ON p.PersonID = e.PersonID
)
WHERE rn <= 3;

-- RANK per branch: Partitioned ranking of accounts by balance.
SELECT AccountNo, BranchID, Balance,
       RANK() OVER (PARTITION BY BranchID ORDER BY Balance DESC) AS BranchRank
FROM   ACCOUNT
ORDER BY BranchID, BranchRank;

-- Running total per account: A window SUM without a frame clause (default running range).
SELECT TransID, AccountNo, TransDate, Amount,
       SUM(Amount) OVER (
         PARTITION BY AccountNo
         ORDER BY TransDate, TransID
       ) AS RunningTotal
FROM   TRANSACTION_LOG
ORDER BY AccountNo, TransDate;

-- ---------------------------------------------------------------------------
-- CASE & Functions
-- ---------------------------------------------------------------------------

-- CASE: account tiers: Deriving a category from a numeric column.
SELECT AccountNo, Balance,
       CASE
         WHEN Balance >= 200000 THEN 'Platinum'
         WHEN Balance >= 100000 THEN 'Gold'
         WHEN Balance >=  50000 THEN 'Silver'
         ELSE 'Standard'
       END AS Tier
FROM   ACCOUNT
ORDER BY Balance DESC;

-- NVL: rate or n/a: Replacing NULLs after an outer join to the savings subtype.
SELECT a.AccountNo,
       NVL(TO_CHAR(s.InterestRate), 'n/a') AS InterestRate
FROM   ACCOUNT a
LEFT JOIN SAVINGS_ACCOUNT s ON s.AccountNo = a.AccountNo
ORDER BY a.AccountNo;

-- Date functions and age: TO_CHAR formatting and MONTHS_BETWEEN arithmetic.
SELECT PersonID, FirstName,
       TO_CHAR(DOB, 'DD-MON-YYYY') AS FormattedDOB,
       ROUND(MONTHS_BETWEEN(SYSDATE, DOB) / 12) AS Age
FROM   PERSON
WHERE  DOB IS NOT NULL
ORDER BY PersonID;

-- ---------------------------------------------------------------------------
-- Views
-- ---------------------------------------------------------------------------

-- CREATE VIEW: branch balances: Step 1 of 3 — create the view, then query it.
CREATE OR REPLACE VIEW vw_branch_balances AS
SELECT b.BranchID,
       b.BranchName,
       b.City,
       COUNT(a.AccountNo) AS AccountCount,
       NVL(SUM(a.Balance), 0) AS TotalBalance
FROM   BRANCH b
LEFT JOIN ACCOUNT a ON a.BranchID = b.BranchID
GROUP BY b.BranchID, b.BranchName, b.City;

-- SELECT from the view: Step 2 of 3 — the view behaves like a table.
SELECT * FROM vw_branch_balances ORDER BY TotalBalance DESC;

-- DROP VIEW: branch balances: Step 3 of 3 — clean up the view.
DROP VIEW vw_branch_balances;

-- CREATE VIEW: customer portfolio: A second view aggregating ownership and balances.
CREATE OR REPLACE VIEW vw_customer_portfolio AS
SELECT p.PersonID,
       p.FirstName || ' ' || p.LastName AS CustomerName,
       COUNT(ao.AccountNo) AS Accounts,
       NVL(SUM(a.Balance), 0) AS PortfolioValue
FROM   PERSON p
JOIN   CUSTOMER c        ON c.PersonID  = p.PersonID
LEFT JOIN ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
LEFT JOIN ACCOUNT a        ON a.AccountNo = ao.AccountNo
GROUP BY p.PersonID, p.FirstName, p.LastName;

-- SELECT from the portfolio view: Top portfolio holders.
SELECT * FROM vw_customer_portfolio ORDER BY PortfolioValue DESC FETCH FIRST 10 ROWS ONLY;

-- DROP VIEW: customer portfolio: Clean up the second view.
DROP VIEW vw_customer_portfolio;
