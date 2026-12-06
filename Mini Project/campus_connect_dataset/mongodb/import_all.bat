@echo off
REM Usage: import_all.bat [mongodb-uri]  (default mongodb://localhost:27017)
set URI=%1
if "%URI%"=="" set URI=mongodb://localhost:27017
mongoimport --uri "%URI%" --db campus_connect --collection departments --drop --jsonArray --file collections\departments.json
mongoimport --uri "%URI%" --db campus_connect --collection company_categories --drop --jsonArray --file collections\company_categories.json
mongoimport --uri "%URI%" --db campus_connect --collection job_roles --drop --jsonArray --file collections\job_roles.json
mongoimport --uri "%URI%" --db campus_connect --collection learning_resources --drop --jsonArray --file collections\learning_resources.json
mongoimport --uri "%URI%" --db campus_connect --collection placement_sources --drop --jsonArray --file collections\placement_sources.json
mongoimport --uri "%URI%" --db campus_connect --collection settings --drop --jsonArray --file collections\settings.json
mongoimport --uri "%URI%" --db campus_connect --collection reports --drop --jsonArray --file collections\reports.json
mongoimport --uri "%URI%" --db campus_connect --collection notifications --drop --jsonArray --file collections\notifications.json
mongoimport --uri "%URI%" --db campus_connect --collection audit_logs --drop --jsonArray --file collections\audit_logs.json
mongoimport --uri "%URI%" --db campus_connect --collection connections --drop --jsonArray --file collections\connections.json
mongoimport --uri "%URI%" --db campus_connect --collection student_roadmap_progress --drop --jsonArray --file collections\student_roadmap_progress.json
mongoimport --uri "%URI%" --db campus_connect --collection companies --drop --jsonArray --file collections\companies.json
mongoimport --uri "%URI%" --db campus_connect --collection users --drop --jsonArray --file collections\users.json
mongoimport --uri "%URI%" --db campus_connect --collection placement_records --drop --jsonArray --file collections\placement_records.json
mongoimport --uri "%URI%" --db campus_connect --collection roadmaps --drop --jsonArray --file collections\roadmaps.json
mongoimport --uri "%URI%" --db campus_connect --collection posts --drop --jsonArray --file collections\posts.json
mongoimport --uri "%URI%" --db campus_connect --collection companies_real_reference --drop --jsonArray --file collections\companies_real_reference.json
