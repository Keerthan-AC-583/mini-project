# Campus Connect (BMSCE) — Official Data Dictionary & Schema Specification

> **Version**: 2.0.0  
> **Institution**: BMS College of Engineering (BMSCE), Bengaluru  
> **Scope**: Placement Intelligence, Student Profiles, Academic Roadmaps, Moderated Knowledge Feed, Interview Question Banks, and Senior Referral Listings.  
> **Data Governance Architecture**: Strict partition between **Synthetic Demonstration Data (`DEMO`)** and **Official Coordinator Verified Data (`VERIFIED`)**.

---

## 🏛️ Executive Data Governance Principles

1. **Zero-Fabrication Guarantee**:
   - `DEMO` synthetic test records never pollute official college placement analytics or accreditation statistics.
   - Verified statistics are calculated **strictly** where `verificationStatus === 'VERIFIED'`.
2. **Two-Stage Ingestion Pipeline**:
   - Spreadsheets or JSON imports uploaded by placement representatives enter a temporary queue as `PENDING_VERIFICATION`.
   - Records only attain `VERIFIED` status upon explicit coordinator review with recorded audit rationale.
3. **Student Anonymisation & Privacy Compliance**:
   - Public and research analytics mask identifiable student names and USNs (e.g., `BMSCE-CSE-2025-042`), presenting only branch, graduation year, and compensation metrics.

---

## 📊 File-by-File Column Definitions & Metadata

### 1. `placement_records.csv` & `PlacementRecord` Schema

The central dataset containing annual campus recruitment drives, company offers, compensation breakdowns, and eligibility criteria.

| Column Name | Data Type | Nullable | Allowed Values / Format | Description & Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `record_id` | String (UUID / `PRxxxx`) | No | `PR0001` - `PR9999` or UUIDv4 | Unique primary key identifying the placement record. |
| `company_id` | String (`Cxxx`) | Yes | FK referencing `companies.csv` (e.g. `C030`) | Internal identifier of the hiring corporate organization. |
| `company_name` | String | No | e.g. "Google", "Microsoft", "Cisco Systems" | Legal name of recruiting enterprise. |
| `role` / `jobRole` | String | No | SDE 1, Full Stack, Data Analyst, Cloud DevOps, Embedded | Standardized taxonomy of job designation. |
| `category` | String | No | `Product-Based`, `Service-Based`, `Startups`, `Fintech`, `AI & ML`, `Data & Analytics`, `Cloud & Infrastructure` | Industry classification band. |
| `recruitment_year` | Integer | No | `2020` - `2030` | Calendar year the recruitment drive occurred. |
| `academic_year` | String | No | Format: `YYYY-YY` (e.g., `2024-25`) | Academic session of the graduating batch. |
| `employment_type` | String | No | `Full-Time`, `Internship`, `Internship + PPO` | Offer engagement contract structure. |
| `eligible_departments` | Pipe-delimited String / JSON Array | No | `CSE`, `ISE`, `ECE`, `EEE`, `MECH`, `CIVIL`, `AIML`, `DATA_SCIENCE` | BMSCE engineering branches eligible for recruitment drive. |
| `min_cgpa` | Float | Yes | `0.0` - `10.0` (typically `6.5` - `8.5`) | Minimum CGPA threshold required to appear for drive. |
| `offer_type` | String | Yes | `On-Campus`, `Off-Campus`, `PPO`, `Internship` | Mechanism through which placement opportunity was secured. |
| `location` | String | Yes | e.g. "Bengaluru", "Hyderabad", "Remote" | Base employment reporting city. |
| `bond_period_years` | Float | Yes | `0.0`, `1.0`, `1.5`, `2.0` | Mandatory employment service agreement tenure in years. |
| `annual_ctc` | Float / Currency | Yes | Integer INR value (e.g. `1800000` = 18 LPA) | Total annual cost to company in INR. |
| `fixed_compensation` | Float / Currency | Yes | Integer INR value (e.g. `1500000`) | Base guaranteed salary excluding bonuses/stocks. |
| `variable_compensation`| Float / Currency | Yes | Integer INR value (e.g. `300000`) | Performance incentive, joining bonus, or vesting component. |
| `internship_stipend` | Float / Monthly INR | Yes | e.g. `60000` = ₹60,000 / month | Monthly stipend provided during preliminary internship tenure. |
| `selection_process` | Pipe-delimited String | No | `Online Test\|Technical 1\|HR Round` | Ordered sequence of hiring evaluation stages. |
| `verification_status` | String (Enum) | No | `DEMO`, `PENDING_VERIFICATION`, `VERIFIED`, `REJECTED`, `ARCHIVED` | Core governance state of the placement record. |

---

### 2. `users.csv` & `User` Schema

User authentication, identity verification, and role-based permissions.

