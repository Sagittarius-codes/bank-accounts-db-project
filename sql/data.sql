-- ============================================================================
-- Bank Accounts and Transactions Management System
-- File: sql/data.sql  (expanded dataset)
-- Prerequisite: Run sql/schema.sql first on a clean state.
-- Note: Uses explicit TO_DATE(..., 'YYYY-MM-DD') for locale independence.
--
-- Final counts after the two DELETEs:
--   PERSON 30, CUSTOMER 16, CUSTOMER_PHONE 17, EMPLOYEE 8, BRANCH 3,
--   ACCOUNT 13, SAVINGS_ACCOUNT 7, CHECKING_ACCOUNT 6, ACCOUNT_OWNER 17,
--   TRANSACTION_INITIATOR 5, TRANSACTION_LOG 33, LOAN 8
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. INSERT PERSONS (30 persons via seq_person -> IDs 1..30)
--    Mix of Pakistani and international names.
--    Person 1 (Ahmed Khan) is BOTH Customer and Employee (overlapping).
-- ----------------------------------------------------------------------------
INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Ahmed', 'Khan', TO_DATE('1988-03-14', 'YYYY-MM-DD'));           -- 1  (Customer + Employee)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Fatima', 'Zahra', TO_DATE('1992-07-22', 'YYYY-MM-DD'));         -- 2  (Customer)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Bilal', 'Siddiqui', TO_DATE('1985-11-05', 'YYYY-MM-DD'));       -- 3  (Customer)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Ayesha', 'Malik', TO_DATE('1995-01-19', 'YYYY-MM-DD'));         -- 4  (Customer)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Omar', 'Farooq', TO_DATE('1990-06-30', 'YYYY-MM-DD'));          -- 5  (Customer, Joint 1000)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Zainab', 'Raza', TO_DATE('1993-09-12', 'YYYY-MM-DD'));          -- 6  (Customer, no txns)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Hamza', 'Tariq', TO_DATE('1997-04-08', 'YYYY-MM-DD'));          -- 7  (Customer, Joint 1005)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Elena', 'Rostova', TO_DATE('1986-12-03', 'YYYY-MM-DD'));        -- 8  (Employee)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Marcus', 'Chen', TO_DATE('1989-02-17', 'YYYY-MM-DD'));          -- 9  (Employee)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Sophia', 'Williams', TO_DATE('1994-08-25', 'YYYY-MM-DD'));      -- 10 (Joint owner 1005)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Daniel', 'Brooks', TO_DATE('1991-05-11', 'YYYY-MM-DD'));        -- 11 (Loan borrower)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Kenji', 'Takahashi', TO_DATE('1983-10-15', 'YYYY-MM-DD'));      -- 12 (Prospect)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Nadia', 'Qureshi', TO_DATE('1996-03-28', 'YYYY-MM-DD'));        -- 13 (Registered)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Sana', 'Iqbal', TO_DATE('1998-02-11', 'YYYY-MM-DD'));           -- 14 (Customer 108, Joint 1013)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Usman', 'Sheikh', TO_DATE('1984-09-03', 'YYYY-MM-DD'));         -- 15 (Customer 109)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Maria', 'Santos', TO_DATE('1990-12-19', 'YYYY-MM-DD'));         -- 16 (Customer 110)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Arjun', 'Mehta', TO_DATE('1987-06-07', 'YYYY-MM-DD'));          -- 17 (Customer 111)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Hina', 'Baig', TO_DATE('1999-10-24', 'YYYY-MM-DD'));            -- 18 (Customer 112)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Tariq', 'Mahmood', TO_DATE('1982-01-30', 'YYYY-MM-DD'));        -- 19 (Employee 204)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Chen', 'Wei', TO_DATE('1991-07-14', 'YYYY-MM-DD'));             -- 20 (Employee 205)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Sarah', 'O''Connor', TO_DATE('1993-05-09', 'YYYY-MM-DD'));      -- 21 (Customer 113)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Imran', 'Shah', TO_DATE('1986-08-21', 'YYYY-MM-DD'));           -- 22 (Customer 114)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Nida', 'Aslam', TO_DATE('1997-11-16', 'YYYY-MM-DD'));           -- 23 (Customer 115)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'David', 'Kim', TO_DATE('1988-04-02', 'YYYY-MM-DD'));            -- 24 (Employee 206)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Rabia', 'Hussain', TO_DATE('1995-12-27', 'YYYY-MM-DD'));        -- 25 (Customer 116)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Kashif', 'Ali', TO_DATE('1980-03-18', 'YYYY-MM-DD'));           -- 26 (Employee 207)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Emma', 'Brown', TO_DATE('1992-09-05', 'YYYY-MM-DD'));           -- 27 (Joint owner 1008)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Sohail', 'Ahmed', TO_DATE('1989-10-10', 'YYYY-MM-DD'));         -- 28 (Employee 208)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Mehwish', 'Akhtar', TO_DATE('1994-01-23', 'YYYY-MM-DD'));       -- 29 (Joint owner 1010)

