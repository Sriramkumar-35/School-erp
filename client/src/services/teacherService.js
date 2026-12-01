import api from './api';

export const teacherService = {
  getTeachers: async (params = {}) => {
    const response = await api.get('/teachers', { params });
    return response.data;
  },

  getTeacherById: async (id) => {
    const response = await api.get(`/teachers/${id}`);
    return response.data;
  },

  createTeacher: async (payload) => {
    const isFormData = payload instanceof FormData;
    const response = await api.post('/teachers', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {}
    });
    return response.data;
  },

  updateTeacher: async (id, payload) => {
    const isFormData = payload instanceof FormData;
    const response = await api.put(`/teachers/${id}`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {}
    });
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await api.patch(`/teachers/${id}/status`, { status });
    return response.data;
  },

  toggleArchive: async (id, isArchived) => {
    const response = await api.patch(`/teachers/${id}/archive`, { isArchived });
    return response.data;
  },

  deleteTeacher: async (id) => {
    const response = await api.delete(`/teachers/${id}`);
    return response.data;
  },

  getDashboardStats: async () => {
    const response = await api.get('/teachers/stats');
    return response.data;
  },

  uploadPhoto: async (id, formData) => {
    const response = await api.post(`/teachers/${id}/avatar`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  deletePhoto: async (id) => {
    const response = await api.delete(`/teachers/${id}/avatar`);
    return response.data;
  },

  uploadDocuments: async (id, formData) => {
    const response = await api.post(`/teachers/${id}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  deleteDocument: async (id, docId) => {
    const response = await api.delete(`/teachers/${id}/documents/${docId}`);
    return response.data;
  }
};

export default teacherService;
