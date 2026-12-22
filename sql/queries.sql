-- ============================================================================
-- Bank Accounts and Transactions Management System
-- File: sql/queries.sql
-- Prerequisite: Run sql/schema.sql and sql/data.sql first.
-- Every query below returns at least one row after all DELETEs in data.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Query A: Join of 3+ tables — Owners and branch details for Islamabad branches
-- Tables: BRANCH, ACCOUNT, ACCOUNT_OWNER, PERSON (4 tables)
-- ----------------------------------------------------------------------------
SELECT b.BranchName,
       b.City,
       a.AccountNo,
       a.Balance,
       p.PersonID,
       p.FirstName || ' ' || p.LastName AS OwnerName,
       ao.OwnershipType
FROM   BRANCH b
JOIN   ACCOUNT a        ON a.BranchID  = b.BranchID
JOIN   ACCOUNT_OWNER ao ON ao.AccountNo = a.AccountNo
JOIN   PERSON p         ON p.PersonID   = ao.PersonID
WHERE  b.City = 'Islamabad'
ORDER BY a.AccountNo, ao.OwnershipType DESC, p.PersonID;

-- ----------------------------------------------------------------------------
-- Query B: Total balance per city (JOIN + GROUP BY)
-- ----------------------------------------------------------------------------
SELECT b.City,
       COUNT(a.AccountNo) AS AccountCount,
       SUM(a.Balance)     AS TotalBalance
FROM   BRANCH b
JOIN   ACCOUNT a ON a.BranchID = b.BranchID
GROUP BY b.City
ORDER BY TotalBalance DESC;

-- ----------------------------------------------------------------------------
-- Query C: Account owners holding an account balance above the average (Subquery)
-- ----------------------------------------------------------------------------
SELECT p.PersonID,
       p.FirstName || ' ' || p.LastName AS OwnerName,
       a.AccountNo,
       a.Balance,
       ROUND((SELECT AVG(Balance) FROM ACCOUNT), 2) AS AvgBalance
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID  = p.PersonID
JOIN   ACCOUNT a        ON a.AccountNo  = ao.AccountNo
WHERE  a.Balance > (SELECT AVG(Balance) FROM ACCOUNT)
ORDER BY a.Balance DESC, a.AccountNo, p.PersonID;

-- ----------------------------------------------------------------------------
-- Query D: Persons owning BOTH Savings AND Checking accounts (INTERSECT)
-- ----------------------------------------------------------------------------
SELECT p.PersonID,
       p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   SAVINGS_ACCOUNT sa ON sa.AccountNo = ao.AccountNo
INTERSECT
SELECT p.PersonID AS PersonID,
       p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao    ON ao.PersonID  = p.PersonID
JOIN   CHECKING_ACCOUNT ca ON ca.AccountNo = ao.AccountNo
ORDER BY 1;

-- ----------------------------------------------------------------------------
-- Query E: Account owners with NO transactions on any of their accounts (MINUS)
-- ----------------------------------------------------------------------------
SELECT p.PersonID AS PersonID,
       p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
MINUS
SELECT p.PersonID AS PersonID,
       p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   TRANSACTION_LOG tl ON tl.AccountNo = ao.AccountNo
ORDER BY 1;

-- ----------------------------------------------------------------------------
-- Query F: All customers and employees with a role label (UNION)
--          Person 1 (Ahmed Khan) appears under BOTH roles (overlapping subtype).
-- ----------------------------------------------------------------------------
SELECT p.PersonID AS PersonID,
       p.FirstName || ' ' || p.LastName AS FullName,
       'Customer' AS RoleLabel
FROM   CUSTOMER c
JOIN   PERSON p ON p.PersonID = c.PersonID
UNION
SELECT p.PersonID AS PersonID,
       p.FirstName || ' ' || p.LastName AS FullName,
       'Employee' AS RoleLabel
FROM   EMPLOYEE e
JOIN   PERSON p ON p.PersonID = e.PersonID
ORDER BY 1, 3;