INSERT INTO PERSON (PersonID, FirstName, LastName, DOB)
VALUES (seq_person.NEXTVAL, 'Daniel', 'Okafor', TO_DATE('1983-07-31', 'YYYY-MM-DD'));        -- 30 (Loan borrower 7007)

-- ----------------------------------------------------------------------------
-- 2. INSERT CUSTOMERS (16 customers)
-- ----------------------------------------------------------------------------
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (101, 1,  'ahmed.khan@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (102, 2,  'fatima.zahra@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (103, 3,  'bilal.siddiqui@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (104, 4,  'ayesha.malik@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (105, 5,  'omar.farooq@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (106, 6,  'zainab.raza@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (107, 7,  'hamza.tariq@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (108, 14, 'sana.iqbal@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (109, 15, 'usman.sheikh@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (110, 16, 'maria.santos@globalmail.com');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (111, 17, 'arjun.mehta@globalmail.com');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (112, 18, 'hina.baig@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (113, 21, 'sarah.oconnor@globalmail.com');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (114, 22, 'imran.shah@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (115, 23, 'nida.aslam@pakbankmail.pk');
INSERT INTO CUSTOMER (CustomerID, PersonID, Email) VALUES (116, 25, 'rabia.hussain@pakbankmail.pk');

-- ----------------------------------------------------------------------------
-- 3. INSERT CUSTOMER_PHONE (18 inserted; 1 deleted below -> 17 remain)
-- ----------------------------------------------------------------------------
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (101, '+92-300-5112233', 'Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (101, '051-2824411',     'Work');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (102, '+92-321-4455667', 'Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (102, '051-2278899',     'Work');    -- deleted below
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (103, '+92-333-9988771', 'Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (104, '+92-345-6677882', 'Home');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (105, '+92-301-7766554', 'Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (106, '042-35712345',    'Home');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (107, '+92-312-3344556', 'Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (108, '+92-322-5566778', 'Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (109, '021-34567890',    'Work');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (110, '+1-415-555-0132', 'Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (111, '+91-98200-11223', 'Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (112, '051-2299887',     'Home');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (113, '+44-20-7946-0958','Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (114, '042-35881122',    'Work');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (115, '+92-335-1122445', 'Mobile');
INSERT INTO CUSTOMER_PHONE (CustomerID, PhoneNumber, PhoneType) VALUES (116, '+92-346-7788990', 'Mobile');

-- ----------------------------------------------------------------------------
-- 4. INSERT EMPLOYEES (8 employees; BranchID initially NULL)
-- ----------------------------------------------------------------------------
INSERT INTO EMPLOYEE (EmployeeID, PersonID, HireDate, Salary, BranchID)
VALUES (201, 1,  TO_DATE('2020-01-15', 'YYYY-MM-DD'), 185000.00, NULL);

INSERT INTO EMPLOYEE (EmployeeID, PersonID, HireDate, Salary, BranchID)
VALUES (202, 8,  TO_DATE('2019-06-01', 'YYYY-MM-DD'), 210000.00, NULL);

INSERT INTO EMPLOYEE (EmployeeID, PersonID, HireDate, Salary, BranchID)
VALUES (203, 9,  TO_DATE('2021-09-10', 'YYYY-MM-DD'), 195000.00, NULL);

INSERT INTO EMPLOYEE (EmployeeID, PersonID, HireDate, Salary, BranchID)
VALUES (204, 19, TO_DATE('2022-02-21', 'YYYY-MM-DD'), 120000.00, NULL);

INSERT INTO EMPLOYEE (EmployeeID, PersonID, HireDate, Salary, BranchID)
VALUES (205, 20, TO_DATE('2021-11-08', 'YYYY-MM-DD'), 135000.00, NULL);

INSERT INTO EMPLOYEE (EmployeeID, PersonID, HireDate, Salary, BranchID)
VALUES (206, 24, TO_DATE('2023-04-03', 'YYYY-MM-DD'), 142000.00, NULL);

INSERT INTO EMPLOYEE (EmployeeID, PersonID, HireDate, Salary, BranchID)
VALUES (207, 26, TO_DATE('2018-08-19', 'YYYY-MM-DD'), 160000.00, NULL);

INSERT INTO EMPLOYEE (EmployeeID, PersonID, HireDate, Salary, BranchID)
VALUES (208, 28, TO_DATE('2024-01-29', 'YYYY-MM-DD'), 110000.00, NULL);

-- ----------------------------------------------------------------------------
-- 5. INSERT BRANCHES (3 branches: Islamabad, Lahore, Karachi; ManagerID NULL)
-- ----------------------------------------------------------------------------
INSERT INTO BRANCH (BranchID, BranchName, Street, City, ManagerID)
VALUES (1, 'Islamabad Blue Area Branch', 'Jinnah Avenue, Plot 14', 'Islamabad', NULL);

INSERT INTO BRANCH (BranchID, BranchName, Street, City, ManagerID)
VALUES (2, 'Lahore Gulberg Branch', 'Main Boulevard, Block K', 'Lahore', NULL);

INSERT INTO BRANCH (BranchID, BranchName, Street, City, ManagerID)
VALUES (3, 'Karachi Clifton Branch', 'Khayaban-e-Iqbal, Block 4', 'Karachi', NULL);

-- ----------------------------------------------------------------------------
-- 6. INSERT ACCOUNTS (14 accounts via seq_account -> AccountNo 1000..1013)
--    Savings:  1000, 1002, 1004, 1006, 1008, 1010, 1012
--    Checking: 1001, 1003, 1005, 1007, 1009, 1011, 1013
--    Joint:    1000, 1005, 1008, 1010, 1013
-- ----------------------------------------------------------------------------
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 1, 250000.00); -- 1000 Savings, Joint
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 1, 180000.00); -- 1001 Checking
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 2,  95000.00); -- 1002 Savings
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 2,  60000.00); -- 1003 Checking
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 3,  40000.00); -- 1004 Savings (no txns)
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 3, 120000.00); -- 1005 Checking, Joint (deleted)
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 1, 320000.00); -- 1006 Savings
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 1,  75000.00); -- 1007 Checking
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 2, 150000.00); -- 1008 Savings, Joint
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 2, 220000.00); -- 1009 Checking
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 3,  50000.00); -- 1010 Savings, Joint (no txns)
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 3,  90000.00); -- 1011 Checking
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 1, 130000.00); -- 1012 Savings
INSERT INTO ACCOUNT (AccountNo, BranchID, Balance) VALUES (seq_account.NEXTVAL, 2,  65000.00); -- 1013 Checking, Joint

