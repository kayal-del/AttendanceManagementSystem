# 🎓 EduTrack – College Attendance Management System

<p align="center">
  <strong>A Smart, Secure & Role-Based College Attendance Management Platform</strong>
</p>

<p align="center">
  A full-stack attendance management system designed to simplify academic administration, automate attendance tracking, and provide transparent attendance analytics for colleges.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Java-17-orange?style=for-the-badge&logo=openjdk" />
  <img src="https://img.shields.io/badge/Spring%20Boot-3-brightgreen?style=for-the-badge&logo=springboot" />
  <img src="https://img.shields.io/badge/React-18-blue?style=for-the-badge&logo=react" />
  <img src="https://img.shields.io/badge/PostgreSQL-Database-316192?style=for-the-badge&logo=postgresql" />
  <img src="https://img.shields.io/badge/JWT-Authentication-black?style=for-the-badge&logo=jsonwebtokens" />
</p>

---

## 🌟 Overview

**EduTrack** is a full-stack College Attendance Management System built using **Java 17, Spring Boot 3, React.js, and PostgreSQL**.

It provides three dedicated role-based dashboards for Administrators, Teachers, and Students, enabling efficient management of academic information and attendance records.

The platform includes secure authentication, administrator-controlled registration approval, teacher-class assignments, attendance tracking, automated percentage calculations, attendance analytics, and CSV report generation.

## ✨ Key Features

### 🔐 Authentication & Security
- JWT-based authentication and authorization.
- BCrypt password hashing.
- Role-Based Access Control (RBAC).
- Separate registration and login workflows.
- Admin-controlled teacher and student registration approval.
- Pending and rejected users cannot log in.
- Immediate access revocation for deactivated users.

### 👨‍💼 Admin Dashboard
- Manage departments, courses, and subjects.
- Create and manage classes and sections.
- Manage student and teacher accounts.
- Approve or reject registration requests.
- Assign teachers to classes and subjects.
- Monitor attendance records and statistics.
- Generate and view attendance reports.

### 👨‍🏫 Teacher Dashboard
- View assigned classes and subjects.
- Access assigned student lists.
- Mark students as Present or Absent.
- Submit and update attendance records.
- Reopen existing attendance sessions for editing.
- View attendance modification history through audit logs.

### 🎓 Student Dashboard
- View overall attendance percentage.
- Monitor subject-wise attendance statistics.
- View monthly attendance summaries.
- Access daily attendance history.
- Filter attendance records by date.
- Receive warnings when attendance falls below 75%.
- Download attendance reports in CSV format.

### 📊 Attendance Management & Analytics
- Automated attendance percentage calculation.
- Date and session-based attendance management.
- Duplicate attendance sheet prevention.
- Attendance editing with audit logging.
- Future-date attendance submission prevention.
- Configurable attendance threshold.
- Subject-wise and overall attendance tracking.

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Backend | Java 17, Spring Boot 3 |
| Frontend | React.js 18, Vite |
| Database | PostgreSQL |
| ORM | Spring Data JPA, Hibernate |
| Authentication | JWT |
| Password Security | BCrypt |
| Authorization | Spring Security, RBAC |
| Styling | Tailwind CSS, DaisyUI |
| Charts & Analytics | Recharts |
| Icons | Lucide React |
| Build Tool | Maven |
| API Communication | REST APIs |

## 🏗️ System Architecture

EduTrack follows a layered backend architecture and a component-based React frontend.

```text
                 ┌──────────────────────┐
                 │      React.js        │
                 │      Frontend        │
                 └──────────┬───────────┘
                            │
                       REST APIs
                            │
                 ┌──────────▼───────────┐
                 │    Spring Boot 3     │
                 │       Backend        │
                 ├──────────────────────┤
                 │   Controllers        │
                 │   Services           │
                 │   Repositories       │
                 │   Security / JWT     │
                 │   Attendance Logic   │
                 └──────────┬───────────┘
                            │
                         JPA / ORM
                            │
                 ┌──────────▼───────────┐
                 │     PostgreSQL       │
                 │      Database        │
                 └──────────────────────┘
```

## 📂 Project Directory Structure

