# Class diagram (SRS Figure 6) — implemented in `server/core.js`
```mermaid
classDiagram
  class User { +email +rank +login() +logout() +changePassword(old,new) +inScope(staff) }
  class DepartmentAdmin { +reviewRequest(id,approve,comment) +inScope(staff) }
  class UniversityAdmin { +inScope(staff) }
  class SuperAdmin { +inScope(staff) }
  User <|-- DepartmentAdmin
  DepartmentAdmin <|-- UniversityAdmin
  UniversityAdmin <|-- SuperAdmin
  class AuthService { +login() +session() +forgot() +reset() +activate() +createAccount() }
  class RequestService { +submit() +pending() +cancel() +decide() }
  class SearchService { +search() +suggest() +index() +log() }
  class ImportService { +validate(rows) +commit(rows) }
  class ReportService { +generate(type,range) }
  class NotificationService { +sendEmail(to,subject,body) }
  class AuditLog { +record() +list() }
  AuthService --> User
  AuthService --> NotificationService
  AuthService --> AuditLog
  RequestService --> NotificationService
  RequestService --> AuditLog
  RequestService --> SearchService
  DepartmentAdmin ..> RequestService : uses
  ImportService --> AuditLog
  UniversityAdmin ..> ReportService : uses
```
Role nesting follows the SRS: Department Admin < University Admin < Super Admin, each inheriting the rights of the previous one over a wider scope.