-- Disjoint Subtypes: SAVINGS_ACCOUNT (7 rows)
INSERT INTO SAVINGS_ACCOUNT (AccountNo, InterestRate) VALUES (1000, 8.50);
INSERT INTO SAVINGS_ACCOUNT (AccountNo, InterestRate) VALUES (1002, 9.00);
INSERT INTO SAVINGS_ACCOUNT (AccountNo, InterestRate) VALUES (1004, 7.75);
INSERT INTO SAVINGS_ACCOUNT (AccountNo, InterestRate) VALUES (1006, 8.25);
INSERT INTO SAVINGS_ACCOUNT (AccountNo, InterestRate) VALUES (1008, 9.25);
INSERT INTO SAVINGS_ACCOUNT (AccountNo, InterestRate) VALUES (1010, 7.50);
INSERT INTO SAVINGS_ACCOUNT (AccountNo, InterestRate) VALUES (1012, 8.75);

-- Disjoint Subtypes: CHECKING_ACCOUNT (7 rows)
INSERT INTO CHECKING_ACCOUNT (AccountNo, OverdraftLimit) VALUES (1001, 50000.00);
INSERT INTO CHECKING_ACCOUNT (AccountNo, OverdraftLimit) VALUES (1003, 30000.00);
INSERT INTO CHECKING_ACCOUNT (AccountNo, OverdraftLimit) VALUES (1005, 25000.00);
INSERT INTO CHECKING_ACCOUNT (AccountNo, OverdraftLimit) VALUES (1007, 20000.00);
INSERT INTO CHECKING_ACCOUNT (AccountNo, OverdraftLimit) VALUES (1009, 60000.00);
INSERT INTO CHECKING_ACCOUNT (AccountNo, OverdraftLimit) VALUES (1011, 35000.00);
INSERT INTO CHECKING_ACCOUNT (AccountNo, OverdraftLimit) VALUES (1013, 15000.00);

