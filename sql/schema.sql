-- ============================================================================
-- Bank Accounts and Transactions Management System
-- File: sql/schema.sql
-- Target: Oracle Database (Oracle FreeSQL - user's assigned schema only)
-- Notes:
--   * NO CREATE DATABASE, CREATE USER, tablespace, or DBA commands.
--   * NO SQL*Plus-only commands (SET, PROMPT, SPOOL, etc.).
--   * Safe, re-runnable cleanup drops ONLY this project's objects.
--   * Circular dependencies (BRANCH <-> EMPLOYEE) handled via ALTER TABLE.
--   * TRANSACTION_LOG.InitiatorID FK added via ALTER TABLE.
--   * Disjoint specialization (ACCOUNT -> SAVINGS_ACCOUNT / CHECKING_ACCOUNT)
--     enforced with BEFORE INSERT OR UPDATE triggers.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. SAFE RE-RUNNABLE CLEANUP (drops only this project's objects)
-- ----------------------------------------------------------------------------
BEGIN
    FOR t IN (
        SELECT trigger_name FROM user_triggers
        WHERE trigger_name IN ('TRG_SAVINGS_DISJOINT', 'TRG_CHECKING_DISJOINT')
    ) LOOP
        EXECUTE IMMEDIATE 'DROP TRIGGER "' || t.trigger_name || '"';
    END LOOP;
END;
/

BEGIN
    FOR tbl IN (
        SELECT column_value AS table_name
        FROM TABLE(SYS.ODCIVARCHAR2LIST(
            'LOAN',
            'TRANSACTION_LOG',
            'TRANSACTION_INITIATOR',
            'ACCOUNT_OWNER',
            'CHECKING_ACCOUNT',
            'SAVINGS_ACCOUNT',
            'ACCOUNT',
            'CUSTOMER_PHONE',
            'CUSTOMER',
            'BRANCH',
            'EMPLOYEE',
            'PERSON'
        ))
    ) LOOP
        BEGIN
            EXECUTE IMMEDIATE 'DROP TABLE "' || tbl.table_name || '" CASCADE CONSTRAINTS PURGE';
        EXCEPTION
            WHEN OTHERS THEN
                IF SQLCODE != -942 THEN
                    RAISE;
                END IF;
        END;
    END LOOP;
END;
/

BEGIN
    FOR s IN (
        SELECT column_value AS seq_name
        FROM TABLE(SYS.ODCIVARCHAR2LIST(
            'SEQ_TRANS',
            'SEQ_ACCOUNT',
            'SEQ_PERSON'
        ))
    ) LOOP
        BEGIN
            EXECUTE IMMEDIATE 'DROP SEQUENCE "' || s.seq_name || '"';
        EXCEPTION
            WHEN OTHERS THEN
                IF SQLCODE != -2289 THEN
                    RAISE;
                END IF;
        END;
    END LOOP;
END;
/

-- ----------------------------------------------------------------------------
-- 1. SEQUENCES (NOCACHE keeps IDs gap-free and predictable in FreeSQL)
-- ----------------------------------------------------------------------------
CREATE SEQUENCE seq_person  START WITH 1    INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_account START WITH 1000 INCREMENT BY 1 NOCACHE NOCYCLE;
CREATE SEQUENCE seq_trans   START WITH 5000 INCREMENT BY 1 NOCACHE NOCYCLE;

-- ----------------------------------------------------------------------------
-- 2. TABLES (12 tables)
-- ----------------------------------------------------------------------------

-- Table 1: PERSON (Supertype for overlapping CUSTOMER and EMPLOYEE)
CREATE TABLE PERSON (
    PersonID   NUMBER(10)    CONSTRAINT pk_person PRIMARY KEY,
    FirstName  VARCHAR2(50)  NOT NULL,
    LastName   VARCHAR2(50)  NOT NULL,
    DOB        DATE
);

-- Table 2: CUSTOMER (Subtype of PERSON; overlapping allowed)
CREATE TABLE CUSTOMER (
    CustomerID NUMBER(10)    CONSTRAINT pk_customer PRIMARY KEY,
    PersonID   NUMBER(10)    NOT NULL,
    Email      VARCHAR2(100),
    CONSTRAINT uq_customer_person UNIQUE (PersonID),
    CONSTRAINT uq_customer_email  UNIQUE (Email),
    CONSTRAINT fk_customer_person FOREIGN KEY (PersonID)
        REFERENCES PERSON(PersonID)
);

-- Table 3: CUSTOMER_PHONE (Multivalued attribute of CUSTOMER)
CREATE TABLE CUSTOMER_PHONE (
    CustomerID  NUMBER(10)   NOT NULL,
    PhoneNumber VARCHAR2(25) NOT NULL,
    PhoneType   VARCHAR2(10) NOT NULL,
    CONSTRAINT pk_customer_phone PRIMARY KEY (CustomerID, PhoneNumber),
    CONSTRAINT fk_custphone_customer FOREIGN KEY (CustomerID)
        REFERENCES CUSTOMER(CustomerID) ON DELETE CASCADE,
    CONSTRAINT chk_phone_type CHECK (PhoneType IN ('Mobile', 'Home', 'Work'))
);

-- Table 4: EMPLOYEE (Subtype of PERSON; BranchID added below via ALTER TABLE)
CREATE TABLE EMPLOYEE (
    EmployeeID NUMBER(10)    CONSTRAINT pk_employee PRIMARY KEY,
    PersonID   NUMBER(10)    NOT NULL,
    HireDate   DATE          NOT NULL,
    Salary     NUMBER(12, 2) NOT NULL,
    CONSTRAINT uq_employee_person UNIQUE (PersonID),
    CONSTRAINT chk_employee_salary CHECK (Salary > 0),
    CONSTRAINT fk_employee_person FOREIGN KEY (PersonID)
        REFERENCES PERSON(PersonID)
);

-- Table 5: BRANCH (Composite Address: Street, City; 1:1 manages via ManagerID)
CREATE TABLE BRANCH (
    BranchID   NUMBER(10)    CONSTRAINT pk_branch PRIMARY KEY,
    BranchName VARCHAR2(100) NOT NULL,
    Street     VARCHAR2(120),
    City       VARCHAR2(60),
    ManagerID  NUMBER(10),
    CONSTRAINT uq_branch_manager UNIQUE (ManagerID),
    CONSTRAINT fk_branch_manager FOREIGN KEY (ManagerID)
        REFERENCES EMPLOYEE(EmployeeID) ON DELETE SET NULL
);

-- Resolve BRANCH <-> EMPLOYEE circular dependency (1:M employs)
ALTER TABLE EMPLOYEE
    ADD (
        BranchID NUMBER(10),
        CONSTRAINT fk_employee_branch FOREIGN KEY (BranchID)
            REFERENCES BRANCH(BranchID) ON DELETE SET NULL
    );

-- Table 6: ACCOUNT (Supertype for disjoint SAVINGS_ACCOUNT / CHECKING_ACCOUNT)
CREATE TABLE ACCOUNT (
    AccountNo NUMBER(10)    CONSTRAINT pk_account PRIMARY KEY,
    BranchID  NUMBER(10)    NOT NULL,
    Balance   NUMBER(14, 2) DEFAULT 0 NOT NULL,
    CONSTRAINT chk_acct_balance CHECK (Balance >= 0),
    CONSTRAINT fk_acct_branch FOREIGN KEY (BranchID)
        REFERENCES BRANCH(BranchID)
);

-- Table 7: SAVINGS_ACCOUNT (Disjoint subtype of ACCOUNT)
CREATE TABLE SAVINGS_ACCOUNT (
    AccountNo    NUMBER(10)   CONSTRAINT pk_savings PRIMARY KEY,
    InterestRate NUMBER(5, 2) NOT NULL,
    CONSTRAINT chk_savings_rate CHECK (InterestRate >= 0),
    CONSTRAINT fk_savings_acct FOREIGN KEY (AccountNo)
        REFERENCES ACCOUNT(AccountNo) ON DELETE CASCADE
);

-- Table 8: CHECKING_ACCOUNT (Disjoint subtype of ACCOUNT)
CREATE TABLE CHECKING_ACCOUNT (
    AccountNo      NUMBER(10)    CONSTRAINT pk_checking PRIMARY KEY,
    OverdraftLimit NUMBER(12, 2) DEFAULT 0 NOT NULL,
    CONSTRAINT chk_checking_overdraft CHECK (OverdraftLimit >= 0),
    CONSTRAINT fk_checking_acct FOREIGN KEY (AccountNo)
        REFERENCES ACCOUNT(AccountNo) ON DELETE CASCADE
);

-- Table 9: ACCOUNT_OWNER (M:N between ACCOUNT and PERSON)
CREATE TABLE ACCOUNT_OWNER (
    AccountNo     NUMBER(10)   NOT NULL,
    PersonID      NUMBER(10)   NOT NULL,
    OwnershipType VARCHAR2(10) NOT NULL,
    CONSTRAINT pk_account_owner PRIMARY KEY (AccountNo, PersonID),
    CONSTRAINT chk_ownership_type CHECK (OwnershipType IN ('Primary', 'Joint')),
    CONSTRAINT fk_owner_acct FOREIGN KEY (AccountNo)
        REFERENCES ACCOUNT(AccountNo) ON DELETE CASCADE,
    CONSTRAINT fk_owner_person FOREIGN KEY (PersonID)
        REFERENCES PERSON(PersonID) ON DELETE CASCADE
);

-- Table 10: TRANSACTION_INITIATOR (Union type / category: Customer XOR Employee)
CREATE TABLE TRANSACTION_INITIATOR (
    InitiatorID NUMBER(10) CONSTRAINT pk_init PRIMARY KEY,
    CustomerID  NUMBER(10),
    EmployeeID  NUMBER(10),
    CONSTRAINT uq_init_customer UNIQUE (CustomerID),
    CONSTRAINT uq_init_employee UNIQUE (EmployeeID),
    CONSTRAINT fk_init_customer FOREIGN KEY (CustomerID)
        REFERENCES CUSTOMER(CustomerID),
    CONSTRAINT fk_init_employee FOREIGN KEY (EmployeeID)
        REFERENCES EMPLOYEE(EmployeeID),
    CONSTRAINT chk_init_xor CHECK (
        (CustomerID IS NOT NULL AND EmployeeID IS NULL) OR
        (CustomerID IS NULL AND EmployeeID IS NOT NULL)
    )
);

-- Table 11: TRANSACTION_LOG (InitiatorID added below via ALTER TABLE)
CREATE TABLE TRANSACTION_LOG (
    TransID   NUMBER(10)    CONSTRAINT pk_trans PRIMARY KEY,
    AccountNo NUMBER(10)    NOT NULL,
    TransDate DATE          DEFAULT SYSDATE NOT NULL,
    Amount    NUMBER(14, 2) NOT NULL,
    TransType VARCHAR2(20)  NOT NULL,
    CONSTRAINT chk_trans_amount CHECK (Amount > 0),
    CONSTRAINT chk_trans_type CHECK (TransType IN ('Deposit', 'Withdrawal', 'Transfer')),
    CONSTRAINT fk_trans_acct FOREIGN KEY (AccountNo)
        REFERENCES ACCOUNT(AccountNo) ON DELETE CASCADE
);

-- Add InitiatorID FK to TRANSACTION_LOG via ALTER TABLE
ALTER TABLE TRANSACTION_LOG
    ADD (
        InitiatorID NUMBER(10),
        CONSTRAINT fk_trans_initiator FOREIGN KEY (InitiatorID)
            REFERENCES TRANSACTION_INITIATOR(InitiatorID) ON DELETE SET NULL
    );

-- Table 12: LOAN (1:M from BRANCH and 1:M from PERSON)
CREATE TABLE LOAN (
    LoanNo       NUMBER(10)    CONSTRAINT pk_loan PRIMARY KEY,
    BranchID     NUMBER(10)    NOT NULL,
    PersonID     NUMBER(10)    NOT NULL,
    Amount       NUMBER(14, 2) NOT NULL,
    InterestRate NUMBER(5, 2)  NOT NULL,
    CONSTRAINT chk_loan_amount CHECK (Amount > 0),
    CONSTRAINT chk_loan_rate   CHECK (InterestRate >= 0),
    CONSTRAINT fk_loan_branch FOREIGN KEY (BranchID)
        REFERENCES BRANCH(BranchID),
    CONSTRAINT fk_loan_person FOREIGN KEY (PersonID)
        REFERENCES PERSON(PersonID)
);

-- ----------------------------------------------------------------------------
-- 3. TRIGGERS (Enforce Disjoint Specialization on ACCOUNT subtypes)
-- ----------------------------------------------------------------------------

-- Prevent inserting/updating an AccountNo in SAVINGS_ACCOUNT if it exists in CHECKING_ACCOUNT
CREATE OR REPLACE TRIGGER trg_savings_disjoint
BEFORE INSERT OR UPDATE OF AccountNo ON SAVINGS_ACCOUNT
FOR EACH ROW
DECLARE
    v_cnt NUMBER;
BEGIN
    SELECT COUNT(*)
    INTO   v_cnt
    FROM   CHECKING_ACCOUNT
    WHERE  AccountNo = :NEW.AccountNo;

    IF v_cnt > 0 THEN
        RAISE_APPLICATION_ERROR(
            -20001,
            'Disjointness violation: Account ' || :NEW.AccountNo ||
            ' already exists in CHECKING_ACCOUNT.'
        );
    END IF;
END;
/

-- Prevent inserting/updating an AccountNo in CHECKING_ACCOUNT if it exists in SAVINGS_ACCOUNT
CREATE OR REPLACE TRIGGER trg_checking_disjoint
BEFORE INSERT OR UPDATE OF AccountNo ON CHECKING_ACCOUNT
FOR EACH ROW
DECLARE
    v_cnt NUMBER;
BEGIN
    SELECT COUNT(*)
    INTO   v_cnt
    FROM   SAVINGS_ACCOUNT
    WHERE  AccountNo = :NEW.AccountNo;

    IF v_cnt > 0 THEN
        RAISE_APPLICATION_ERROR(
            -20002,
            'Disjointness violation: Account ' || :NEW.AccountNo ||
            ' already exists in SAVINGS_ACCOUNT.'
        );
    END IF;
END;
/

-- ----------------------------------------------------------------------------
-- 4. VERIFY CREATED OBJECTS (optional read-only check in FreeSQL worksheet)
-- ----------------------------------------------------------------------------
SELECT table_name
FROM   user_tables
WHERE  table_name IN (
    'PERSON','CUSTOMER','CUSTOMER_PHONE','EMPLOYEE','BRANCH',
    'ACCOUNT','SAVINGS_ACCOUNT','CHECKING_ACCOUNT','ACCOUNT_OWNER',
    'TRANSACTION_INITIATOR','TRANSACTION_LOG','LOAN'
)
ORDER BY table_name;

SELECT sequence_name, min_value, increment_by, last_number
FROM   user_sequences
WHERE  sequence_name IN ('SEQ_PERSON','SEQ_ACCOUNT','SEQ_TRANS')
ORDER BY sequence_name;

SELECT trigger_name, table_name, status
FROM   user_triggers
WHERE  trigger_name IN ('TRG_SAVINGS_DISJOINT','TRG_CHECKING_DISJOINT')
ORDER BY trigger_name;
