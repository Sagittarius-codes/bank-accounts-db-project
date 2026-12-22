# PakBank Demo Credentials

All passwords below are **demo-only**. In the database every password is stored as a bcrypt hash -
these plain values exist only for manual login during the demo.

Generated: 2026-12-22 · Database: `pakbank` · 23 logins

## Quick reference by role

| Role | Demo password | What they can access |
|---|---|---|
| Administrator | `Admin@2026` | Every branch, all users, audit logs, full CRUD |
| Branch manager | `Manager@2026` | Own branch only: accounts, customers, staff, loan approvals |
| Teller | `Teller@2026` | Own branch: deposits, withdrawals, transfers, account opening |
| Customer | `Customer@2026` | Own accounts only: balances, statements, transfers, loans, profile |

## All logins

| # | Role | Name | Login | Password | Branch | Accounts / scope |
|---|---|---|---|---|---|---|
| 1 | admin | Kamran Yousaf | `admin@pakbank.local` | `Admin@2026` | Head Office | All branches |
| 2 | manager | Ahmed Khan | `manager.isb@pakbank.local` | `Manager@2026` | Islamabad | Islamabad Blue Area Branch (branch 1) |
| 3 | manager | Marcus Chen | `manager.khi@pakbank.local` | `Manager@2026` | Karachi | Karachi Clifton Branch (branch 3) |
| 4 | manager | Elena Rostova | `manager.lhr@pakbank.local` | `Manager@2026` | Lahore | Lahore Gulberg Branch (branch 2) |
| 5 | manager | David Kim | `manager.mux@pakbank.local` | `Manager@2026` | Multan | Multan Cantt Branch (branch 6) |
| 6 | manager | Chen Wei | `manager.psh@pakbank.local` | `Manager@2026` | Peshawar | Peshawar University Road Branch (branch 5) |
| 7 | manager | Tariq Mahmood | `manager.rwp@pakbank.local` | `Manager@2026` | Rawalpindi | Rawalpindi Saddar Branch (branch 4) |
| 8 | teller | Kashif Ali | `teller.isb@pakbank.local` | `Teller@2026` | Islamabad | Islamabad Blue Area Branch (branch 1) |
| 9 | teller | Amina Yusuf | `teller.khi@pakbank.local` | `Teller@2026` | Karachi | Karachi Clifton Branch (branch 3) |
| 10 | teller | Sohail Ahmed | `teller.lhr@pakbank.local` | `Teller@2026` | Lahore | Lahore Gulberg Branch (branch 2) |
| 11 | teller | Priya Nair | `teller.rwp@pakbank.local` | `Teller@2026` | Rawalpindi | Rawalpindi Saddar Branch (branch 4) |
| 12 | customer | Arjun Mehta | `arjun.mehta@pakbankmail.pk` | `Customer@2026` | Head Office | 1010 Savings (Primary), 1030 Savings (Primary) |
| 13 | customer | Ayesha Malik | `ayesha.malik@pakbankmail.pk` | `Customer@2026` | Head Office | 1000 Savings (Joint), 1003 Checking (Primary), 1020 Savings (Joint), 1023 Checking (Primary), 1040 Savings (Joint), 1043 Checking (Primary) |
| 14 | customer | Bilal Siddiqui | `bilal.siddiqui@globalmail.com` | `Customer@2026` | Head Office | 1002 Savings (Primary), 1022 Savings (Primary), 1042 Savings (Primary) |
| 15 | customer | Fatima Zahra | `fatima.zahra@pakbankmail.pk` | `Customer@2026` | Head Office | 1001 Checking (Primary), 1021 Checking (Primary), 1041 Checking (Primary) |
| 16 | customer | Hamza Tariq | `hamza.tariq@pakbankmail.pk` | `Customer@2026` | Head Office | 1005 Checking (Primary), 1006 Savings (Primary), 1026 Savings (Primary), 1046 Savings (Primary) |
| 17 | customer | Hina Baig | `hina.baig@globalmail.com` | `Customer@2026` | Head Office | 1004 Savings (Joint), 1011 Checking (Primary), 1024 Savings (Joint), 1031 Checking (Primary), 1044 Savings (Joint) |
| 18 | customer | Maria Santos | `maria.santos@pakbankmail.pk` | `Customer@2026` | Head Office | 1009 Checking (Primary), 1029 Checking (Primary) |
| 19 | customer | Omar Farooq | `omar.farooq@pakbankmail.pk` | `Customer@2026` | Head Office | 1000 Savings (Joint), 1004 Savings (Primary), 1024 Savings (Primary), 1044 Savings (Primary) |
| 20 | customer | Sana Iqbal | `sana.iqbal@pakbankmail.pk` | `Customer@2026` | Head Office | 1007 Checking (Primary), 1012 Savings (Joint), 1027 Checking (Primary), 1032 Savings (Joint), 1047 Checking (Primary) |
| 21 | customer | Sarah O'Connor | `sarah.oconnor@globalmail.com` | `Customer@2026` | Head Office | 1012 Savings (Primary), 1032 Savings (Primary) |
| 22 | customer | Usman Sheikh | `usman.sheikh@globalmail.com` | `Customer@2026` | Head Office | 1008 Savings (Primary), 1028 Savings (Primary) |
| 23 | customer | Zainab Raza | `zainab.raza@globalmail.com` | `Customer@2026` | Head Office | 1025 Checking (Primary), 1045 Checking (Primary) |

## Login tips

- Administrator: `admin@pakbank.local` / `Admin@2026`
- A manager, teller and customer login are listed above for every branch.
- Customer logins see only their own accounts; the Accounts column shows the account numbers and types.
- The same demo passwords are reused per role to keep manual testing simple.
