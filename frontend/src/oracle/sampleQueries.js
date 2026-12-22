/**
 * Curated SQL samples for the Oracle playground.
 * Every statement is a single statement and is allowed by the API guard
 * (SELECT, WITH, CREATE VIEW, DROP VIEW).
 */
export const SAMPLE_QUERIES = [
  // ------------------------------------------------------------------ basic
  {
    id: 'basic-persons',
    category: 'Basic SELECT',
    title: 'All persons',
    description: 'Projection, ORDER BY and the PERSON supertype.',
    sql: `SELECT PersonID, FirstName, LastName, DOB
FROM   PERSON
ORDER BY PersonID;`,
  },
  {
    id: 'basic-branches',
    category: 'Basic SELECT',
    title: 'Branch directory',
    description: 'Concatenating the composite address back into one string.',
    sql: `SELECT BranchID,
       BranchName,
       Street || ', ' || City AS FullAddress
FROM   BRANCH
ORDER BY BranchID;`,
  },
  {
    id: 'basic-savings',
    category: 'Basic SELECT',
    title: 'High-interest savings accounts',
    description: 'Filtering the savings subtype with a numeric predicate.',
    sql: `SELECT AccountNo, InterestRate
FROM   SAVINGS_ACCOUNT
WHERE  InterestRate >= 8
ORDER BY InterestRate DESC, AccountNo;`,
  },
  {
    id: 'basic-date-range',
    category: 'Basic SELECT',
    title: 'Transactions in a date range',
    description: 'ANSI DATE literals and a BETWEEN predicate.',
    sql: `SELECT TransID, AccountNo, TransDate, Amount, TransType
FROM   TRANSACTION_LOG
WHERE  TransDate BETWEEN DATE '2026-09-01' AND DATE '2026-10-31'
ORDER BY TransDate, TransID;`,
  },
  {
    id: 'basic-employees',
    category: 'Basic SELECT',
    title: 'Employees by salary',
    description: 'Sorting and limiting rows with FETCH FIRST.',
    sql: `SELECT EmployeeID, HireDate, Salary
FROM   EMPLOYEE
ORDER BY Salary DESC
FETCH FIRST 5 ROWS ONLY;`,
  },

  // ------------------------------------------------------------------ joins
  {
    id: 'join-owners-branch',
    category: 'Joins',
    title: 'Owners and branch (4 tables)',
    description: 'BRANCH → ACCOUNT → ACCOUNT_OWNER → PERSON.',
    sql: `SELECT b.BranchName, b.City, a.AccountNo, a.Balance,
       p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName,
       ao.OwnershipType
FROM   BRANCH b
JOIN   ACCOUNT a        ON a.BranchID   = b.BranchID
JOIN   ACCOUNT_OWNER ao ON ao.AccountNo = a.AccountNo
JOIN   PERSON p         ON p.PersonID   = ao.PersonID
WHERE  b.City = 'Islamabad'
ORDER BY a.AccountNo, ao.OwnershipType DESC, p.PersonID;`,
  },
  {
    id: 'join-left-owners',
    category: 'Joins',
    title: 'LEFT JOIN: accounts per customer',
    description: 'Keeps customers who own nothing, counting their accounts.',
    sql: `SELECT c.CustomerID,
       p.FirstName || ' ' || p.LastName AS Customer,
       COUNT(ao.AccountNo) AS Accounts
FROM   CUSTOMER c
JOIN   PERSON p        ON p.PersonID  = c.PersonID
LEFT JOIN ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
GROUP BY c.CustomerID, p.FirstName, p.LastName
ORDER BY Accounts, c.CustomerID;`,
  },
  {
    id: 'join-employee-manager',
    category: 'Joins',
    title: 'Employees, branches and managers',
    description: 'Two joins back to PERSON on the same query.',
    sql: `SELECT e.EmployeeID,
       ep.FirstName || ' ' || ep.LastName AS Employee,
       b.BranchName,
       mp.FirstName || ' ' || mp.LastName AS BranchManager
FROM   EMPLOYEE e
JOIN   PERSON ep ON ep.PersonID = e.PersonID
JOIN   BRANCH b  ON b.BranchID  = e.BranchID
LEFT JOIN EMPLOYEE me ON me.EmployeeID = b.ManagerID
LEFT JOIN PERSON mp   ON mp.PersonID   = me.PersonID
ORDER BY e.EmployeeID;`,
  },
  {
    id: 'join-loan-borrower',
    category: 'Joins',
    title: 'Loans with borrowers and branches',
    description: 'Joining the loan fact table to both of its parents.',
    sql: `SELECT l.LoanNo, p.FirstName || ' ' || p.LastName AS Borrower,
       b.BranchName, b.City, l.Amount, l.InterestRate
FROM   LOAN l
JOIN   PERSON p ON p.PersonID = l.PersonID
JOIN   BRANCH b ON b.BranchID = l.BranchID
ORDER BY l.LoanNo;`,
  },

  // ------------------------------------------------------------- aggregation
  {
    id: 'agg-city-balance',
    category: 'Aggregation',
    title: 'Balance by city',
    description: 'GROUP BY with COUNT and SUM.',
    sql: `SELECT b.City,
       COUNT(a.AccountNo) AS AccountCount,
       SUM(a.Balance)     AS TotalBalance
FROM   BRANCH b
JOIN   ACCOUNT a ON a.BranchID = b.BranchID
GROUP BY b.City
ORDER BY TotalBalance DESC;`,
  },
  {
    id: 'agg-having',
    category: 'Aggregation',
    title: 'Branches over 500,000 (HAVING)',
    description: 'Filtering groups after aggregation.',
    sql: `SELECT b.BranchName,
       COUNT(a.AccountNo) AS Accounts,
       SUM(a.Balance)     AS Total
FROM   BRANCH b
JOIN   ACCOUNT a ON a.BranchID = b.BranchID
GROUP BY b.BranchName
HAVING SUM(a.Balance) > 500000
ORDER BY Total DESC;`,
  },
  {
    id: 'agg-minmax',
    category: 'Aggregation',
    title: 'MIN / MAX / AVG / COUNT',
    description: 'The aggregate functions in one row.',
    sql: `SELECT MIN(Balance)  AS MinBalance,
       MAX(Balance)  AS MaxBalance,
       ROUND(AVG(Balance), 2) AS AvgBalance,
       COUNT(*)      AS Accounts
FROM   ACCOUNT;`,
  },
  {
    id: 'agg-txn-types',
    category: 'Aggregation',
    title: 'Volume by transaction type',
    description: 'Grouping the transaction log.',
    sql: `SELECT TransType, COUNT(*) AS Cnt, SUM(Amount) AS Total
FROM   TRANSACTION_LOG
GROUP BY TransType
ORDER BY Total DESC;`,
  },
  {
    id: 'agg-listagg',
    category: 'Aggregation',
    title: 'LISTAGG: owners per account',
    description: 'Collapsing a detail set into one delimited string.',
    sql: `SELECT a.AccountNo,
       LISTAGG(p.FirstName || ' ' || p.LastName, ', ')
         WITHIN GROUP (ORDER BY ao.OwnershipType DESC) AS Owners
FROM   ACCOUNT a
JOIN   ACCOUNT_OWNER ao ON ao.AccountNo = a.AccountNo
JOIN   PERSON p         ON p.PersonID   = ao.PersonID
GROUP BY a.AccountNo
ORDER BY a.AccountNo;`,
  },

  // --------------------------------------------------------------- subquery
  {
    id: 'sub-avg',
    category: 'Subqueries',
    title: 'Accounts above the average balance',
    description: 'Scalar subquery in WHERE and in SELECT.',
    sql: `SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName,
       a.AccountNo, a.Balance,
       ROUND((SELECT AVG(Balance) FROM ACCOUNT), 2) AS AvgBalance
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
JOIN   ACCOUNT a        ON a.AccountNo = ao.AccountNo
WHERE  a.Balance > (SELECT AVG(Balance) FROM ACCOUNT)
ORDER BY a.Balance DESC, a.AccountNo, p.PersonID;`,
  },
  {
    id: 'sub-in',
    category: 'Subqueries',
    title: 'IN subquery: savings owners',
    description: 'Customers who own at least one savings account.',
    sql: `SELECT CustomerID, PersonID
FROM   CUSTOMER
WHERE  PersonID IN (
         SELECT ao.PersonID
         FROM   ACCOUNT_OWNER ao
         JOIN   SAVINGS_ACCOUNT sa ON sa.AccountNo = ao.AccountNo
       )
ORDER BY CustomerID;`,
  },
  {
    id: 'sub-exists',
    category: 'Subqueries',
    title: 'EXISTS: persons with loans',
    description: 'Correlated EXISTS stops at the first match.',
    sql: `SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS Person
FROM   PERSON p
WHERE  EXISTS (SELECT 1 FROM LOAN l WHERE l.PersonID = p.PersonID)
ORDER BY p.PersonID;`,
  },
  {
    id: 'sub-not-exists',
    category: 'Subqueries',
    title: 'NOT EXISTS: persons without accounts',
    description: 'The anti-join pattern, NULL-safe unlike NOT IN.',
    sql: `SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS Person
FROM   PERSON p
WHERE  NOT EXISTS (
         SELECT 1 FROM ACCOUNT_OWNER ao WHERE ao.PersonID = p.PersonID
       )
ORDER BY p.PersonID;`,
  },
  {
    id: 'sub-scalar',
    category: 'Subqueries',
    title: 'Scalar subqueries per branch',
    description: 'Two correlated scalar subqueries in the SELECT list.',
    sql: `SELECT b.BranchName,
       (SELECT COUNT(*) FROM ACCOUNT a WHERE a.BranchID = b.BranchID) AS Accounts,
       (SELECT NVL(SUM(a.Balance), 0) FROM ACCOUNT a WHERE a.BranchID = b.BranchID) AS Balance
FROM   BRANCH b
ORDER BY b.BranchID;`,
  },
  {
    id: 'sub-inline-view',
    category: 'Subqueries',
    title: 'Inline view (derived table)',
    description: 'Aggregating over a subquery in the FROM clause.',
    sql: `SELECT city, ROUND(AVG(balance), 2) AS AvgBalance
FROM   (SELECT b.City AS city, a.Balance AS balance
        FROM   ACCOUNT a JOIN BRANCH b ON b.BranchID = a.BranchID)
GROUP BY city
ORDER BY city;`,
  },

  // ----------------------------------------------------------- set operators
  {
    id: 'set-intersect',
    category: 'Set Operators',
    title: 'INTERSECT: savings and checking owners',
    description: 'Persons holding both kinds of account.',
    sql: `SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   SAVINGS_ACCOUNT sa ON sa.AccountNo = ao.AccountNo
INTERSECT
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao    ON ao.PersonID  = p.PersonID
JOIN   CHECKING_ACCOUNT ca ON ca.AccountNo = ao.AccountNo;`,
  },
  {
    id: 'set-minus',
    category: 'Set Operators',
    title: 'MINUS: owners without transactions',
    description: 'Set difference between owners and active owners.',
    sql: `SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
MINUS
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS OwnerName
FROM   PERSON p
JOIN   ACCOUNT_OWNER ao   ON ao.PersonID  = p.PersonID
JOIN   TRANSACTION_LOG tl ON tl.AccountNo = ao.AccountNo;`,
  },
  {
    id: 'set-union',
    category: 'Set Operators',
    title: 'UNION: customers and employees',
    description: 'Union removes duplicates; Ahmed appears twice because of the label.',
    sql: `SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS FullName, 'Customer' AS RoleLabel
FROM   CUSTOMER c JOIN PERSON p ON p.PersonID = c.PersonID
UNION
SELECT p.PersonID, p.FirstName || ' ' || p.LastName AS FullName, 'Employee' AS RoleLabel
FROM   EMPLOYEE e JOIN PERSON p ON p.PersonID = e.PersonID
ORDER BY 1, 3;`,
  },
  {
    id: 'set-union-all',
    category: 'Set Operators',
    title: 'UNION ALL: entity counters',
    description: 'Keeps duplicates and is cheaper than UNION.',
    sql: `SELECT 'Customer' AS Role, COUNT(*) AS Cnt FROM CUSTOMER
UNION ALL
SELECT 'Employee', COUNT(*) FROM EMPLOYEE
UNION ALL
SELECT 'Person',   COUNT(*) FROM PERSON
UNION ALL
SELECT 'Account',  COUNT(*) FROM ACCOUNT;`,
  },

  // ------------------------------------------------------- CTE and windows
  {
    id: 'cte-branch-totals',
    category: 'CTE & Window Functions',
    title: 'CTE: branch totals',
    description: 'A WITH clause reused like a temporary view.',
    sql: `WITH branch_totals AS (
  SELECT BranchID, SUM(Balance) AS Total
  FROM   ACCOUNT
  GROUP BY BranchID
)
SELECT b.BranchName, bt.Total
FROM   branch_totals bt
JOIN   BRANCH b ON b.BranchID = bt.BranchID
ORDER BY bt.Total DESC;`,
  },
  {
    id: 'win-row-number',
    category: 'CTE & Window Functions',
    title: 'ROW_NUMBER: top 3 salaries',
    description: 'Numbering rows inside an inline view.',
    sql: `SELECT *
FROM (
  SELECT p.FirstName || ' ' || p.LastName AS Employee,
         e.Salary,
         ROW_NUMBER() OVER (ORDER BY e.Salary DESC) AS rn
  FROM   EMPLOYEE e
  JOIN   PERSON p ON p.PersonID = e.PersonID
)
WHERE rn <= 3;`,
  },
  {
    id: 'win-rank',
    category: 'CTE & Window Functions',
    title: 'RANK per branch',
    description: 'Partitioned ranking of accounts by balance.',
    sql: `SELECT AccountNo, BranchID, Balance,
       RANK() OVER (PARTITION BY BranchID ORDER BY Balance DESC) AS BranchRank
FROM   ACCOUNT
ORDER BY BranchID, BranchRank;`,
  },
  {
    id: 'win-running-total',
    category: 'CTE & Window Functions',
    title: 'Running total per account',
    description: 'A window SUM without a frame clause (default running range).',
    sql: `SELECT TransID, AccountNo, TransDate, Amount,
       SUM(Amount) OVER (
         PARTITION BY AccountNo
         ORDER BY TransDate, TransID
       ) AS RunningTotal
FROM   TRANSACTION_LOG
ORDER BY AccountNo, TransDate;`,
  },

  // ------------------------------------------------------ CASE and functions
  {
    id: 'case-tiers',
    category: 'CASE & Functions',
    title: 'CASE: account tiers',
    description: 'Deriving a category from a numeric column.',
    sql: `SELECT AccountNo, Balance,
       CASE
         WHEN Balance >= 200000 THEN 'Platinum'
         WHEN Balance >= 100000 THEN 'Gold'
         WHEN Balance >=  50000 THEN 'Silver'
         ELSE 'Standard'
       END AS Tier
FROM   ACCOUNT
ORDER BY Balance DESC;`,
  },
  {
    id: 'case-nvl',
    category: 'CASE & Functions',
    title: 'NVL: rate or n/a',
    description: 'Replacing NULLs after an outer join to the savings subtype.',
    sql: `SELECT a.AccountNo,
       NVL(TO_CHAR(s.InterestRate), 'n/a') AS InterestRate
FROM   ACCOUNT a
LEFT JOIN SAVINGS_ACCOUNT s ON s.AccountNo = a.AccountNo
ORDER BY a.AccountNo;`,
  },
  {
    id: 'case-dates',
    category: 'CASE & Functions',
    title: 'Date functions and age',
    description: 'TO_CHAR formatting and MONTHS_BETWEEN arithmetic.',
    sql: `SELECT PersonID, FirstName,
       TO_CHAR(DOB, 'DD-MON-YYYY') AS FormattedDOB,
       ROUND(MONTHS_BETWEEN(SYSDATE, DOB) / 12) AS Age
FROM   PERSON
WHERE  DOB IS NOT NULL
ORDER BY PersonID;`,
  },

  // ------------------------------------------------------------------ views
  {
    id: 'view-create-branch',
    category: 'Views',
    title: 'CREATE VIEW: branch balances',
    description: 'Step 1 of 3 \u2014 create the view, then query it.',
    sql: `CREATE OR REPLACE VIEW vw_branch_balances AS
SELECT b.BranchID,
       b.BranchName,
       b.City,
       COUNT(a.AccountNo) AS AccountCount,
       NVL(SUM(a.Balance), 0) AS TotalBalance
FROM   BRANCH b
LEFT JOIN ACCOUNT a ON a.BranchID = b.BranchID
GROUP BY b.BranchID, b.BranchName, b.City;`,
  },
  {
    id: 'view-select-branch',
    category: 'Views',
    title: 'SELECT from the view',
    description: 'Step 2 of 3 \u2014 the view behaves like a table.',
    sql: `SELECT * FROM vw_branch_balances ORDER BY TotalBalance DESC;`,
  },
  {
    id: 'view-drop-branch',
    category: 'Views',
    title: 'DROP VIEW: branch balances',
    description: 'Step 3 of 3 \u2014 clean up the view.',
    sql: `DROP VIEW vw_branch_balances;`,
  },
  {
    id: 'view-create-portfolio',
    category: 'Views',
    title: 'CREATE VIEW: customer portfolio',
    description: 'A second view aggregating ownership and balances.',
    sql: `CREATE OR REPLACE VIEW vw_customer_portfolio AS
SELECT p.PersonID,
       p.FirstName || ' ' || p.LastName AS CustomerName,
       COUNT(ao.AccountNo) AS Accounts,
       NVL(SUM(a.Balance), 0) AS PortfolioValue
FROM   PERSON p
JOIN   CUSTOMER c        ON c.PersonID  = p.PersonID
LEFT JOIN ACCOUNT_OWNER ao ON ao.PersonID = p.PersonID
LEFT JOIN ACCOUNT a        ON a.AccountNo = ao.AccountNo
GROUP BY p.PersonID, p.FirstName, p.LastName;`,
  },
  {
    id: 'view-select-portfolio',
    category: 'Views',
    title: 'SELECT from the portfolio view',
    description: 'Top portfolio holders.',
    sql: `SELECT * FROM vw_customer_portfolio ORDER BY PortfolioValue DESC FETCH FIRST 10 ROWS ONLY;`,
  },
  {
    id: 'view-drop-portfolio',
    category: 'Views',
    title: 'DROP VIEW: customer portfolio',
    description: 'Clean up the second view.',
    sql: `DROP VIEW vw_customer_portfolio;`,
  },
];

export const SAMPLE_CATEGORIES = ['All', ...Array.from(new Set(SAMPLE_QUERIES.map((q) => q.category)))];