-- ----------------------------------------------------------------------------
-- 7. INSERT ACCOUNT_OWNER (19 inserted; 2 cascade-deleted with 1005 -> 17)
-- ----------------------------------------------------------------------------
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1000, 1,  'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1000, 5,  'Joint');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1001, 1,  'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1002, 3,  'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1003, 3,  'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1004, 6,  'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1005, 7,  'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1005, 10, 'Joint');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1006, 14, 'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1007, 15, 'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1008, 16, 'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1008, 27, 'Joint');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1009, 17, 'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1010, 18, 'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1010, 29, 'Joint');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1011, 21, 'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1012, 22, 'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1013, 23, 'Primary');
INSERT INTO ACCOUNT_OWNER (AccountNo, PersonID, OwnershipType) VALUES (1013, 14, 'Joint');

-- ----------------------------------------------------------------------------
-- 8. INSERT TRANSACTION_INITIATOR (5 mixed initiators: Customer XOR Employee)
-- ----------------------------------------------------------------------------
INSERT INTO TRANSACTION_INITIATOR (InitiatorID, CustomerID, EmployeeID) VALUES (301, 101, NULL);  -- Customer
INSERT INTO TRANSACTION_INITIATOR (InitiatorID, CustomerID, EmployeeID) VALUES (302, NULL, 202);  -- Employee
INSERT INTO TRANSACTION_INITIATOR (InitiatorID, CustomerID, EmployeeID) VALUES (303, 103, NULL);  -- Customer
INSERT INTO TRANSACTION_INITIATOR (InitiatorID, CustomerID, EmployeeID) VALUES (304, NULL, 204);  -- Employee
INSERT INTO TRANSACTION_INITIATOR (InitiatorID, CustomerID, EmployeeID) VALUES (305, 108, NULL);  -- Customer