```text
EduTrack-College-Attendance-Management-System/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/com/college/attendance/
│   │   │   │   │
│   │   │   │   ├── config/
│   │   │   │   │   ├── DataSeeder.java
│   │   │   │   │   ├── SecurityConfig.java
│   │   │   │   │   └── TestDataSourceConfig.java
│   │   │   │   │
│   │   │   │   ├── dto/
│   │   │   │   │   └── Dto.java
│   │   │   │   │
│   │   │   │   ├── model/
│   │   │   │   │   ├── User.java
│   │   │   │   │   ├── Role.java
│   │   │   │   │   ├── ApprovalStatus.java
│   │   │   │   │   ├── Student.java
│   │   │   │   │   ├── Teacher.java
│   │   │   │   │   ├── Department.java
│   │   │   │   │   ├── Course.java
│   │   │   │   │   ├── Subject.java
│   │   │   │   │   ├── ClassRoom.java
│   │   │   │   │   ├── TeacherAssignment.java
│   │   │   │   │   ├── ScheduleEntry.java
│   │   │   │   │   ├── AttendanceSheet.java
│   │   │   │   │   ├── AttendanceRecord.java
│   │   │   │   │   ├── AttendanceStatus.java
│   │   │   │   │   └── AuditLog.java
│   │   │   │   │
│   │   │   │   ├── repo/
│   │   │   │   │   └── *Repository.java
│   │   │   │   │
│   │   │   │   ├── security/
│   │   │   │   │   ├── JwtFilter.java
│   │   │   │   │   └── JwtService.java
│   │   │   │   │
│   │   │   │   ├── service/
│   │   │   │   │   ├── AdminAttendanceService.java
│   │   │   │   │   ├── AdminPortalService.java
│   │   │   │   │   ├── ApiException.java
│   │   │   │   │   ├── AttendanceCalculator.java
│   │   │   │   │   ├── AttendanceDashboardService.java
│   │   │   │   │   ├── AttendanceService.java
│   │   │   │   │   ├── StudentAttendanceService.java
│   │   │   │   │   ├── StudentPortalService.java
│   │   │   │   │   └── TeacherPortalService.java
│   │   │   │   │
│   │   │   │   ├── web/
│   │   │   │   │   ├── AdminController.java
│   │   │   │   │   ├── AuthController.java
│   │   │   │   │   ├── StudentController.java
│   │   │   │   │   ├── TeacherController.java
│   │   │   │   │   └── GlobalExceptionHandler.java
│   │   │   │   │
│   │   │   │   └── AttendanceApplication.java
│   │   │   │
│   │   │   └── resources/
│   │   │       └── db/migration/
│   │   │           └── V1__add_user_approval_status.sql
│   │   │
│   │   └── test/
│   │       └── java/com/college/attendance/
│   │           ├── config/
│   │           │   └── TestDataSourceConfigTest.java
│   │           ├── service/
│   │           │   ├── AttendanceCalculatorTest.java
│   │           │   ├── StudentPortalServiceTest.java
│   │           │   └── TeacherAttendanceValidationTest.java
│   │           └── web/
│   │               ├── AdminApprovalSecurityTest.java
│   │               ├── AuthApprovalWorkflowTest.java
│   │               ├── StudentPortalSecurityTest.java
│   │               └── TeacherPortalSecurityTest.java
│   │
│   └── pom.xml
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── layout/
│   │   │   ├── student/
│   │   │   └── DashboardPanels.jsx
│   │   │
│   │   ├── layouts/
│   │   │   └── StudentLayout.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── student/
│   │   │   └── teacher/
│   │   │
│   │   ├── services/
│   │   │   └── studentService.js
│   │   │
│   │   ├── Admin.jsx
│   │   ├── api.js
│   │   ├── App.jsx
│   │   ├── Icon.jsx
│   │   ├── index.css
│   │   ├── main.jsx
│   │   ├── Student.jsx
│   │   ├── StudentPortal.jsx
│   │   ├── Teacher.jsx
│   │   └── ui.js
│   │
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
│
├── .gitignore
└── README.md
```

## ⚙️ Installation & Setup

### 📋 Prerequisites

Make sure the following tools are installed:

- Java JDK 17 or later
- Apache Maven 3.9+
- PostgreSQL
- Node.js and npm
- Git

### 1️⃣ Clone the Repository

```bash
git clone https://github.com/azamshahwaz/EduTrack-College-Attendance-Management-System.git

cd EduTrack-College-Attendance-Management-System
```

### 2️⃣ Database Configuration

Start PostgreSQL and create the database:

```sql
CREATE DATABASE attendance_db;
```

Configure your local backend database settings using environment variables:

