import api from './api';

export const academicsService = {
  // Stats
  getStats: async (params = {}) => {
    const response = await api.get('/academics/stats', { params });
    return response.data;
  },

  // Academic Years
  getAcademicYears: async (params = {}) => {
    const response = await api.get('/academics/academic-years', { params });
    return response.data;
  },
  createAcademicYear: async (payload) => {
    const response = await api.post('/academics/academic-years', payload);
    return response.data;
  },
  updateAcademicYear: async (id, payload) => {
    const response = await api.put(`/academics/academic-years/${id}`, payload);
    return response.data;
  },
  setCurrentAcademicYear: async (id) => {
    const response = await api.patch(`/academics/academic-years/${id}/set-current`);
    return response.data;
  },
  updateAcademicYearStatus: async (id, status) => {
    const response = await api.patch(`/academics/academic-years/${id}/status`, { status });
    return response.data;
  },
  deleteAcademicYear: async (id) => {
    const response = await api.delete(`/academics/academic-years/${id}`);
    return response.data;
  },

  // Classes
  getClasses: async (params = {}) => {
    const response = await api.get('/academics/classes', { params });
    return response.data;
  },
  createClass: async (payload) => {
    const response = await api.post('/academics/classes', payload);
    return response.data;
  },
  updateClass: async (id, payload) => {
    const response = await api.put(`/academics/classes/${id}`, payload);
    return response.data;
  },
  updateClassStatus: async (id, status) => {
    const response = await api.patch(`/academics/classes/${id}/status`, { status });
    return response.data;
  },
  deleteClass: async (id) => {
    const response = await api.delete(`/academics/classes/${id}`);
    return response.data;
  },

  // Sections
  getSections: async (params = {}) => {
    const response = await api.get('/academics/sections', { params });
    return response.data;
  },
  createSection: async (payload) => {
    const response = await api.post('/academics/sections', payload);
    return response.data;
  },
  updateSection: async (id, payload) => {
    const response = await api.put(`/academics/sections/${id}`, payload);
    return response.data;
  },
  assignClassTeacher: async (id, classTeacher) => {
    const response = await api.patch(`/academics/sections/${id}/assign-class-teacher`, {
      classTeacher
    });
    return response.data;
  },
  updateSectionStatus: async (id, status) => {
    const response = await api.patch(`/academics/sections/${id}/status`, { status });
    return response.data;
  },
  deleteSection: async (id) => {
    const response = await api.delete(`/academics/sections/${id}`);
    return response.data;
  },

  // Subjects
  getSubjects: async (params = {}) => {
    const response = await api.get('/academics/subjects', { params });
    return response.data;
  },
  createSubject: async (payload) => {
    const response = await api.post('/academics/subjects', payload);
    return response.data;
  },
  updateSubject: async (id, payload) => {
    const response = await api.put(`/academics/subjects/${id}`, payload);
    return response.data;
  },
  updateSubjectStatus: async (id, status) => {
    const response = await api.patch(`/academics/subjects/${id}/status`, { status });
    return response.data;
  },
  deleteSubject: async (id) => {
    const response = await api.delete(`/academics/subjects/${id}`);
    return response.data;
  },

  // Allocations & Timetable (for Phase 3 Part 2)
  getAllocations: async (params = {}) => {
    const response = await api.get('/academics/allocations', { params });
    return response.data;
  },
  createAllocation: async (payload) => {
    const response = await api.post('/academics/allocations', payload);
    return response.data;
  },
  updateAllocation: async (id, payload) => {
    const response = await api.put(`/academics/allocations/${id}`, payload);
    return response.data;
  },
  deleteAllocation: async (id) => {
    const response = await api.delete(`/academics/allocations/${id}`);
    return response.data;
  },

  getTimetable: async (params = {}) => {
    const response = await api.get('/academics/timetable', { params });
    return response.data;
  },
  createTimetableSlot: async (payload) => {
    const response = await api.post('/academics/timetable', payload);
    return response.data;
  },
  updateTimetableSlot: async (id, payload) => {
    const response = await api.put(`/academics/timetable/${id}`, payload);
    return response.data;
  },
  deleteTimetableSlot: async (id) => {
    const response = await api.delete(`/academics/timetable/${id}`);
    return response.data;
  }
};

export default academicsService;
