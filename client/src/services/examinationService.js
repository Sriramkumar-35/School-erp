import api from './api';

const examinationService = {
  // Dashboard Stats
  getDashboardStats: async () => {
    const response = await api.get('/examinations/exams/stats');
    return response.data;
  },

  // Grading Scales
  getGradingScales: async (params) => {
    const response = await api.get('/examinations/grading-scales', { params });
    return response.data;
  },
  getGradingScaleById: async (id) => {
    const response = await api.get(`/examinations/grading-scales/${id}`);
    return response.data;
  },
  createGradingScale: async (payload) => {
    const response = await api.post('/examinations/grading-scales', payload);
    return response.data;
  },
  updateGradingScale: async (id, payload) => {
    const response = await api.patch(`/examinations/grading-scales/${id}`, payload);
    return response.data;
  },
  setDefaultGradingScale: async (id) => {
    const response = await api.patch(`/examinations/grading-scales/${id}/default`);
    return response.data;
  },
  archiveGradingScale: async (id) => {
    const response = await api.patch(`/examinations/grading-scales/${id}/archive`);
    return response.data;
  },
  deleteGradingScale: async (id) => {
    const response = await api.delete(`/examinations/grading-scales/${id}`);
    return response.data;
  },

  // Exam Types
  getExamTypes: async (params) => {
    const response = await api.get('/examinations/exam-types', { params });
    return response.data;
  },
  createExamType: async (payload) => {
    const response = await api.post('/examinations/exam-types', payload);
    return response.data;
  },
  updateExamType: async (id, payload) => {
    const response = await api.patch(`/examinations/exam-types/${id}`, payload);
    return response.data;
  },
  archiveExamType: async (id) => {
    const response = await api.patch(`/examinations/exam-types/${id}/archive`);
    return response.data;
  },
  deleteExamType: async (id) => {
    const response = await api.delete(`/examinations/exam-types/${id}`);
    return response.data;
  },

  // Exams
  getExams: async (params) => {
    const response = await api.get('/examinations/exams', { params });
    return response.data;
  },
  getExamById: async (id) => {
    const response = await api.get(`/examinations/exams/${id}`);
    return response.data;
  },
  createExam: async (payload) => {
    const response = await api.post('/examinations/exams', payload);
    return response.data;
  },
  updateExam: async (id, payload) => {
    const response = await api.patch(`/examinations/exams/${id}`, payload);
    return response.data;
  },
  lockExamMarks: async (id, payload = {}) => {
    const response = await api.patch(`/examinations/exams/${id}/lock`, payload);
    return response.data;
  },
  unlockExamMarks: async (id, payload) => {
    const response = await api.patch(`/examinations/exams/${id}/unlock`, payload);
    return response.data;
  },
  archiveExam: async (id, payload = {}) => {
    const response = await api.patch(`/examinations/exams/${id}/archive`, payload);
    return response.data;
  },
  deleteExam: async (id) => {
    const response = await api.delete(`/examinations/exams/${id}`);
    return response.data;
  },

  // Exam Subject Schedule
  getExamSubjects: async (examId) => {
    const response = await api.get(`/examinations/exams/${examId}/subjects`);
    return response.data;
  },
  addExamSubject: async (examId, payload) => {
    const response = await api.post(`/examinations/exams/${examId}/subjects`, payload);
    return response.data;
  },
  updateExamSubject: async (examId, examSubjectId, payload) => {
    const response = await api.patch(`/examinations/exams/${examId}/subjects/${examSubjectId}`, payload);
    return response.data;
  },
  removeExamSubject: async (examId, examSubjectId) => {
    const response = await api.delete(`/examinations/exams/${examId}/subjects/${examSubjectId}`);
    return response.data;
  },

  // Marks Entry
  getMarkRoster: async (params) => {
    const response = await api.get('/examinations/marks/roster', { params });
    return response.data;
  },
  bulkSaveMarks: async (payload) => {
    const response = await api.post('/examinations/marks/bulk', payload);
    return response.data;
  },
  updateSingleMark: async (id, payload) => {
    const response = await api.patch(`/examinations/marks/${id}`, payload);
    return response.data;
  },

  // Results Preview, Publish & Unpublish
  previewResults: async (examId, payload = {}) => {
    const response = await api.post(`/examinations/results/exams/${examId}/preview`, payload);
    return response.data;
  },
  publishResults: async (examId, payload = {}) => {
    const response = await api.post(`/examinations/results/exams/${examId}/publish`, payload);
    return response.data;
  },
  unpublishResults: async (examId, payload) => {
    const response = await api.post(`/examinations/results/exams/${examId}/unpublish`, payload);
    return response.data;
  },
  getExamResults: async (examId, params) => {
    const response = await api.get(`/examinations/results/exams/${examId}`, { params });
    return response.data;
  },
  getStudentResultsHistory: async (studentId) => {
    const response = await api.get(`/examinations/results/students/${studentId}`);
    return response.data;
  },
  getSingleReportCard: async (examId, studentId) => {
    const response = await api.get(`/examinations/results/exams/${examId}/students/${studentId}`);
    return response.data;
  },
  getBulkReportCards: async (examId, params) => {
    const response = await api.get(`/examinations/results/exams/${examId}/report-cards`, { params });
    return response.data;
  },

  // Performance Analytics Reports
  getExamSummary: async (params) => {
    const response = await api.get('/examinations/reports/summary', { params });
    return response.data;
  },
  getToppers: async (params) => {
    const response = await api.get('/examinations/reports/toppers', { params });
    return response.data;
  },
  getSubjectAnalysis: async (params) => {
    const response = await api.get('/examinations/reports/subject-analysis', { params });
    return response.data;
  },
  getGradeDistribution: async (params) => {
    const response = await api.get('/examinations/reports/grade-distribution', { params });
    return response.data;
  },
  getFailedStudents: async (params) => {
    const response = await api.get('/examinations/reports/failed-students', { params });
    return response.data;
  }
};

export default examinationService;
