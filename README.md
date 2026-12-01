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
9. [Implemented Features (Phases 1 & 2)](#-implemented-features-phases-1--2)
10. [API Endpoints Reference](#-api-endpoints-reference)
11. [Roadmap (Phases 2 – 9)](#-roadmap-phases-2--9)

---

## 🛠 Tech Stack

- **Frontend:**
  - React 19 + Vite
  - Tailwind CSS v3
  - React Router v7
  - Axios (with JWT interceptors)
  - React Hook Form + Zod (client validation)
  - Lucide React (iconography)
- **Backend:**
  - Node.js (v18+) & Express
  - Mongoose & MongoDB (Atlas free tier / local MongoDB)
  - JSON Web Tokens (JWT) & bcryptjs
  - Zod (schema & request validation)
  - Helmet & CORS
  - Express Rate Limit (login rate limiting)
  - Multer (memory storage) & Cloudinary SDK (free tier)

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

No new environment variables were introduced in Phase 2; both modules share the same configuration.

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
```

> **Note on Cloudinary:** If `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` are omitted, the application runs without crashing and generates fallback placeholder URLs for profile photos and documents.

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
│   │   │   ├── mediaHelper.js          # Shared avatar & document upload/cleanup helpers
│   │   │   └── pagination.js           # Shared pagination & sort helpers
│   │   ├── modules/
│   │   │   ├── auth/                   # Auth Module
│   │   │   │   ├── controllers/auth.controller.js
│   │   │   │   ├── models/User.js
│   │   │   │   ├── routes/auth.routes.js
│   │   │   │   ├── services/auth.service.js
│   │   │   │   └── validators/auth.validator.js
│   │   │   ├── student/                # Phase 1: Student Management Module
│   │   │   │   ├── controllers/student.controller.js
│   │   │   │   ├── models/Counter.js
│   │   │   │   ├── models/Student.js
│   │   │   │   ├── routes/student.routes.js
│   │   │   │   ├── services/student.service.js
│   │   │   │   └── validators/student.validator.js
│   │   │   └── teachers/               # Phase 2: Teacher Management Module
│   │   │       ├── controllers/teacher.controller.js
│   │   │       ├── models/Teacher.js
│   │   │       ├── routes/teacher.routes.js
│   │   │       ├── services/teacher.service.js
│   │   │       └── validators/teacher.validator.js
│   │   ├── app.js                      # Express app setup & modular route registration
│   │   ├── seed.js                     # Initial Admin seeder
│   │   ├── seedTeachers.js             # Development-only sample Teachers seeder
│   │   └── server.js                   # Server entry point & graceful shutdown
│   └── tests/
│       ├── testEndpoints.js            # Phase 1 Student API integration tests
│       ├── testUpload.js               # Multipart upload test
│       ├── testEndToEndAll.js          # Full Student E2E lifecycle test
│       └── testTeachers.js             # Phase 2 Teacher API integration tests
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
        │   ├── common/                 # Reusable UI primitives
        │   │   ├── Badge.jsx
        │   │   ├── Button.jsx
        │   │   ├── Card.jsx
        │   │   ├── Input.jsx
        │   │   ├── Modal.jsx
        │   │   ├── Select.jsx
        │   │   └── Table.jsx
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
        │   ├── auth/LoginPage.jsx
        │   ├── dashboard/DashboardPage.jsx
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
        │   ├── authSchema.js
        │   ├── studentSchema.js
        │   └── teacherSchema.js
        ├── services/
        │   ├── api.js                  # Axios instance & JWT/401 interceptors
        │   ├── authService.js
        │   ├── studentService.js
        │   └── teacherService.js
        ├── App.jsx
        ├── main.jsx
        └── index.css
```

---

## 🌟 Implemented Features (Phases 1 & 2)

### Phase 1: Student Management
- JWT authentication (`admin` role now, extensible to `teacher`/`student`/`parent`/`accountant`) with reusable `authorize(...roles)` middleware and login rate limiting.
- Auto-generated sequential `studentId` (`STU-YYYY-XXXX`), unique `admissionNumber`, personal/academic/guardian/contact/emergency info, Cloudinary photo & document uploads.
- Student Dashboard, searchable/filterable/sortable Student Directory with pagination, 6-section Admission/Edit Form, 6-tab Student Profile with document upload, status updates, archive/restore, and guarded permanent delete.

### Phase 2: Teacher Management
- Modular `server/src/modules/teachers/` backend protected by `authenticate` and `authorize('admin')`.
- Auto-generated sequential `teacherId` (`TCH-YYYY-XXXX`), unique `employeeId` and `email` conflict checks (`409 Conflict`).
- Complete personal, professional (`designation`, `department`, `qualification`, `specialization`, `experienceYears`, `joiningDate`, `employmentType`), `subjects` array, `classTeacherOf` / `assignedClasses` placeholders for Phase 3, contact/address, emergency contact, optional `userId`, `status` (`active`, `on-leave`, `inactive`, `resigned`), `isArchived`, and `documents`.
- Teacher Dashboard (metrics + department distribution + employment type breakdown + recently joined), Teacher Directory (debounced search, filters for department/designation/employment type/status, sortable columns, pagination, sticky actions), 6-section Add/Edit Teacher Form, and 6-tab Teacher Profile (`Personal`, `Professional`, `Contact`, `Emergency`, `Assignments`, `Documents`) with document upload & delete UI and archive-guarded deletion.

---

## 📡 API Endpoints Reference

All protected routes require `Authorization: Bearer <token>` and `admin` role (except `/auth/login` and `/auth/me`).

### Auth (`/api/v1/auth`)
- `POST /api/v1/auth/login` – Authenticate user and return JWT
- `GET /api/v1/auth/me` – Get authenticated user profile

### Students (`/api/v1/students`)
- `GET /api/v1/students/stats` – Student dashboard metrics & class/section distribution
- `GET /api/v1/students` – List students (search, filters, sort, pagination)
- `POST /api/v1/students` – Create student (multipart avatar & documents)
- `GET /api/v1/students/:id` – Get student by ID
- `PUT /api/v1/students/:id` – Update student details / photo / documents
- `PATCH /api/v1/students/:id/status` – Update status (`active`, `inactive`, `transferred`)
- `PATCH /api/v1/students/:id/archive` – Archive or restore student
- `DELETE /api/v1/students/:id` – Permanent delete (guarded: requires `isArchived: true`)

### Teachers (`/api/v1/teachers`)
- `GET /api/v1/teachers/stats` – Teacher dashboard metrics, department distribution, employment breakdown, recently joined
- `GET /api/v1/teachers` – List teachers (search by name/teacherId/employeeId, filter by department/designation/status/employmentType, sort, pagination)
- `POST /api/v1/teachers` – Create teacher (multipart avatar & documents)
- `GET /api/v1/teachers/:id` – Get teacher by ID
- `PUT /api/v1/teachers/:id` – Update teacher details / photo / documents
- `PATCH /api/v1/teachers/:id/status` – Update status (`active`, `on-leave`, `inactive`, `resigned`)
- `PATCH /api/v1/teachers/:id/archive` – Archive or restore teacher
- `POST /api/v1/teachers/:id/avatar` – Upload or replace teacher photo via Cloudinary
- `DELETE /api/v1/teachers/:id/avatar` – Delete teacher photo from Cloudinary
- `POST /api/v1/teachers/:id/documents` – Upload document(s) to teacher profile via Cloudinary
- `DELETE /api/v1/teachers/:id/documents/:docId` – Delete specific document from teacher profile & Cloudinary
- `DELETE /api/v1/teachers/:id` – Permanent delete (guarded: requires `isArchived: true`)

---

## 🗺 Roadmap (Phases 2 – 9)

```mermaid
flowchart TD
  Phase1["Phase 1: Student Management (Completed)"] --> Phase2["Phase 2: Teacher Management (Completed)"]
  Phase2 --> Phase3["Phase 3: Academic & Classes"]
  Phase3 --> Phase4["Phase 4: Student Attendance"]
  Phase4 --> Phase5["Phase 5: Examinations & Grading"]
  Phase5 --> Phase6["Phase 6: Fee Management & Invoices"]
  Phase6 --> Phase7["Phase 7: Parent & Student Portals"]
  Phase7 --> Phase8["Phase 8: Library & Transportation"]
  Phase8 --> Phase9["Phase 9: Communication & Multi-Branch"]
```

- **Phase 1: Student Management — ✅ Completed**
  - Student directory, enrollment form, profile tabs, Cloudinary photo/documents, dashboard stats, archive & delete safety guard.
- **Phase 2: Teacher Management — ✅ Completed**
  - Teacher directory, onboarding/edit form, profile tabs (`Personal`, `Professional`, `Contact`, `Emergency`, `Assignments`, `Documents`), department distribution stats, Cloudinary photo/document upload & delete, archive & delete safety guard, development seed script.
- **Phase 3: Academic & Curriculum Management — Planned**
  - `Class`, `Section`, `Subject`, `Timetable`, and `Syllabus` models; link Teacher `classTeacherOf` and `assignedClasses` string placeholders to real `Class`/`Section` references; weekly timetable builder.
- **Phase 4: Student Attendance Management — Planned**
  - Daily roll-call by class/section, attendance percentage calculator, low-attendance warnings, exportable reports.
- **Phase 5: Examination & Grading — Planned**
  - Exam schedules, custom grade scales, bulk marks entry, printable report cards, performance analytics.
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