-- ----------------------------------------------------------------------------
-- 9. INSERT TRANSACTION_LOG (35 via seq_trans -> 5000..5034; 33 survive)
--    InitiatorID starts NULL and is linked below via UPDATE.
--    Accounts 1004 and 1010 intentionally have NO transactions (Query E).
--    Account 1005 has 2 transactions (5008, 5009) -> cascade-deleted later.
-- ----------------------------------------------------------------------------
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1000, TO_DATE('2026-08-03', 'YYYY-MM-DD'), 50000.00, 'Deposit',    NULL); -- 5000
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1000, TO_DATE('2026-08-19', 'YYYY-MM-DD'), 15000.00, 'Withdrawal', NULL); -- 5001
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1000, TO_DATE('2026-09-02', 'YYYY-MM-DD'), 25000.00, 'Transfer',   NULL); -- 5002
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1001, TO_DATE('2026-09-06', 'YYYY-MM-DD'), 40000.00, 'Deposit',    NULL); -- 5003
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1001, TO_DATE('2026-09-21', 'YYYY-MM-DD'), 10000.00, 'Withdrawal', NULL); -- 5004
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1002, TO_DATE('2026-09-25', 'YYYY-MM-DD'), 30000.00, 'Deposit',    NULL); -- 5005
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1002, TO_DATE('2026-10-01', 'YYYY-MM-DD'), 12000.00, 'Transfer',   NULL); -- 5006
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1003, TO_DATE('2026-10-04', 'YYYY-MM-DD'), 18000.00, 'Withdrawal', NULL); -- 5007
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1005, TO_DATE('2026-10-08', 'YYYY-MM-DD'), 20000.00, 'Deposit',    NULL); -- 5008 (cascades)
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1005, TO_DATE('2026-10-14', 'YYYY-MM-DD'),  5000.00, 'Withdrawal', NULL); -- 5009 (cascades)
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1006, TO_DATE('2026-08-11', 'YYYY-MM-DD'), 80000.00, 'Deposit',    NULL); -- 5010
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1006, TO_DATE('2026-09-15', 'YYYY-MM-DD'), 20000.00, 'Withdrawal', NULL); -- 5011
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1006, TO_DATE('2026-11-03', 'YYYY-MM-DD'), 60000.00, 'Deposit',    NULL); -- 5012
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1007, TO_DATE('2026-09-29', 'YYYY-MM-DD'), 22000.00, 'Transfer',   NULL); -- 5013
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1007, TO_DATE('2026-11-09', 'YYYY-MM-DD'),  9000.00, 'Withdrawal', NULL); -- 5014
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1008, TO_DATE('2026-08-24', 'YYYY-MM-DD'), 45000.00, 'Deposit',    NULL); -- 5015
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1008, TO_DATE('2026-10-22', 'YYYY-MM-DD'), 18000.00, 'Transfer',   NULL); -- 5016
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1009, TO_DATE('2026-09-12', 'YYYY-MM-DD'), 70000.00, 'Deposit',    NULL); -- 5017
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1009, TO_DATE('2026-10-18', 'YYYY-MM-DD'), 25000.00, 'Withdrawal', NULL); -- 5018
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1009, TO_DATE('2026-11-21', 'YYYY-MM-DD'), 35000.00, 'Deposit',    NULL); -- 5019
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1011, TO_DATE('2026-09-18', 'YYYY-MM-DD'), 14000.00, 'Withdrawal', NULL); -- 5020
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1011, TO_DATE('2026-11-12', 'YYYY-MM-DD'), 28000.00, 'Deposit',    NULL); -- 5021
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1012, TO_DATE('2026-08-30', 'YYYY-MM-DD'), 33000.00, 'Deposit',    NULL); -- 5022
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1012, TO_DATE('2026-10-27', 'YYYY-MM-DD'), 11000.00, 'Transfer',   NULL); -- 5023
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1013, TO_DATE('2026-09-08', 'YYYY-MM-DD'), 16000.00, 'Withdrawal', NULL); -- 5024
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1013, TO_DATE('2026-11-25', 'YYYY-MM-DD'), 19000.00, 'Deposit',    NULL); -- 5025
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1000, TO_DATE('2026-11-30', 'YYYY-MM-DD'), 12000.00, 'Deposit',    NULL); -- 5026
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1002, TO_DATE('2026-12-02', 'YYYY-MM-DD'),  7500.00, 'Withdrawal', NULL); -- 5027
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1006, TO_DATE('2026-12-05', 'YYYY-MM-DD'), 40000.00, 'Transfer',   NULL); -- 5028
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1008, TO_DATE('2026-12-06', 'YYYY-MM-DD'), 21000.00, 'Deposit',    NULL); -- 5029
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1009, TO_DATE('2026-12-08', 'YYYY-MM-DD'), 15000.00, 'Transfer',   NULL); -- 5030
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1011, TO_DATE('2026-12-10', 'YYYY-MM-DD'),  6000.00, 'Withdrawal', NULL); -- 5031
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1012, TO_DATE('2026-12-12', 'YYYY-MM-DD'), 17000.00, 'Deposit',    NULL); -- 5032
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1013, TO_DATE('2026-12-15', 'YYYY-MM-DD'), 13000.00, 'Transfer',   NULL); -- 5033
INSERT INTO TRANSACTION_LOG (TransID, AccountNo, TransDate, Amount, TransType, InitiatorID)
VALUES (seq_trans.NEXTVAL, 1001, TO_DATE('2026-12-18', 'YYYY-MM-DD'), 26000.00, 'Deposit',    NULL); -- 5034

