-- ============================================================================
-- Bank Accounts and Transactions Management System
-- File: sql/constraint_tests.sql
-- Purpose: Intentionally violating statements — run ONE AT A TIME in FreeSQL
--          worksheet to verify CHECK constraints (ORA-02290) and disjoint
--          triggers (-20001 / -20002).
-- Note: Do NOT run with data.sql; no valid rows are committed here.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Test 1: Negative transaction amount
-- Expected Error: ORA-02290: check constraint (...CHK_TRANS_AMOUNT) violated
-- ----------------------------------------------------------------------------
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (9901, 1000, TO_DATE('2026-12-01', 'YYYY-MM-DD'), -500.00, 'Deposit', 301);

-- ----------------------------------------------------------------------------
-- Test 2: Invalid transaction type (not in 'Deposit', 'Withdrawal', 'Transfer')
-- Expected Error: ORA-02290: check constraint (...CHK_TRANS_TYPE) violated
-- ----------------------------------------------------------------------------
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (9902, 1000, TO_DATE('2026-12-01', 'YYYY-MM-DD'), 1000.00, 'Refund', 301);

-- ----------------------------------------------------------------------------
-- Test 3: Negative account balance
-- Expected Error: ORA-02290: check constraint (...CHK_ACCT_BALANCE) violated
-- ----------------------------------------------------------------------------
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance)
VALUES (9999, 1, -1000.00);

-- ----------------------------------------------------------------------------
-- Test 4: Both initiator IDs populated (violates exclusive-OR union rule)
-- Expected Error: ORA-02290: check constraint (...CHK_INIT_XOR) violated
-- ----------------------------------------------------------------------------
INSERT INTO TRANSACTION_INITIATOR (InitiatorID, CustomerID, EmployeeID)
VALUES (999, 102, 203);

-- ============================================================================
-- OPTIONAL BONUS TESTS (Disjointness Trigger & Both-NULL XOR)
-- Uncomment and run individually to demonstrate additional integrity rules.
-- ============================================================================

-- Bonus Test 5: Disjointness trigger (Account 1001 is already CHECKING_ACCOUNT)
-- Expected Error: ORA-20001: Disjointness violation: Account 1001 already exists in CHECKING_ACCOUNT.
/*
INSERT INTO SAVINGS_ACCOUNT (AccountNo, InterestRate)
VALUES (1001, 6.50);
*/

-- Bonus Test 6: Both initiator IDs NULL (also violates XOR CHECK)
-- Expected Error: ORA-02290: check constraint (...CHK_INIT_XOR) violated
/*
INSERT INTO TRANSACTION_INITIATOR (InitiatorID, CustomerID, EmployeeID)
VALUES (998, NULL, NULL);
*/
