import API from './config'

export const getPredictions     = ()           => API.get('/api/insights/predictions')
export const getRecommendations = (month, year) => API.get('/api/insights/recommendations', { params: { month, year } })
export const getAnomalies       = ()           => API.get('/api/insights/anomalies')
export const markAnomalyRead    = (id)         => API.put(`/api/insights/anomalies/${id}/read`)
export const getBudgets         = (month, year) => API.get('/api/budgets', { params: { month, year } })
export const upsertBudget       = (data)       => API.post('/api/budgets', data)
export const deleteBudget       = (id)         => API.delete(`/api/budgets/${id}`)