-- ----------------------------------------------------------------------------
-- 10. INSERT LOANS (8 loans across all 3 branches)
-- ----------------------------------------------------------------------------
INSERT INTO LOAN (LoanNo, BranchID, PersonID, Amount, InterestRate)
VALUES (7001, 1, 2,  500000.00, 11.50); -- Fatima Zahra @ Islamabad
INSERT INTO LOAN (LoanNo, BranchID, PersonID, Amount, InterestRate)
VALUES (7002, 2, 3,  350000.00, 12.25); -- Bilal Siddiqui @ Lahore
INSERT INTO LOAN (LoanNo, BranchID, PersonID, Amount, InterestRate)
VALUES (7003, 3, 11, 800000.00, 10.75); -- Daniel Brooks @ Karachi
INSERT INTO LOAN (LoanNo, BranchID, PersonID, Amount, InterestRate)
VALUES (7004, 1, 14, 250000.00, 11.00); -- Sana Iqbal @ Islamabad
INSERT INTO LOAN (LoanNo, BranchID, PersonID, Amount, InterestRate)
VALUES (7005, 2, 16, 450000.00, 12.00); -- Maria Santos @ Lahore
INSERT INTO LOAN (LoanNo, BranchID, PersonID, Amount, InterestRate)
VALUES (7006, 3, 23, 300000.00, 10.50); -- Nida Aslam @ Karachi
INSERT INTO LOAN (LoanNo, BranchID, PersonID, Amount, InterestRate)
VALUES (7007, 1, 30, 600000.00, 11.75); -- Daniel Okafor @ Islamabad
INSERT INTO LOAN (LoanNo, BranchID, PersonID, Amount, InterestRate)
VALUES (7008, 2, 25, 150000.00, 12.50); -- Rabia Hussain @ Lahore

-- ----------------------------------------------------------------------------
-- 11. UPDATE STATEMENTS (circular FKs + initiator links)
-- ----------------------------------------------------------------------------

-- 11a. Assign Branch Managers (1:1 manages relationship)
UPDATE BRANCH SET ManagerID = 201 WHERE BranchID = 1;
UPDATE BRANCH SET ManagerID = 202 WHERE BranchID = 2;
UPDATE BRANCH SET ManagerID = 203 WHERE BranchID = 3;