```env
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/attendance_db
SPRING_DATASOURCE_USERNAME=your_db_username
SPRING_DATASOURCE_PASSWORD=your_db_password
```

### 3️⃣ Backend Setup

Navigate to the backend directory:

```bash
cd backend
```

Configure the following environment variables:

```env
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/attendance_db
SPRING_DATASOURCE_USERNAME=your_db_username
SPRING_DATASOURCE_PASSWORD=your_db_password

APP_JWT_SECRET=your_secure_jwt_secret
APP_CORS_ORIGIN=http://localhost:5175

APP_ADMIN_USERNAME=your_admin_username
APP_ADMIN_PASSWORD=your_secure_admin_password
```

Ensure the local Spring Boot configuration maps these environment variables to the corresponding application properties.

Run the backend:

```bash
mvn spring-boot:run
```

Backend URL:

`http://localhost:8080`

### 4️⃣ Frontend Setup

Open a new terminal:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

`http://localhost:5175`

### 5️⃣ Frontend API Configuration

EduTrack supports two API configuration approaches.

**Option A: Vite Development Proxy**

By default, frontend API requests use the same-origin `/api` path and are forwarded to:

`http://localhost:8080`

To change the backend proxy target, configure:

```env
VITE_BACKEND_URL=http://localhost:8080
```

**Option B: Direct Backend Connection**

For direct API communication, configure:

```env
VITE_API_BASE_URL=https://your-backend-domain.com/api
```

For cross-origin deployments, configure `app.cors.origin` with the exact frontend origin.

Authentication uses the Bearer JWT authorization header. Cookies are not used.

## 🔄 Application Workflow

### 👨‍💼 Administrator Workflow

1. Login to the Admin Dashboard.
2. Create departments, courses, and subjects.
3. Create classes and sections.
4. Review pending teacher and student registrations.
5. Approve or reject registration requests.
6. Manage student and teacher information.
7. Assign teachers to classes and subjects.
8. Monitor attendance records and reports.

### 👨‍🏫 Teacher Workflow

1. Login to the Teacher Dashboard.
2. View assigned classes and subjects.
3. Select a class, subject, date, and session.
4. View the assigned student list.
5. Mark students as Present or Absent.
6. Submit attendance records.
7. Reopen existing sessions when editing is required.
8. Review attendance modification history.

### 🎓 Student Workflow

1. Login to the Student Dashboard.
2. View overall attendance statistics.
3. Check subject-wise attendance percentages.
4. Monitor monthly attendance summaries.
5. View daily attendance history.
6. Filter attendance records by date.
7. Receive warnings when attendance falls below 75%.
8. Download attendance reports in CSV format.

## 📊 Attendance Calculation

Attendance percentage is calculated automatically:

```text
Attendance Percentage =
(Attended Classes / Total Classes) × 100
```

**Example:**

```text
Total Classes    = 40
Attended Classes = 30

Attendance Percentage = (30 / 40) × 100

Result = 75%
```

The default attendance threshold is configurable:

```properties
app.attendance.threshold=75
```

The calculation is implemented in `AttendanceCalculator` and used by `StudentAttendanceService`.

## 🔒 Security & Data Integrity

EduTrack implements backend-level security and validation to protect application data.

| Security Feature | Implementation |
|---|---|
| Authentication | JWT Bearer Tokens |
| Password Security | BCrypt |
| Authorization | Role-Based Access Control |
| Admin APIs | ADMIN role required |
| Teacher APIs | TEACHER role required |
| Student APIs | STUDENT role required |
| Teacher Permissions | Assigned classes and subjects only |
| Duplicate Attendance | Service validation + Database unique constraint |
| Attendance Modification | Audit logging |
| Future Attendance | Submission rejected |
| Deactivated Accounts | Login and existing token access blocked |

### API Authorization

- `401 Unauthorized` – Missing or invalid authentication token.
- `403 Forbidden` – Authenticated user does not have the required role or permission.
- `409 Conflict` – Duplicate attendance sheet submission.

### Important Business Rules

- New teacher and student registrations remain pending until administrator approval.
- Pending and rejected users cannot authenticate.
- Teachers can only mark, edit, and view attendance for their assigned class and subject combinations.
- Duplicate attendance sheets are prevented using service validation and a database unique constraint.
- Attendance modifications are recorded with the sheet, student, previous status, new status, user, and timestamp.
- Future-date attendance submissions are rejected.

