import api from './api';

const attendanceService = {
  getStats: async () => {
    const response = await api.get('/attendance/stats');
    return response.data;
  },

  // Student Attendance
  getStudentRoster: async (params) => {
    const response = await api.get('/attendance/students/roster', { params });
    return response.data;
  },
  bulkMarkStudents: async (payload) => {
    const response = await api.post('/attendance/students/bulk', payload);
    return response.data;
  },
  createStudentAttendance: async (payload) => {
    const response = await api.post('/attendance/students', payload);
    return response.data;
  },
  updateStudentAttendance: async (id, payload) => {
    const response = await api.put(`/attendance/students/${id}`, payload);
    return response.data;
  },
  getStudentRecords: async (params) => {
    const response = await api.get('/attendance/students', { params });
    return response.data;
  },
  getStudentSummary: async (studentId, params) => {
    const response = await api.get(`/attendance/students/${studentId}/summary`, { params });
    return response.data;
  },

  // Teacher Attendance
  getTeacherRoster: async (params) => {
    const response = await api.get('/attendance/teachers/roster', { params });
    return response.data;
  },
  bulkMarkTeachers: async (payload) => {
    const response = await api.post('/attendance/teachers/bulk', payload);
    return response.data;
  },
  createTeacherAttendance: async (payload) => {
    const response = await api.post('/attendance/teachers', payload);
    return response.data;
  },
  updateTeacherAttendance: async (id, payload) => {
    const response = await api.put(`/attendance/teachers/${id}`, payload);
    return response.data;
  },
  getTeacherRecords: async (params) => {
    const response = await api.get('/attendance/teachers', { params });
    return response.data;
  },
  getTeacherSummary: async (teacherId, params) => {
    const response = await api.get(`/attendance/teachers/${teacherId}/summary`, { params });
    return response.data;
  },

  // Holidays
  getHolidays: async (params) => {
    const response = await api.get('/attendance/holidays', { params });
    return response.data;
  },
  createHoliday: async (payload) => {
    const response = await api.post('/attendance/holidays', payload);
    return response.data;
  },
  deleteHoliday: async (id) => {
    const response = await api.delete(`/attendance/holidays/${id}`);
    return response.data;
  },

  // Reports
  getDailyReport: async (params) => {
    const response = await api.get('/attendance/reports/daily', { params });
    return response.data;
  },
  getMonthlyReport: async (params) => {
    const response = await api.get('/attendance/reports/monthly', { params });
    return response.data;
  },
  getStudentPercentages: async (params) => {
    const response = await api.get('/attendance/reports/student-percentages', { params });
    return response.data;
  },
  getLowAttendance: async (params) => {
    const response = await api.get('/attendance/reports/low-attendance', { params });
    return response.data;
  },
  getTeacherReport: async (params) => {
    const response = await api.get('/attendance/reports/teachers', { params });
    return response.data;
  },

  // Notifications
  getNotifications: async (params) => {
    const response = await api.get('/attendance/notifications', { params });
    return response.data;
  },
  markNotificationRead: async (id) => {
    const response = await api.patch(`/attendance/notifications/${id}/read`);
    return response.data;
  },
  retryNotification: async (id) => {
    const response = await api.post(`/attendance/notifications/${id}/retry`);
    return response.data;
  }
};

export default attendanceService;
