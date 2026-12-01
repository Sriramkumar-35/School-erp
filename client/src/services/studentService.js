import api from './api';

export const studentService = {
  getStudents: async (params = {}) => {
    const response = await api.get('/students', { params });
    return response.data;
  },

  getStudentById: async (id) => {
    const response = await api.get(`/students/${id}`);
    return response.data;
  },

  createStudent: async (payload) => {
    const isFormData = payload instanceof FormData;
    const response = await api.post('/students', payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {}
    });
    return response.data;
  },

  updateStudent: async (id, payload) => {
    const isFormData = payload instanceof FormData;
    const response = await api.put(`/students/${id}`, payload, {
      headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : {}
    });
    return response.data;
  },

  updateStatus: async (id, status) => {
    const response = await api.patch(`/students/${id}/status`, { status });
    return response.data;
  },

  toggleArchive: async (id, isArchived) => {
    const response = await api.patch(`/students/${id}/archive`, { isArchived });
    return response.data;
  },

  deleteStudent: async (id) => {
    const response = await api.delete(`/students/${id}`);
    return response.data;
  },

  getDashboardStats: async () => {
    const response = await api.get('/students/stats');
    return response.data;
  }
};

export default studentService;
