# ERD (SRS Figure 5) — matches `server/schema.sql`
Open this file on GitHub, in VS Code (Markdown Preview Mermaid Support) or at mermaid.live to see the diagram.

```mermaid
erDiagram
  university ||--o{ college : has
  college ||--o{ department : has
  university ||--o{ staff : "employs (tenant key)"
  department ||--o{ staff : employs
  position ||--o{ staff : "held by"
  role ||--o{ user_account : "assigned to"
  university |o--o{ user_account : scopes
  department |o--o{ user_account : scopes
  user_account |o--o| staff : "owns profile"
  user_account ||--o{ user_token : has
  user_account ||--o{ session : has
  user_account ||--o{ audit_log : performs
  staff ||--o{ profile_update_request : requests
  user_account ||--o{ profile_update_request : "submits / reviews"
  staff ||--o{ publication : authors
  staff ||--o{ staff_fts : "search index"
  university { int university_id PK  text name UK  text short_name  text email_domain UK  text status }
  college { int college_id PK  int university_id FK  text name  int is_archived }
  department { int department_id PK  int college_id FK  text name  text code  int is_archived }
  position { int position_id PK  text title UK  text category }
  role { int role_id PK  text name UK }
  user_account { int user_id PK  int role_id FK  int university_id FK  int department_id FK  text email UK  text password_hash  int failed_attempts  int locked_until  int is_active }
  staff { int staff_id PK  int university_id FK  int department_id FK  int position_id FK  int user_id FK  text employee_no  text first_name  text last_name  text email UK  text email_visibility  text phone_visibility  text status }
  user_token { int token_id PK  int user_id FK  text token_hash UK  text purpose  int expires_at  text used_at }
  profile_update_request { int request_id PK  int staff_id FK  int submitted_by FK  int reviewed_by FK  int level  text field  text changes  text status  text review_comment }
  search_log { int search_id PK  text term  text filters  int result_count  text searched_at }
  audit_log { int log_id PK  int user_id  int university_id  text action  text entity_type  int entity_id  text logged_at }
  publication { int publication_id PK  int staff_id FK  text title  int year }
  session { text sid_hash PK  int user_id FK  text csrf  int last_seen }
```
Integrity rules in the database: foreign keys everywhere, `UNIQUE(university_id, employee_no)`, `CHECK(reviewed_by <> submitted_by)`, and triggers that make `audit_log` impossible to change or delete.
