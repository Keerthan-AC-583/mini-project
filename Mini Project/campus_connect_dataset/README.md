# Campus Connect - DEMO Dataset

**All records are synthetic DEMO data.** Companies, salaries, placement records and users are fictional and must never be shown as real BMSCE placement results.

Every table/file has at least 50 data rows.

## Contents
- `campus_connect_dataset_DEMO.xlsx` - every table as a sheet
- `csv/` - one CSV per table (relational/PostgreSQL) + `placement_records_flat_DEMO.csv`
- `mongodb/collections/` - MongoDB collections (embedded skills, comments, roadmap semesters/topics)
- `mongodb/import_all.bat` / `import_all.sh` - `mongoimport` scripts (database `campus_connect`)
- `placement_records_DEMO.json` - standalone synthetic export

## Tables
| Table | Rows | Primary key | Description |
|---|---|---|---|
| departments | 50 | department_id | Departments/programmes. ILLUSTRATIVE and configurable - replace with the college's official list. |
| company_categories | 50 | category_id | Company categories: CC01-CC07 are the required defaults; CC08+ are demo admin-added categories. |
| job_roles | 50 | role_id | Job-role taxonomy: first 20 = required starting taxonomy, rest = demo extensions. |
| companies | 60 | company_id | FICTIONAL companies. bmsce_recruitment_verified=false = no claim that the company recruits at BMSCE. |
| company_category_map | 103 | (company_id, category_id) | Many-to-many: companies <-> categories. |
| company_job_roles | 213 | (company_id, role_id) | Many-to-many: companies <-> job roles. |
| placement_sources | 50 | source_id | Data sources. All synthetic batches; real CSV/JSON imports will get their own rows. |
| placement_records | 60 | record_id | SYNTHETIC placement/recruitment records. All DEMO; never counted in verified statistics. students_selected is null. |
| placement_record_skills | 240 | (record_id, skill_name) | Required skills per placement record (many-to-many). |
| users | 62 | user_id | Demo accounts only. password_hash is a placeholder: generate real bcrypt/Argon2 hashes in your seed script. |
| student_profiles | 55 | profile_id | Profiles for students and alumni. show_* flags control visibility within the college community. |
| settings | 50 | key | App configuration key/values (no secrets). |
| roadmaps | 50 | roadmap_id | Roadmaps: 10 career tracks x 5 branch variants (configurable by admins). |
| roadmap_semesters | 400 | roadmap_semester_id | Semester 1-8 per roadmap with goals and project suggestions. |
| roadmap_topics | 1600 | topic_id | Topics per semester. category: ACADEMIC, PROGRAMMING, DEVELOPMENT, CAREER, ADVANCED. Prerequisite = previous topic in same category. |
| student_roadmap_progress | 720 | progress_id | Per-student topic completion (unique on user_id + topic_id). |
| learning_resources | 66 | resource_id | Curated sample resources (public docs/practice sites; re-verify before release). The notes entry is a placeholder with no URL. |
| posts | 60 | post_id | Feed posts. Placement/internship posts carry UNVERIFIED_USER_SUBMITTED; seniors' posts are never auto-verified. |
| comments | 100 | comment_id | Comments on posts. |
| likes | 150 | (post_id, user_id) | Post likes (unique per post+user). |
| connections | 70 | connection_id | Connections between users (unique per pair). |
| saved_posts | 70 | (post_id, user_id) | Bookmarked posts. |
| reports | 60 | report_id | Content reports for moderation. |
| notifications | 70 | notification_id | In-app notifications. |
| audit_logs | 60 | audit_id | Audit trail for imports, edits, verification changes and archival. |

## Conventions
- Multi-value CSV columns use `|` as separator.
- Empty cell = null (unknown), never invented.
- All placement records: `verification_status=DEMO`, `is_demo=true`; `students_selected` is null.
- Some records have missing compensation/fields on purpose (see `data_quality_note`).
- `compensation_type` separates ANNUAL_CTC from STIPEND; CTC is not base salary.
- Companies: `bmsce_recruitment_verified=false` (no claim any company recruits at BMSCE). Company names are invented; any resemblance to real firms is coincidental.
- Departments, categories beyond the 7 defaults, extra job roles and branch-variant roadmaps are demo/configurable entries.
- Learning-resource URLs point to public sites; re-verify before release.

## Real company reference
`companies_real_reference` (67 rows) lists real, publicly known companies with public facts only (name, indicative category, industry, headquarters, website). It is separate from the fictional demo companies and is NOT linked to any placement record. No salaries, interview processes or BMSCE-recruitment claims are included; verify details before publishing.
