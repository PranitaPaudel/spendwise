const express = require('express')
const cors    = require('cors')

const app = express()

app.use(cors({
  origin: function(origin, callback) {
    if (!origin || origin.startsWith('http://localhost:')) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}))

app.use(express.json())

app.use('/api/auth',         require('./routes/authRoutes'))
app.use('/api/categories',   require('./routes/categoryRoutes'))
app.use('/api/transactions', require('./routes/transactionRoutes'))
app.use('/api/csv',          require('./routes/csvRoutes'))
app.use('/api/recurring',    require('./routes/recurringRoutes'))
app.use('/api/currency',     require('./routes/currencyRoutes'))
app.use('/api/insights',     require('./routes/insightsRoutes'))
app.use('/api/budgets',      require('./routes/budgetRoutes'))
app.use('/api/goals', require('./routes/goalRoutes'))
app.use('/api/pdf', require('./routes/pdfRoutes'))
app.use('/api/profile', require('./routes/profileRoutes'))
app.use('/api/family', require('./routes/familyRoutes'))

app.get('/', (req, res) => {
  res.json({ message: 'SpendWise API is running' })
})

module.exports = app
