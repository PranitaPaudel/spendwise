import API from './config'

export const getProfile      = ()     => API.get('/api/profile')
export const updateProfile   = (data) => API.put('/api/profile', data)
export const changePassword  = (data) => API.put('/api/profile/change-password', data)
export const deleteAccount   = (data) => API.delete('/api/profile', { data })