| Column Name | Data Type | Nullable | Allowed Values / Format | Description & Purpose |
| :--- | :--- | :--- | :--- | :--- |
| `user_id` | String (`Uxxx` / UUID) | No | `U001` - `U999` or UUIDv4 | Unique primary key for user account. |
| `email` | String | No | Must match `@bmsce.ac.in` domain | College-issued institutional email address. |
| `password_hash` | String | No | Bcrypt hash (`$2a$10$...`) | Secure salted hash of user password. |
| `role` | String (Enum) | No | `STUDENT`, `SENIOR_ALUMNI`, `PLACEMENT_COORDINATOR`, `ADMINISTRATOR` | RBAC role granting granular endpoint authorization. |
| `full_name` | String | No | 2 - 100 characters | Legal student / staff full name. |
| `college_id` | String | Yes | Format: `1BM[YY][DEPT][NUM]` (e.g. `1BM22CS101`) | Official BMSCE University Seat Number (USN). |
| `is_email_verified`| Boolean | No | `True`, `False` | Whether account verified 6-digit OTP challenge. |
| `is_active` | Boolean | No | `True`, `False` | Account activation toggle for security governance. |

---

### 3. `student_profiles.csv` & `StudentProfile` Schema

Student professional identity, academic metrics, and placement preferences.

| Column Name | Data Type | Nullable | Format / Range | Description |
| :--- | :--- | :--- | :--- | :--- |
| `profile_id` | String | No | UUIDv4 | Profile identifier. |
| `user_id` | String | No | FK to `users.csv` | Associated user identifier. |
| `department` | String | No | `CSE`, `ISE`, `ECE`, `EEE`, `MECH`, `CIVIL`, `AIML`, `DATA_SCIENCE` | Enrolled academic engineering branch. |
| `current_semester`| Integer | No | `1` to `8` | Current semester of undergraduate study. |
| `graduation_year` | Integer | No | `2020` to `2030` | Expected or past graduation year. |
| `cgpa` | Float | Yes | `0.0` - `10.0` | Cumulative Grade Point Average. |
| `skills` | JSON Array | No | `["React", "Node.js", "Docker"]` | Technical competencies claimed by student. |
| `github_url` | String | Yes | Valid HTTPS URL | Link to student's GitHub portfolio. |
| `linkedin_url` | String | Yes | Valid HTTPS URL | Link to student's LinkedIn profile. |

---

### 4. `interview_questions.csv` & `InterviewQuestion` Schema

Curated peer-shared interview questions tagged by company, evaluation round, and subject matter.

| Column Name | Data Type | Allowed Values | Description |
| :--- | :--- | :--- | :--- |
| `id` | String (UUID) | UUIDv4 | Unique question identifier. |
| `company_name` | String | e.g. "Microsoft", "Cisco Systems" | Enterprise where question was encountered. |
| `job_role` | String | SDE 1, Cloud Developer, Embedded Engineer | Target designation. |
| `round_name` | String | Online Assessment, Technical Round 1, System Design, HR | Interview round. |
| `topic` | String | `DSA`, `DBMS`, `Operating Systems`, `Networks`, `System Design`, `HR` | Technical topic category. |
| `difficulty` | String | `Easy`, `Medium`, `Hard` | Cognitive difficulty bracket. |
| `question_title`| String | Short concise question statement | Problem heading. |
| `suggested_approach` | String | Text explanation of optimal algorithm / design | Recommended approach and complexity analysis. |
| `peer_author` | String | Student or Alumni Name / Anonymous | Attribution of contributor. |
| `upvotes` | Integer | >= 0 | Helpful peer community votes. |

---

### 5. `job_postings.csv` & `JobPosting` Schema

Opportunities, referrals, and off-campus listings posted by seniors and coordinators.

| Column Name | Data Type | Description |
| :--- | :--- | :--- |
| `id` | String (UUID) | Job opening identifier. |
| `title` | String | Role designation title. |
| `company_name` | String | Recruiting corporate organization. |
| `job_role` | String | SDE, Analyst, Cloud DevOps, Embedded Engineer. |
| `batch_eligible` | String | Eligible graduation years (e.g. "2024, 2025, 2026"). |
| `employment_type`| String | `Full-Time`, `Internship`, `Referral`, `PPO`. |
| `location` | String | Reporting office city or Remote. |
| `ctc_or_stipend` | String | Package or stipend range (e.g. "18 - 24 LPA"). |
| `posted_by_id` | String | User ID of senior or coordinator. |
| `applicants_count`| Integer | Total student referral applications submitted. |

---

## 📈 Unit Specifications & Mathematical Conversions

- **Monetary Units**: All annual packages (`annualCtc`, `fixedCompensation`, `variableCompensation`) are stored in integer Indian Rupees (**INR**).
  - To display in Lakhs Per Annum (LPA): `LPA = annualCtc / 100,000` (e.g. `2,400,000 INR = 24.0 LPA`).
- **Monthly Stipends**: Stored in integer INR per month (e.g. `60,000 INR/month`).
- **Academic Grading**: CGPA is calibrated on the standard 10.0 BMSCE Autonomous grading scale (`0.00` to `10.00`).
