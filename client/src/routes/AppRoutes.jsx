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
      </Route>

      {/* 404 Catch All */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};

export default AppRoutes;