## 🔌 API Endpoints

Base URL:

`http://localhost:8080/api`

All protected endpoints require the appropriate Bearer JWT token.

### 🔐 Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/login` | User login |
| POST | `/auth/signup` | Teacher/student registration |

### 👨‍💼 Admin APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/pending-users` | View pending registrations |
| PATCH | `/admin/users/{id}/approve` | Approve registration |
| PATCH | `/admin/users/{id}/reject` | Reject registration |
| GET | `/admin/stats` | Dashboard statistics |
| GET / POST / PUT | `/admin/departments` | Department management |
| GET / POST / PUT | `/admin/courses` | Course management |
| GET / POST / PUT | `/admin/subjects` | Subject management |
| GET / POST / PUT | `/admin/classes` | Class and section management |
| GET / POST / PUT | `/admin/students` | Student management |
| GET / POST / PUT | `/admin/teachers` | Teacher management |
| GET / POST | `/admin/assignments` | Teacher assignments |
| DELETE | `/admin/assignments/{id}` | Remove assignment |
| GET | `/admin/attendance-records` | Attendance records |
| GET | `/admin/attendance-records/{sheetId}` | Attendance sheet details |
| GET | `/admin/reports` | Attendance reports |

### 👨‍🏫 Teacher APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/teacher/assignments` | View assigned classes and subjects |
| GET | `/teacher/classes/{id}/students` | View assigned students |
| GET | `/teacher/attendance` | Retrieve attendance session |
| POST | `/teacher/attendance` | Submit attendance |
| PUT | `/teacher/attendance/{sheetId}` | Update attendance |
| GET | `/teacher/attendance/{sheetId}/audit` | View attendance audit history |

### 🎓 Student APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/student/summary` | Attendance summary |
| GET | `/student/history` | Attendance history |
| GET | `/student/report.csv` | Download CSV report |
| GET | `/student/profile` | View student profile |
| PUT | `/student/profile` | Update student profile |
| POST | `/student/change-password` | Change password |

Attendance summary, history, and CSV report endpoints support date filtering:

```text
?from=yyyy-MM-dd&to=yyyy-MM-dd
```

## 🧪 Testing

The backend includes automated tests covering attendance calculations, business logic, authentication, registration approvals, and role-based authorization.

Run the test suite:

```bash
cd backend
mvn test
```

### Test Coverage Areas

- Attendance percentage calculation.
- Student portal service logic.
- Teacher attendance assignment validation.
- Admin approval and security.
- Signup and login approval workflows.
- Student API authorization.
- Teacher API authorization.
- Test database configuration.

## 🗄️ Database Migration

EduTrack currently uses Hibernate schema management and a manual SQL migration rather than Flyway or Liquibase.

For an existing database, apply the approval-status migration before starting the updated backend:

```bash
psql -d attendance_db -f backend/src/main/resources/db/migration/V1__add_user_approval_status.sql
```

The migration adds the approval status column, marks existing records as approved, and preserves the existing active status.

New databases receive the approval column through the configured Hibernate schema creation/update process.

## 📝 Registration & Validation Rules

### Student Registration

- Valid Gmail email address.
- Name validation.
- Indian mobile number validation.
- Password must contain at least 6 characters.
- Password must include uppercase, lowercase, numeric, and special characters.
- Administrator approval is required before login.

### Teacher Registration

- Valid Gmail email address.
- Name validation.
- Indian mobile number validation.
- Password strength validation.
- Administrator approval is required before login.

### Automatic ID Generation

**Student Roll Number**

```text
Department Code + Year + Four-Digit Sequence

Example: CSE260001
```

**Teacher Employee ID**

```text
Department Code + Year + Six-Digit Sequence

Example: CSE26000001
```

## 🔐 Security Best Practices

- Never commit database credentials or JWT secrets.
- Keep private application configuration files out of version control.
- Use environment variables for sensitive settings.
- Use strong, unique JWT secrets.
- Change initial administrator credentials before deployment.
- Rotate any credentials accidentally exposed in previous Git commits.

## 👨‍💻 Author

**Shahwaz Azam**

- GitHub: [@azamshahwaz](https://github.com/azamshahwaz)

## ⭐ Support

If you find this project useful, consider giving it a ⭐ on GitHub.

---

<p align="center">
  <strong>Built with ❤️ to make college attendance management smarter, simpler, and more transparent.</strong>
</p>