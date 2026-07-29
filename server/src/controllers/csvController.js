const pool                    = require('../config/db')
const fs                      = require('fs')
const { parseCSV }            = require('../services/csvService')
const { convertToNPR }        = require('../services/currencyService')
const { detectAnomaly }       = require('../services/anomalyDetection')
const { sendAnomalyAlert,
        sendBudgetAlert }     = require('../services/emailService')

// Reuse the same anomaly + budget check logic from transactionController
const runAnomalyCheck = async (txn, userId) => {
  try {
    if (txn.type !== 'expense' || !txn.category_id) return

    // Get historical amounts for this category
    const histResult = await pool.query(`
      SELECT amount_in_npr FROM transactions
      WHERE user_id = $1
        AND category_id = $2
        AND type = 'expense'
        AND date >= NOW() - INTERVAL '3 months'
        AND id != $3
      ORDER BY date DESC
    `, [userId, txn.category_id, txn.id])

    const historicalAmounts = histResult.rows.map(r => parseFloat(r.amount_in_npr))

    console.log(`Anomaly check for CSV txn "${txn.title}" — history: ${historicalAmounts.length} records, amount: ${txn.amount_in_npr}`)

    const anomaly = detectAnomaly(parseFloat(txn.amount_in_npr), historicalAmounts)

    console.log('Anomaly result:', anomaly)

    if (anomaly.isAnomaly) {
      console.log('ANOMALY DETECTED in CSV import:', txn.title)

      // Get category name
      const catResult = await pool.query(
        'SELECT name FROM categories WHERE id = $1', [txn.category_id]
      )
      const categoryName = catResult.rows[0]?.name || 'Unknown'

      // Save to anomaly_logs
      await pool.query(`
        INSERT INTO anomaly_logs (user_id, transaction_id, category_id, z_score, message)
        VALUES ($1, $2, $3, $4, $5)
      `, [userId, txn.id, txn.category_id, anomaly.zScore, anomaly.message])

      // Send email alert
      const userResult = await pool.query(
        'SELECT name, email FROM users WHERE id = $1', [userId]
      )
      const user = userResult.rows[0]
      if (user) {
        sendAnomalyAlert(
          user.email,
          user.name,
          { ...txn, category_name: categoryName },
          anomaly
        )
      }
    }

    // Check budget exceeded
    const now        = new Date()
    const budgResult = await pool.query(`
      SELECT b.amount,
             SUM(t.amount_in_npr) AS spent
      FROM budgets b
      LEFT JOIN transactions t
        ON  t.user_id     = b.user_id
        AND t.category_id = b.category_id
        AND t.type        = 'expense'
        AND EXTRACT(MONTH FROM t.date) = b.month
        AND EXTRACT(YEAR  FROM t.date) = b.year
      WHERE b.user_id     = $1
        AND b.category_id = $2
        AND b.month       = $3
        AND b.year        = $4
      GROUP BY b.amount
    `, [userId, txn.category_id, now.getMonth() + 1, now.getFullYear()])

    if (budgResult.rows.length > 0) {
      const { amount: budgetAmount, spent } = budgResult.rows[0]
      if (parseFloat(spent) > parseFloat(budgetAmount)) {
        const userResult = await pool.query(
          'SELECT name, email FROM users WHERE id = $1', [userId]
        )
        const catResult = await pool.query(
          'SELECT name FROM categories WHERE id = $1', [txn.category_id]
        )
        const user = userResult.rows[0]
        const cat  = catResult.rows[0]
        if (user && cat) {
          sendBudgetAlert(
            user.email, user.name, cat.name,
            parseFloat(spent), parseFloat(budgetAmount)
          )
        }
      }
    }
  } catch (err) {
    console.error('Anomaly check error for CSV txn:', err.message)
  }
}

const importCSV = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' })
  }

  try {
    const transactions = await parseCSV(req.file.path)

    if (transactions.length === 0) {
      fs.unlinkSync(req.file.path)
      return res.status(400).json({ error: 'No valid transactions found in CSV' })
    }

    // Get user categories for matching
    const catResult = await pool.query(
      'SELECT id, name FROM categories WHERE user_id = $1', [req.userId]
    )
    const categories = catResult.rows

    const findCategoryId = (suggestedName) => {
      const match = categories.find(c =>
        c.name.toLowerCase() === suggestedName.toLowerCase()
      )
      return match
        ? match.id
        : categories.find(c => c.name === 'Other Expense')?.id || null
    }

    // Insert transactions one by one and run anomaly check on each
    let inserted  = 0
    let anomalies = 0
    const insertedTxns = []

    for (const txn of transactions) {
      const amountInNPR = await convertToNPR(txn.amount, txn.currency)
      const categoryId  = findCategoryId(txn.suggestedCategory)

      const result = await pool.query(
        `INSERT INTO transactions
          (user_id, category_id, title, amount, type, currency, amount_in_npr, date, note, is_recurring)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, false)
         RETURNING *`,
        [
          req.userId, categoryId, txn.title, txn.amount, txn.type,
          txn.currency, amountInNPR, txn.date, txn.note
        ]
      )

      const savedTxn = result.rows[0]
      inserted++

      // Run anomaly check on this transaction
      await runAnomalyCheck(savedTxn, req.userId)

      insertedTxns.push(savedTxn)
    }

    // Count how many anomalies were found
    if (insertedTxns.length > 0) {
      const anomalyCount = await pool.query(
        `SELECT COUNT(*) FROM anomaly_logs
         WHERE user_id = $1
           AND transaction_id = ANY($2::int[])`,
        [req.userId, insertedTxns.map(t => t.id)]
      )
      anomalies = parseInt(anomalyCount.rows[0].count || 0)
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path)

    res.json({
      message:   `Successfully imported ${inserted} transactions`,
      total:     transactions.length,
      inserted,
      anomalies,
      anomalyMessage: anomalies > 0
        ? `${anomalies} unusual transaction${anomalies > 1 ? 's' : ''} detected! Check your email and Insights page.`
        : null
    })

  } catch (err) {
    if (req.file?.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path)
    }
    console.error('CSV import error:', err.message)
    res.status(500).json({ error: 'Failed to import CSV' })
  }
}

module.exports = { importCSV }