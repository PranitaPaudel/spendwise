import API from './config'

export const getTransactions = (params) =>
  API.get('/api/transactions', { params })

export const createTransaction = (data) =>
  API.post('/api/transactions', data)

export const updateTransaction = (id, data) =>
  API.put(`/api/transactions/${id}`, data)

export const deleteTransaction = (id) =>
  API.delete(`/api/transactions/${id}`)

export const getSummary = (month, year) =>
  API.get('/api/transactions/summary', { params: { month, year } })

export const importCSV = (file) => {
  const formData = new FormData()
  formData.append('file', file)
  return API.post('/api/csv/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
}

export const getRecurring = () =>
  API.get('/api/recurring')

export const createRecurring = (data) =>
  API.post('/api/recurring', data)

export const deleteRecurring = (id) =>
  API.delete(`/api/recurring/${id}`)