-- 11b. Assign Employees to Branches (1:M employs relationship)
UPDATE EMPLOYEE SET BranchID = 1 WHERE EmployeeID = 201;
UPDATE EMPLOYEE SET BranchID = 2 WHERE EmployeeID = 202;
UPDATE EMPLOYEE SET BranchID = 3 WHERE EmployeeID = 203;
UPDATE EMPLOYEE SET BranchID = 1 WHERE EmployeeID = 204;
UPDATE EMPLOYEE SET BranchID = 2 WHERE EmployeeID = 205;
UPDATE EMPLOYEE SET BranchID = 3 WHERE EmployeeID = 206;
UPDATE EMPLOYEE SET BranchID = 1 WHERE EmployeeID = 207;
UPDATE EMPLOYEE SET BranchID = 2 WHERE EmployeeID = 208;

-- 11c. Link Transactions to Initiators (all 35 rows)
UPDATE TRANSACTION_LOG SET InitiatorID = 301 WHERE TransID IN (5000, 5001, 5003, 5026);
UPDATE TRANSACTION_LOG SET InitiatorID = 302 WHERE TransID IN (5002, 5004, 5006, 5008, 5009, 5011, 5015, 5028, 5029);
UPDATE TRANSACTION_LOG SET InitiatorID = 303 WHERE TransID IN (5005, 5007, 5013, 5027);
UPDATE TRANSACTION_LOG SET InitiatorID = 304 WHERE TransID IN (5010, 5012, 5014, 5017, 5020, 5031, 5034);
UPDATE TRANSACTION_LOG SET InitiatorID = 305 WHERE TransID IN (5016, 5018, 5019, 5021, 5022, 5023, 5024, 5025, 5030, 5032, 5033);

-- ----------------------------------------------------------------------------
-- 12. DELETE STATEMENTS (simple delete + ON DELETE CASCADE demonstration)
-- ----------------------------------------------------------------------------

-- 12a. Simple DELETE: remove Fatima Zahra's obsolete work landline
DELETE FROM CUSTOMER_PHONE
WHERE  CustomerID = 102
  AND  PhoneNumber = '051-2278899';

-- 12b. Cascade DELETE: delete Account 1005 (Joint Checking Account, Karachi)
--      Cascades to: 1 CHECKING_ACCOUNT row, 2 ACCOUNT_OWNER rows, 2 TRANSACTION_LOG rows.
DELETE FROM ACCOUNT
WHERE  AccountNo = 1005;

COMMIT;

-- ----------------------------------------------------------------------------
-- 13. VERIFICATION: Row counts after COMMIT
-- ----------------------------------------------------------------------------
SELECT 'PERSON' AS table_name, COUNT(*) AS row_count FROM PERSON
UNION ALL SELECT 'CUSTOMER',              COUNT(*) FROM CUSTOMER
UNION ALL SELECT 'CUSTOMER_PHONE',        COUNT(*) FROM CUSTOMER_PHONE
UNION ALL SELECT 'EMPLOYEE',              COUNT(*) FROM EMPLOYEE
UNION ALL SELECT 'BRANCH',                COUNT(*) FROM BRANCH
UNION ALL SELECT 'ACCOUNT',               COUNT(*) FROM ACCOUNT
UNION ALL SELECT 'SAVINGS_ACCOUNT',       COUNT(*) FROM SAVINGS_ACCOUNT
UNION ALL SELECT 'CHECKING_ACCOUNT',      COUNT(*) FROM CHECKING_ACCOUNT
UNION ALL SELECT 'ACCOUNT_OWNER',         COUNT(*) FROM ACCOUNT_OWNER
UNION ALL SELECT 'TRANSACTION_INITIATOR', COUNT(*) FROM TRANSACTION_INITIATOR
UNION ALL SELECT 'TRANSACTION_LOG',       COUNT(*) FROM TRANSACTION_LOG
UNION ALL SELECT 'LOAN',                  COUNT(*) FROM LOAN;
