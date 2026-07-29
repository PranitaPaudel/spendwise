import API from './config'

export const getGoals    = ()       => API.get('/api/goals')
export const createGoal  = (data)   => API.post('/api/goals', data)
export const updateGoal  = (id, data) => API.put(`/api/goals/${id}`, data)
export const deleteGoal  = (id)     => API.delete(`/api/goals/${id}`)