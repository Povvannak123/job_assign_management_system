import api from './axios'

export const getDashboard = (params) => api.get('/dashboard', { params })
export const getReport = (params) => api.get('/reports', { params })
export const getPerformance = (params) => api.get('/performance', { params })
