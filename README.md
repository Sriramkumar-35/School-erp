# 🎓 EduManage - School ERP (MERN Stack)

A modern, modular School ERP built purely in **JavaScript (ES Modules, no TypeScript)** using free-tier tools (MongoDB Atlas free tier, Cloudinary free tier, Vite + React, Tailwind CSS, Node.js, Express).

---

## 📋 Table of Contents
1. [Tech Stack](#-tech-stack)
2. [Prerequisites](#-prerequisites)
3. [Installation & Setup](#-installation--setup)
4. [Environment Variables](#-environment-variables)
5. [Running the Application](#-running-the-application)
6. [Testing the Application](#-testing-the-application)
7. [Default Admin Credentials](#-default-admin-credentials)
8. [Folder Structure](#-folder-structure)
9. [Implemented Features (Phases 1 – 5)](#-implemented-features-phases-1--5)
10. [API Endpoints Reference](#-api-endpoints-reference)
11. [Roadmap (Phases 1 – 9)](#-roadmap-phases-1--9)

---

## 🛠 Tech Stack

- **Frontend:**
  - React 19 + Vite
  - Tailwind CSS v3
  - React Router v7
  - Axios (with JWT interceptors)
  - React Hook Form + Zod (client validation)
  - Recharts (free analytics charting)
  - Lucide React (iconography)
- **Backend:**
  - Node.js (v18+) & Express
  - Mongoose & MongoDB (Atlas free tier / local MongoDB)
  - JSON Web Tokens (JWT) & bcryptjs
  - Zod (schema & request validation)
  - Helmet & CORS
  - Express Rate Limit (login rate limiting)
  - Multer (memory storage) & Cloudinary SDK (free tier)
  - Nodemailer (free SMTP email alerts with in-app fallback)

---

## ⚡ Prerequisites

- **Node.js**: `v18.0.0` or later (`v24.x` recommended)
- **NPM**: `v9.x` or later
- **MongoDB**: Local MongoDB community server running on port `27017` or a MongoDB Atlas free-tier connection string

---

## 📥 Installation & Setup

Clone the repository and install dependencies for both the backend and frontend:

```bash
# 1. Install backend dependencies
cd server
npm install

# 2. Install frontend dependencies
cd ../client
npm install
cd ..
```

---

## ⚙ Environment Variables

### Backend (`server/.env`)

Copy `server/.env.example` to `server/.env`:

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/school_erp_dev

# JWT Settings
JWT_SECRET=super_secret_jwt_key_school_erp_dev_2026
JWT_EXPIRES_IN=7d

# Initial Admin Seed Credentials
ADMIN_NAME=Super Admin
ADMIN_EMAIL=admin@schoolerp.com
ADMIN_PASSWORD=Admin@123456

# Cloudinary Storage (Optional - app runs gracefully without these)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# SMTP Email Notifications (Optional - absence alerts fall back to in-app notifications)
SMTP_HOST=
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=
SMTP_PASS=
MAIL_FROM=School ERP <noreply@schoolerp.com>
```

> **Note on Cloudinary:** If `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are omitted, the application runs without crashing and generates fallback placeholder URLs for profile photos and documents.
>
> **Note on SMTP:** If `SMTP_HOST`, `SMTP_USER`, or `SMTP_PASS` are omitted, absence notifications are saved cleanly as `in-app` (`skipped`) records and attendance saving is never blocked.

#### Setting Up Free Email Sending (Phase 4 Absence Alerts)
You can enable guardian absence emails at zero cost using any of these free SMTP options in `server/.env`:

1. **Gmail SMTP (Free personal/school Gmail with 2FA)**:
   - Enable 2-Step Verification on your Google Account, then generate an **App Password** under Security → App passwords.
   - Configure `server/.env`:
     ```env
     SMTP_HOST=smtp.gmail.com
     SMTP_PORT=587
     SMTP_SECURE=false
     SMTP_USER=your.school.email@gmail.com
     SMTP_PASS=your_16_char_app_password
     MAIL_FROM=School ERP <your.school.email@gmail.com>
     ```
2. **Brevo Free Tier (300 emails/day free)**:
   - Create a free Brevo account → **SMTP & API → SMTP** to get your SMTP key.
   - Set `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORT=587`, `SMTP_USER=<your-brevo-login>`, `SMTP_PASS=<your-smtp-key>`.
3. **Ethereal Email (Free disposable sandbox for local testing)**:
   - Create instant free test credentials at `https://ethereal.email/create` (`smtp.ethereal.email:587`) to preview sent emails online without delivering to real addresses.

### Frontend (`client/.env`)

Copy `client/.env.example` to `client/.env`:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

---

## 🚀 Running the Application

### 1. Seed Initial Data (Development)
```bash
# Seed initial Admin user (from root or server/)
npm run seed

# Seed sample Teachers for development (refuses to run in production)
npm run seed:teachers

# Seed default Grading Scale & Exam Types for development (refuses to run in production)
npm run seed:examinations --prefix server
```

### 2. Start the Backend API (Port 5000)
```bash
# From root:
npm run server

# Or inside server:
cd server
npm run dev
```
Health Check: `http://localhost:5000/api/health`

### 3. Start the Frontend Dev Server (Port 5173)
```bash
# From root:
npm run client

# Or inside client:
cd client
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## 🧪 Testing the Application

Automated integration test suites run against the live MongoDB instance without mocking:

```bash
# Phase 1: Student Management endpoint suite (19 checks)
npm run test:api

# Phase 2: Teacher Management endpoint suite (15 checks)
npm run test:teachers

# Phase 3: Academic Management endpoint suite (10 checks)
npm run test:academics

# Phase 4: Attendance Management endpoint suite (8 checks, incl. SMTP failure isolation)
npm run test:attendance

# Phase 5: Examination & Results endpoint suite (10 checks, incl. hand-verified math & ties)
npm run test:examinations --prefix server

# Full Student E2E lifecycle suite (10 steps)
cd server && node tests/testEndToEndAll.js

# Frontend lint & production build
npm run lint --prefix client
npm run build:client
```

---

## 🔑 Default Admin Credentials

- **Email:** `admin@schoolerp.com`
- **Password:** `Admin@123456`
- **Role:** `admin`

*(A 1-click **Auto Fill** button is also available on the `/login` screen.)*

---

## 📂 Folder Structure

```
school-erp/
├── package.json                        # Root package with monorepo scripts
├── README.md                           # Documentation & Roadmap
│
├── server/                             # Backend Node/Express API
│   ├── package.json
│   ├── .env.example
│   ├── .env
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js                   # MongoDB connection
│   │   │   └── cloudinary.js           # Cloudinary uploader with graceful fallback
│   │   ├── middleware/
│   │   │   ├── auth.js                 # authenticate & authorize(...roles)
│   │   │   ├── errorHandler.js         # Centralized API & Mongoose error handler
│   │   │   ├── rateLimiter.js          # Login rate limiter
│   │   │   ├── upload.js               # Multer memory storage & MIME filters
│   │   │   └── validate.js             # Zod validation + multipart JSON parser
│   │   ├── utils/
│   │   │   ├── apiError.js             # Custom Error class with HTTP status codes
│   │   │   ├── apiResponse.js          # Uniform JSON response wrapper
│   │   │   ├── asyncHandler.js         # Async route wrapper
│   │   │   ├── counter.js              # Shared atomic sequence ID generator
│   │   │   ├── dateIST.js              # Asia/Kolkata date-only normalization helpers
│   │   │   ├── mailer.js               # Nodemailer transporter with optional SMTP fallback
│   │   │   ├── mediaHelper.js          # Shared avatar & document upload/cleanup helpers
│   │   │   └── pagination.js           # Shared pagination & sort helpers
│   │   ├── modules/
│   │   │   ├── auth/                   # Auth Module
│   │   │   │   ├── controllers/auth.controller.js
│   │   │   │   ├── models/User.js
│   │   │   │   ├── routes/auth.routes.js
│   │   │   │   ├── services/auth.service.js
│   │   │   │   └── validators/auth.validator.js
│   │   │   ├── student/                # Phase 1: Student Management Module (using Academic refs)
│   │   │   │   ├── controllers/student.controller.js
│   │   │   │   ├── models/Counter.js
│   │   │   │   ├── models/Student.js
│   │   │   │   ├── routes/student.routes.js
│   │   │   │   ├── services/student.service.js
│   │   │   │   └── validators/student.validator.js
│   │   │   ├── teachers/               # Phase 2: Teacher Management Module (using Academic refs)
│   │   │   │   ├── controllers/teacher.controller.js
│   │   │   │   ├── models/Teacher.js
│   │   │   │   ├── routes/teacher.routes.js
│   │   │   │   ├── services/teacher.service.js
│   │   │   │   └── validators/teacher.validator.js
│   │   │   ├── academics/              # Phase 3: Academic Management Module
│   │   │   │   ├── controllers/        # academicYear, class, section, subject, allocation, timetable
│   │   │   │   ├── models/             # AcademicYear, Class, Section, Subject, ClassSubject, Timetable
│   │   │   │   ├── routes/             # Modular academic sub-routers & /stats
│   │   │   │   ├── services/           # Business rules, conflict checks & deletion guards
│   │   │   │   └── validators/         # Zod request schemas
│   │   │   ├── attendance/             # Phase 4: Attendance Management Module
│   │   │   │   ├── constants/          # Configurable percentage weights, IST timezone & threshold
│   │   │   │   ├── controllers/        # studentAttendance, teacherAttendance, holiday, notification, reports
│   │   │   │   ├── models/             # StudentAttendance, TeacherAttendance, Holiday, Notification
│   │   │   │   ├── routes/             # Modular attendance sub-routers & /stats
│   │   │   │   ├── services/           # Rosters, bulk upserts, audit trail, reports & alerts
│   │   │   │   └── validators/         # Zod validation schemas
│   │   │   └── examinations/           # Phase 5: Examination & Results Module
│   │   │       ├── constants/          # Configurable calc, pass/fail, grace marks & competition ranking rules
│   │   │       ├── controllers/        # gradingScale, examType, exam, mark, result & report controllers
│   │   │       ├── models/             # GradingScale, ExamType, Exam, ExamSubject, Mark, Result
│   │   │       ├── routes/             # Modular examination sub-routers (/grading-scales, /exams, /marks, /results, /reports)
│   │   │       ├── services/           # Band validation, schedules, bulk marks & result calculation engine
│   │   │       └── validators/         # Zod request schemas
│   │   ├── app.js                      # Express app setup & modular route registration
│   │   ├── seed.js                     # Initial Admin seeder
│   │   ├── seedTeachers.js             # Development-only sample Teachers seeder
│   │   ├── seedExaminations.js         # Development-only default Grading Scale & Exam Types seeder
│   │   └── server.js                   # Server entry point & graceful shutdown
│   └── tests/
│       ├── testEndpoints.js            # Phase 1 Student API integration tests
│       ├── testUpload.js               # Multipart upload test
│       ├── testEndToEndAll.js          # Full Student E2E lifecycle test
│       ├── testTeachers.js             # Phase 2 Teacher API integration tests
│       ├── testAcademics.js            # Phase 3 Academic Management API integration tests
│       ├── testAttendance.js           # Phase 4 Attendance Management API integration tests
│       └── testExaminations.js         # Phase 5 Examination & Results API integration tests
│
└── client/                             # Frontend React + Vite SPA
    ├── package.json
    ├── vite.config.js
    ├── tailwind.config.js
    ├── postcss.config.js
    ├── .env.example
    ├── .env
    └── src/
        ├── components/
        │   ├── attendance/             # Shared AttendanceProfileTab & marking UI components
        │   ├── common/                 # Reusable UI primitives
        │   │   ├── Badge.jsx
        │   │   ├── Button.jsx
        │   │   ├── Card.jsx
        │   │   ├── Input.jsx
        │   │   ├── Modal.jsx
        │   │   ├── Select.jsx
        │   │   └── Table.jsx
        │   ├── examinations/           # LifecycleModals, ReportCardSheet (A4 print), StudentExamsTab
        │   └── layout/                 # Layout components
        │       ├── Header.jsx
        │       └── Sidebar.jsx
        ├── context/
        │   ├── AuthContext.jsx         # Auth state & session verification
        │   └── ToastContext.jsx        # Global toast notifications
        ├── hooks/
        │   ├── useAuth.js
        │   ├── useDebounce.js
        │   └── useToast.js
        ├── layouts/
        │   ├── AuthLayout.jsx          # Centered login layout
        │   └── DashboardLayout.jsx     # Responsive sidebar + topbar layout
        ├── pages/
        │   ├── academics/
        │   │   ├── AcademicYearsPage.jsx
        │   │   ├── AcademicsDashboardPage.jsx
        │   │   ├── AllocationsPage.jsx
        │   │   ├── ClassesSectionsPage.jsx
        │   │   ├── SubjectsPage.jsx
        │   │   └── TimetablePage.jsx
        │   ├── attendance/
        │   │   ├── AttendanceDashboardPage.jsx
        │   │   ├── DailyAttendanceReportPage.jsx
        │   │   ├── HolidaysPage.jsx
        │   │   ├── LowAttendancePage.jsx
        │   │   ├── MonthlyAttendanceReportPage.jsx
        │   │   ├── NotificationsPage.jsx
        │   │   ├── StudentAttendancePage.jsx
        │   │   └── TeacherAttendancePage.jsx
        │   ├── auth/LoginPage.jsx
        │   ├── dashboard/DashboardPage.jsx
        │   ├── examinations/
        │   │   ├── BulkReportCardsPage.jsx
        │   │   ├── ExamDashboardPage.jsx
        │   │   ├── ExamReportsPage.jsx
        │   │   ├── ExamResultsPage.jsx
        │   │   ├── ExamSchedulePage.jsx
        │   │   ├── ExamTypesPage.jsx
        │   │   ├── ExamsPage.jsx
        │   │   ├── GradingScalesPage.jsx
        │   │   ├── MarksEntryPage.jsx
        │   │   └── ReportCardPage.jsx
        │   ├── notFound/NotFoundPage.jsx
        │   ├── students/
        │   │   ├── StudentDetailPage.jsx
        │   │   ├── StudentFormPage.jsx
        │   │   └── StudentListPage.jsx
        │   └── teachers/
        │       ├── TeacherDashboardPage.jsx
        │       ├── TeacherDetailPage.jsx
        │       ├── TeacherFormPage.jsx
        │       └── TeacherListPage.jsx
        ├── routes/
        │   ├── AppRoutes.jsx
        │   └── ProtectedRoute.jsx      # Role-based route guard
        ├── schemas/
        │   ├── academicsSchema.js
        │   ├── authSchema.js
        │   ├── studentSchema.js
        │   └── teacherSchema.js
        ├── services/
        │   ├── academicsService.js
        │   ├── api.js                  # Axios instance & JWT/401 interceptors
        │   ├── attendanceService.js
        │   ├── authService.js
        │   ├── examinationService.js
        │   ├── studentService.js
        │   └── teacherService.js
        ├── utils/
        │   ├── attendanceHelpers.js
        │   ├── csvExport.js
        │   └── examinationHelpers.js
        ├── App.jsx
        ├── main.jsx
        └── index.css
```

---

## 🌟 Implemented Features (Phases 1 – 5)

### Phase 1: Student Management
- JWT authentication (`admin` role now, extensible to `teacher`/`student`/`parent`/`accountant`) with reusable `authorize(...roles)` middleware and login rate limiting.
- Auto-generated sequential `studentId` (`STU-YYYY-XXXX`), unique `admissionNumber`, normalized academic references (`academicYearRef`, `classRef`, `sectionRef`), personal/guardian/contact/emergency info, Cloudinary photo & document uploads.
- Student Dashboard (with active Academic Year badge and live class/section distribution), searchable/filterable/sortable Student Directory (with attendance percentage badges), Admission/Edit Form with dynamic Academic Year/Class/Section dropdowns, 7-tab Student Profile (including monthly Attendance calendar & history), status updates, archive/restore, and guarded permanent delete.

### Phase 2: Teacher Management
- Modular `server/src/modules/teachers/` backend protected by `authenticate` and `authorize('admin')`.
- Auto-generated sequential `teacherId` (`TCH-YYYY-XXXX`), unique `employeeId` and `email` conflict checks (`409 Conflict`).
- Normalized academic references (`subjectRefs`, `classTeacherSectionRef`, `assignedSectionRefs`) synchronized with Section homeroom assignment, plus live subject allocations & weekly timetable slots in the Teacher Profile `Assignments` tab.
- Teacher Dashboard (metrics + department distribution + employment type breakdown + recently joined), Teacher Directory (debounced search, filters for department/designation/employment type/status/subject, sortable columns, pagination, sticky actions), Add/Edit Teacher Form, and 7-tab Teacher Profile (`Personal`, `Professional`, `Contact`, `Emergency`, `Assignments`, `Documents`, `Attendance`) with document upload & delete UI and archive-guarded deletion.

### Phase 3: Academic Management
- Modular `server/src/modules/academics/` backend protected by `authenticate` and `authorize('admin')` covering:
  - **Academic Years**: `isCurrent` single-active invariant (`PATCH /set-current` atomically unsets other years), date range validation, status management (`upcoming`, `active`, `completed`, `archived`).
  - **Classes & Sections**: Unique class names & levels; sections unique per `(class, academicYear, name)`, capacity tracking, live enrolled student count, and bidirectional class-teacher assignment with `Teacher.classTeacherSectionRef`.
  - **Subjects**: Unique uppercase subject codes (`code`), categorized as `core`, `elective`, or `co-curricular`.
  - **Teacher Allocations (`ClassSubject`)**: Assign subjects and teachers per class, section, and academic year with duplicate allocation (`409 Conflict`) and class/section mismatch guards.
  - **Timetable (`Timetable`)**: Weekly section schedule grid (`Monday`–`Saturday` × periods) and Teacher Timetable view with real-time conflict rejection (`409 Conflict`) for section period clashes, teacher double-booking, and overlapping period time ranges.
  - **Deletion Guards**: Prevents deleting Academic Years, Classes, Sections, or Subjects referenced by students, teachers, allocations, or timetable slots.
- **Model References**: `Student` (`classRef`, `sectionRef`, `academicYearRef`) and `Teacher` (`subjectRefs`, `classTeacherSectionRef`, `assignedSectionRefs`) directly reference Academic Management collections without needing legacy free-text fields.

### Phase 4: Attendance Management
- Modular `server/src/modules/attendance/` backend protected by `authenticate` and `authorize('admin')`:
  - **Timezone & Uniqueness**: All dates normalized consistently to `Asia/Kolkata` calendar dates (`dateIST.js`) with unique DB indexes on `{ student, date }` (`StudentAttendance`) and `{ teacher, date }` (`TeacherAttendance`).
  - **Working-Day & Future-Date Guards**: Rejects future dates, Sunday weekends (configurable), and `Holiday` non-working dates (`400 Bad Request`); supports weekend working-day overrides and past-date admin edits with full `auditTrail` (`previousStatus`, `newStatus`, `updatedBy`, `reason`).
  - **Student & Teacher Marking UI**: Responsive roll-call screens with student/teacher photos, quick status toggles (`Present`, `Absent`, `Late`, `Half-day`, `Excused`/`On Leave`), `"Mark All Present"` shortcut, check-in/out times for teachers, edit-mode persistence warning banners, and confirmation modal.
  - **Configurable Percentage Engine**: Centralized weights in `attendance.constants.js` (`present: 1`, `late: 1`, `half-day: 0.5`, `absent: 0`, `excused: excluded`).
  - **Dashboard & Reports**: Stat cards + 7-day Recharts bar chart (`AttendanceDashboardPage`), print-friendly Daily Attendance Report, Monthly Section `student × day` matrix with CSV export, configurable `< 75%` Low Attendance Alerts list, Holidays calendar manager, and Student/Teacher profile `Attendance` tabs with monthly calendar views.
  - **Non-Blocking Absence Notifications**: Automatically records guardian alerts when students are marked absent (deduplicating per student + date), sends emails via Nodemailer when SMTP is configured, falls back cleanly to `in-app` (`skipped`) or logs SMTP errors (`failed`) without interrupting attendance saves, and supports manual retry from the Notifications page.

### Phase 5: Examination & Results
- Modular `server/src/modules/examinations/` backend protected by `authenticate` and `authorize('admin')`:
  - **Grading Scales & Exam Types**: Dynamic percentage-to-grade bands (`GradingScale` with single `isDefault: true` partial index) validated with live overlap detection and coverage gap warnings; reusable `ExamType` definitions with optional weightage; archive & deletion guards.
  - **Exams & Subject Schedules**: Class and academic year scoped `Exam` workflows (`draft`, `scheduled`, `ongoing`, `completed`, `published`, `archived`) and `ExamSubject` schedules (`sections` or whole class, IST dates bounded to exam dates, `startTime`/`endTime`, `maxMarks`, `passMarks <= maxMarks`, room, Phase 3 allocated teacher display).
  - **Marks Entry & Audit Controls**: Tablet-friendly spreadsheet grid with `Enter`/`Tab` student-to-student keyboard navigation, live `0..maxMarks` validation, `Absent`/`Exempt` toggles, unsaved-changes guard, bulk upserts (`{ exam, subject, student }` unique index), `isMarksLocked` read-only freeze, and mandatory-reason unlock/unpublish audit trails.
  - **Calculation Rules (`examination.constants.js`)**:
    - **Absent (`isAbsent`)**: Counts `0` marks obtained while keeping `maxMarks` in the denominator; fails that subject.
    - **Exempt (`isExempt`)**: Excluded from both `totalObtained` and `totalMaxMarks` (does not fail the student; all-exempt results receive `exempt` and `rank: null`).
    - **Pass / Fail & Grace Marks**: `PASS_POLICY: 'ALL_SUBJECTS_AND_AGGREGATE'` requires passing every non-exempt subject (`finalMarks >= passMarks`) and meeting `MIN_OVERALL_PASS_PERCENT` (`33%`), with optional configurable grace marks (`GRACE_MARKS`).
    - **Ranking & Ties (`STANDARD_COMPETITION`)**: Computes both class-wide `rank` and section-wise `sectionRank` for passed students (`1, 1, 3` competition ranking on tied percentages/totals; `null` for failed/absent/exempt).
  - **Result Publishing, A4 Report Cards & Analytics**: Pre-publish calculation preview modal, atomic `Result` snapshot persistence (including Phase 4 `attendanceSnapshot`), `@media print` A4 single & bulk section report cards (`Save as PDF`), paginated Exam Results table, Recharts analytics reports (Toppers, Subject Analysis, Grade Distribution, Failed Students) with CSV exports, and Student Profile **Exams** progress tab.

---

## 📡 API Endpoints Reference

All protected routes require `Authorization: Bearer <token>` and `admin` role (except `/auth/login` and `/auth/me`).

### Auth (`/api/v1/auth`)
- `POST /api/v1/auth/login` – Authenticate user and return JWT
- `GET /api/v1/auth/me` – Get authenticated user profile

### Students (`/api/v1/students`)
- `GET /api/v1/students/stats` – Student dashboard metrics & class/section distribution
- `GET /api/v1/students` – List students (search, filters by classRef/sectionRef/grade/section/status, sort, pagination, includes `attendanceSummary`)
- `POST /api/v1/students` – Create student (requires `sectionRef` / academic refs; multipart avatar & documents)
- `GET /api/v1/students/:id` – Get student by ID (with populated academic refs)
- `PUT /api/v1/students/:id` – Update student details / academic refs / photo / documents
- `PATCH /api/v1/students/:id/status` – Update status (`active`, `inactive`, `transferred`)
- `PATCH /api/v1/students/:id/archive` – Archive or restore student
- `DELETE /api/v1/students/:id` – Permanent delete (guarded: requires `isArchived: true`)

### Teachers (`/api/v1/teachers`)
- `GET /api/v1/teachers/stats` – Teacher dashboard metrics, department distribution, employment breakdown, recently joined
- `GET /api/v1/teachers` – List teachers (search by name/teacherId/employeeId/subject, filter by department/designation/status/employmentType/subject/subjectRef, sort, pagination)
- `POST /api/v1/teachers` – Create teacher (multipart avatar & documents, academic refs)
- `GET /api/v1/teachers/:id` – Get teacher by ID (with populated academic refs)
- `PUT /api/v1/teachers/:id` – Update teacher details / academic refs / photo / documents
- `PATCH /api/v1/teachers/:id/status` – Update status (`active`, `on-leave`, `inactive`, `resigned`)
- `PATCH /api/v1/teachers/:id/archive` – Archive or restore teacher
- `POST /api/v1/teachers/:id/avatar` – Upload or replace teacher photo via Cloudinary
- `DELETE /api/v1/teachers/:id/avatar` – Delete teacher photo from Cloudinary
- `POST /api/v1/teachers/:id/documents` – Upload document(s) to teacher profile via Cloudinary
- `DELETE /api/v1/teachers/:id/documents/:docId` – Delete specific document from teacher profile & Cloudinary
- `DELETE /api/v1/teachers/:id` – Permanent delete (guarded: requires `isArchived: true`)

### Academics (`/api/v1/academics`)
- `GET /api/v1/academics/stats` – Current academic year, totals (years, classes, sections, subjects, allocations, timetable slots), and per-section student enrollment counts
- **Academic Years (`/api/v1/academics/academic-years`)**: `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `PATCH /:id/set-current`, `PATCH /:id/status`, `DELETE /:id`
- **Classes (`/api/v1/academics/classes`)**: `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id`
- **Sections (`/api/v1/academics/sections`)**: `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `PATCH /:id/assign-class-teacher`, `PATCH /:id/status`, `DELETE /:id`
- **Subjects (`/api/v1/academics/subjects`)**: `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id`
- **Teacher Allocations (`/api/v1/academics/allocations`)**: `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`
- **Timetable (`/api/v1/academics/timetable`)**: `GET /`, `POST /`, `GET /:id`, `PUT /:id`, `DELETE /:id`

### Attendance (`/api/v1/attendance`)
- `GET /api/v1/attendance/stats` – Today's IST student attendance rate, absent/late counts, teachers present, unmarked sections today, and 7-day trend
- **Student Attendance (`/api/v1/attendance/students`)**:
  - `GET /roster` – Active enrolled roster for a section + date merged with existing marks
  - `POST /bulk` – Bulk mark/update section attendance (supports `markAllPresent` shortcut)
  - `POST /` – Single student attendance create (`409` duplicate prevention)
  - `PUT /:id` – Update single student attendance record with `auditTrail`
  - `GET /` – Paginated student attendance logs with filters
  - `GET /:studentId/summary` – Percentage summary, status counts & history for a student
- **Teacher Attendance (`/api/v1/attendance/teachers`)**:
  - `GET /roster`, `POST /bulk`, `POST /` (`409` duplicate prevention), `PUT /:id` (with `auditTrail`), `GET /`, `GET /:teacherId/summary`
- **Holidays (`/api/v1/attendance/holidays`)**: `GET /`, `POST /`, `DELETE /:id`
- **Reports (`/api/v1/attendance/reports`)**: `GET /daily`, `GET /monthly` (student × day grid), `GET /student-percentages`, `GET /low-attendance`, `GET /teachers`
- **Notifications (`/api/v1/attendance/notifications`)**: `GET /`, `PATCH /:id/read`, `POST /:id/retry`

### Examinations (`/api/v1/examinations`)
- **Grading Scales (`/api/v1/examinations/grading-scales`)**: `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `PATCH /:id/default`, `PATCH /:id/archive`, `DELETE /:id`
- **Exam Types (`/api/v1/examinations/exam-types`)**: `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `PATCH /:id/archive`, `DELETE /:id`
- **Exams & Schedules (`/api/v1/examinations/exams`)**:
  - `GET /stats` – Upcoming/ongoing counts, exams with marks pending, published counts, latest pass percentage
  - `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `PATCH /:id/lock`, `PATCH /:id/unlock`, `PATCH /:id/archive`, `DELETE /:id`
  - `GET /:id/subjects`, `POST /:id/subjects`, `PATCH /:id/subjects/:examSubjectId`, `DELETE /:id/subjects/:examSubjectId`
- **Marks Entry (`/api/v1/examinations/marks`)**: `GET /roster`, `POST /bulk`, `PATCH /:id`
- **Results & Report Cards (`/api/v1/examinations/results`)**:
  - `POST /exams/:examId/preview` (and `GET`), `POST /exams/:examId/publish`, `POST /exams/:examId/unpublish`
  - `GET /exams/:examId` – Paginated result sheet
  - `GET /exams/:examId/students/:studentId` – Single student report card payload
  - `GET /exams/:examId/report-cards` – Section/class bulk printable report cards payload
  - `GET /students/:studentId` – Longitudinal results across exams
- **Analytics Reports (`/api/v1/examinations/reports`)**: `GET /summary`, `GET /toppers`, `GET /subject-analysis`, `GET /grade-distribution`, `GET /failed-students`

---

## 🗺 Roadmap (Phases 1 – 9)

```mermaid
flowchart TD
  Phase1["Phase 1: Student Management (Completed)"] --> Phase2["Phase 2: Teacher Management (Completed)"]
  Phase2 --> Phase3["Phase 3: Academic & Curriculum (Completed)"]
  Phase3 --> Phase4["Phase 4: Attendance Management (Completed)"]
  Phase4 --> Phase5["Phase 5: Examinations & Grading (Completed)"]
  Phase5 --> Phase6["Phase 6: Fee Management & Invoices"]
  Phase6 --> Phase7["Phase 7: Parent & Student Portals"]
  Phase7 --> Phase8["Phase 8: Library & Transportation"]
  Phase8 --> Phase9["Phase 9: Communication & Multi-Branch"]
```

- **Phase 1: Student Management — ✅ Completed**
  - Student directory (with attendance % badge), enrollment form, profile tabs, Cloudinary photo/documents, dashboard stats, archive & delete safety guard, academic reference integration.
- **Phase 2: Teacher Management — ✅ Completed**
  - Teacher directory, onboarding/edit form, profile tabs (`Personal`, `Professional`, `Contact`, `Emergency`, `Assignments`, `Documents`, `Attendance`), department distribution stats, Cloudinary photo/document upload & delete, archive & delete safety guard, live allocations & timetable integration, development seed script.
- **Phase 3: Academic & Curriculum Management — ✅ Completed**
  - `AcademicYear`, `Class`, `Section`, `Subject`, `ClassSubject` (allocations), and `Timetable` modules; weekly timetable grid with conflict rejection; deletion guards; normalized references directly on `Student` and `Teacher`.
- **Phase 4: Student & Teacher Attendance Management — ✅ Completed**
  - Daily bulk roll-call (students & teachers) with `Asia/Kolkata` date normalization, future/holiday guards, edit audit trails, Recharts 7-day trend dashboard, print-friendly daily report, CSV-exportable monthly section grid, configurable low-attendance alerts, holiday calendar rules, profile calendar views, and non-blocking Nodemailer absence notifications.
- **Phase 5: Examination & Results — ✅ Completed**
  - Dynamic `GradingScale` (overlap/gap live checks), `ExamType`, `Exam` schedules, tablet-friendly bulk `Mark` sheet (`Enter`/`Tab` navigation, absent/exempt, lock/unlock & publish/unpublish audit trails), tie-aware competition ranking (`Result`), print-ready A4 single/bulk report cards, Recharts analytics with CSV exports, and Student Profile **Exams** tab.
- **Phase 6: Fee Management & Invoicing — Planned**
  - Fee heads & structures, invoice generation, partial payments & concessions, printable PDF receipts, overdue tracking.
- **Phase 7: Parent & Student Portals — Planned**
  - Activate `teacher`, `student`, and `parent` roles on `User` (linking `Teacher.userId`), dedicated dashboards, leave requests, parent-teacher messaging.
- **Phase 8: Library & Transportation Management — Planned**
  - Book catalog & issue/return fines; vehicle fleet, bus routes, and student transport allocation.
- **Phase 9: School Communication & System Administration — Planned**
  - Notice board, automated email/SMS notifications, system audit logs, multi-branch support, backup/restore utilities.

---

## 📜 License
Licensed under the [MIT License](LICENSE).
