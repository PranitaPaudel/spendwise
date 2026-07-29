import API from './config'

export const getCategories = () =>
  API.get('/api/categories')

export const createCategory = (data) =>
  API.post('/api/categories', data)