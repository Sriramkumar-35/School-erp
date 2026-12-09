import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import AuthLayout from '../layouts/AuthLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import ProtectedRoute from './ProtectedRoute';

// Pages
import LoginPage from '../pages/auth/LoginPage';
import DashboardPage from '../pages/dashboard/DashboardPage';
import StudentListPage from '../pages/students/StudentListPage';
import StudentFormPage from '../pages/students/StudentFormPage';
import StudentDetailPage from '../pages/students/StudentDetailPage';
import TeacherDashboardPage from '../pages/teachers/TeacherDashboardPage';
import TeacherListPage from '../pages/teachers/TeacherListPage';
import TeacherFormPage from '../pages/teachers/TeacherFormPage';
import TeacherDetailPage from '../pages/teachers/TeacherDetailPage';
import AcademicsDashboardPage from '../pages/academics/AcademicsDashboardPage';
import AcademicYearsPage from '../pages/academics/AcademicYearsPage';
import ClassesSectionsPage from '../pages/academics/ClassesSectionsPage';
import SubjectsPage from '../pages/academics/SubjectsPage';
import AllocationsPage from '../pages/academics/AllocationsPage';
import TimetablePage from '../pages/academics/TimetablePage';
import AttendanceDashboardPage from '../pages/attendance/AttendanceDashboardPage';
import StudentAttendancePage from '../pages/attendance/StudentAttendancePage';
import TeacherAttendancePage from '../pages/attendance/TeacherAttendancePage';
import DailyAttendanceReportPage from '../pages/attendance/DailyAttendanceReportPage';
import MonthlyAttendanceReportPage from '../pages/attendance/MonthlyAttendanceReportPage';
import LowAttendancePage from '../pages/attendance/LowAttendancePage';
import HolidaysPage from '../pages/attendance/HolidaysPage';
import NotificationsPage from '../pages/attendance/NotificationsPage';
import ExamDashboardPage from '../pages/examinations/ExamDashboardPage';
import ExamsPage from '../pages/examinations/ExamsPage';
import ExamSchedulePage from '../pages/examinations/ExamSchedulePage';
import MarksEntryPage from '../pages/examinations/MarksEntryPage';
import GradingScalesPage from '../pages/examinations/GradingScalesPage';
import ExamTypesPage from '../pages/examinations/ExamTypesPage';
import ExamResultsPage from '../pages/examinations/ExamResultsPage';
import ReportCardPage from '../pages/examinations/ReportCardPage';
import BulkReportCardsPage from '../pages/examinations/BulkReportCardsPage';
import ExamReportsPage from '../pages/examinations/ExamReportsPage';
import NotFoundPage from '../pages/notFound/NotFoundPage';

export const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      {/* Protected App Routes */}
      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/students" element={<StudentListPage />} />
        <Route path="/students/new" element={<StudentFormPage />} />
        <Route path="/students/:id" element={<StudentDetailPage />} />
        <Route path="/students/:id/edit" element={<StudentFormPage />} />

        {/* Phase 2: Teacher Management Routes */}
        <Route path="/teachers/dashboard" element={<TeacherDashboardPage />} />
        <Route path="/teachers" element={<TeacherListPage />} />
        <Route path="/teachers/new" element={<TeacherFormPage />} />
        <Route path="/teachers/:id" element={<TeacherDetailPage />} />
        <Route path="/teachers/:id/edit" element={<TeacherFormPage />} />

        {/* Phase 3: Academic Management Routes */}
        <Route path="/academics/dashboard" element={<AcademicsDashboardPage />} />
        <Route path="/academics/years" element={<AcademicYearsPage />} />
        <Route path="/academics/classes" element={<ClassesSectionsPage />} />
        <Route path="/academics/subjects" element={<SubjectsPage />} />
        <Route path="/academics/allocations" element={<AllocationsPage />} />
        <Route path="/academics/timetable" element={<TimetablePage />} />

        {/* Phase 4: Attendance Management Routes */}
        <Route path="/attendance/dashboard" element={<AttendanceDashboardPage />} />
        <Route path="/attendance/students" element={<StudentAttendancePage />} />
        <Route path="/attendance/teachers" element={<TeacherAttendancePage />} />
        <Route path="/attendance/reports/daily" element={<DailyAttendanceReportPage />} />
        <Route path="/attendance/reports/monthly" element={<MonthlyAttendanceReportPage />} />
        <Route path="/attendance/low-attendance" element={<LowAttendancePage />} />
        <Route path="/attendance/holidays" element={<HolidaysPage />} />
        <Route path="/attendance/notifications" element={<NotificationsPage />} />

        {/* Phase 5: Examination & Results Routes */}
        <Route path="/examinations/dashboard" element={<ExamDashboardPage />} />
        <Route path="/examinations/exams" element={<ExamsPage />} />
        <Route path="/examinations/exams/:examId/schedule" element={<ExamSchedulePage />} />
        <Route path="/examinations/marks" element={<MarksEntryPage />} />
        <Route path="/examinations/results" element={<ExamResultsPage />} />
        <Route path="/examinations/reports" element={<ExamReportsPage />} />
        <Route path="/examinations/report-cards/:examId/bulk" element={<BulkReportCardsPage />} />
        <Route path="/examinations/report-cards/:examId/:studentId" element={<ReportCardPage />} />
        <Route path="/examinations/grading-scales" element={<GradingScalesPage />} />
        <Route path="/examinations/exam-types" element={<ExamTypesPage />} />
      </Route>

      {/* 404 Catch All */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default AppRoutes;
