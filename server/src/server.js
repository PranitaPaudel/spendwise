require('dotenv').config()
const app  = require('./app')
const cron = require('node-cron')
const pool = require('./config/db')
const { startRecurringScheduler }  = require('./services/recurringService')
const { syncCurrencyRates }        = require('./services/currencyService')
const { sendMonthlySummary }       = require('./services/emailService')

const PORT = process.env.PORT || 5001

app.listen(PORT, '0.0.0.0', async () => {
  console.log(`SpendWise server running on port ${PORT}`)
  startRecurringScheduler()
  await syncCurrencyRates()
})

cron.schedule('0 8 1 * *', async () => {
  console.log('Sending monthly summaries...')
  try {
    const now       = new Date()
    const lastMonth = now.getMonth() === 0 ? 12 : now.getMonth()
    const year      = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear()
    const users     = await pool.query('SELECT id, name, email FROM users')
    for (const user of users.rows) {
      const result = await pool.query(`
        SELECT
          SUM(CASE WHEN type='income'  THEN amount_in_npr ELSE 0 END) AS income,
          SUM(CASE WHEN type='expense' THEN amount_in_npr ELSE 0 END) AS expense
        FROM transactions
        WHERE user_id = $1
          AND EXTRACT(MONTH FROM date) = $2
          AND EXTRACT(YEAR  FROM date) = $3
      `, [user.id, lastMonth, year])
      const { income, expense } = result.rows[0]
      const totalIncome  = parseFloat(income  || 0)
      const totalExpense = parseFloat(expense || 0)
      if (totalIncome > 0 || totalExpense > 0) {
        await sendMonthlySummary(user.email, user.name, {
          month:        new Date(year, lastMonth - 1).toLocaleString('default', { month: 'long', year: 'numeric' }),
          totalIncome,
          totalExpense,
          balance:      totalIncome - totalExpense
        })
      }
    }
  } catch (err) {
    console.error('Monthly summary error:', err.message)
  }
})