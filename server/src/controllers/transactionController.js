const pool               = require('../config/db')
const { detectAnomaly }  = require('../services/anomalyDetection')
const { convertToNPR }   = require('../services/currencyService')
const { sendAnomalyAlert, sendBudgetAlert } = require('../services/emailService')

const getTransactions = async (req, res) => {
  const { month, year, category_id, type } = req.query
  try {
    let query = `
      SELECT t.*, c.name as category_name, c.color as category_color, c.icon as category_icon
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = $1
    `
    const params = [req.userId]
    let i = 2

    if (month && year) {
      query += ` AND EXTRACT(MONTH FROM t.date) = $${i++} AND EXTRACT(YEAR FROM t.date) = $${i++}`
      params.push(month, year)
    }
    if (category_id) {
      query += ` AND t.category_id = $${i++}`
      params.push(category_id)
    }
    if (type) {
      query += ` AND t.type = $${i++}`
      params.push(type)
    }

    query += ' ORDER BY t.date DESC, t.created_at DESC'
    const result = await pool.query(query, params)
    res.json(result.rows)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
}

const createTransaction = async (req, res) => {
  console.log('=== createTransaction called ===', req.body)

  const { category_id, title, amount, type, currency, date, note, is_recurring } = req.body

  try {
    // Convert to NPR
    const amountInNPR = await convertToNPR(parseFloat(amount), currency || 'NPR')

    // Insert transaction
    const result = await pool.query(
      `INSERT INTO transactions
        (user_id, category_id, title, amount, type, currency, amount_in_npr, date, note, is_recurring)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [req.userId, category_id, title, amount, type, currency || 'NPR',
       amountInNPR, date, note || null, is_recurring || false]
    )

    const txn = result.rows[0]

    // Run anomaly detection for expense transactions only
    if (type === 'expense' && category_id) {
      // Get last 3 months of spending in this category
      const histResult = await pool.query(`
        SELECT amount_in_npr FROM transactions
        WHERE user_id = $1
          AND category_id = $2
          AND type = 'expense'
          AND date >= NOW() - INTERVAL '3 months'
          AND id != $3
        ORDER BY date DESC
      `, [req.userId, category_id, txn.id])

      const historicalAmounts = histResult.rows.map(r => parseFloat(r.amount_in_npr))

      console.log('Anomaly check — category:', category_id)
      console.log('Historical amounts:', historicalAmounts)
      console.log('New amount:', amountInNPR)

      const anomaly           = detectAnomaly(amountInNPR, historicalAmounts)

      console.log('Anomaly result:', anomaly)

      if (anomaly.isAnomaly) {

            console.log('ANOMALY DETECTED! Saving to DB and sending email...')

        // Get category name for the log
        const catResult = await pool.query(
          'SELECT name FROM categories WHERE id = $1', [category_id]
        )
        const categoryName = catResult.rows[0]?.name || 'Unknown'

        // Save to anomaly_logs
        await pool.query(`
          INSERT INTO anomaly_logs (user_id, transaction_id, category_id, z_score, message)
          VALUES ($1, $2, $3, $4, $5)
        `, [req.userId, txn.id, category_id, anomaly.zScore, anomaly.message])

        // Send email alert
        const userResult = await pool.query(
          'SELECT name, email FROM users WHERE id = $1', [req.userId]
        )
        const user = userResult.rows[0]
        if (user) {
          sendAnomalyAlert(user.email, user.name, { ...txn, category_name: categoryName }, anomaly)
        }
      }

      // Check budget exceeded
      if (category_id) {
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
        `, [req.userId, category_id, now.getMonth() + 1, now.getFullYear()])

        if (budgResult.rows.length > 0) {
          const { amount: budgetAmount, spent } = budgResult.rows[0]
          if (parseFloat(spent) > parseFloat(budgetAmount)) {
            const userResult = await pool.query(
              'SELECT name, email FROM users WHERE id = $1', [req.userId]
            )
            const catResult = await pool.query(
              'SELECT name FROM categories WHERE id = $1', [category_id]
            )
            const user = userResult.rows[0]
            const cat  = catResult.rows[0]
            if (user && cat) {
              sendBudgetAlert(user.email, user.name, cat.name,
                parseFloat(spent), parseFloat(budgetAmount))
            }
          }
        }
      }
    }

    res.status(201).json(txn)

  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Server error' })
  }
}

const updateTransaction = async (req, res) => {
  const { id } = req.params
  const { category_id, title, amount, type, currency, date, note } = req.body
  try {
    const amountInNPR = await convertToNPR(parseFloat(amount), currency || 'NPR')
    const result = await pool.query(
      `UPDATE transactions SET
        category_id=$1, title=$2, amount=$3, type=$4,
        currency=$5, amount_in_npr=$6, date=$7, note=$8
       WHERE id=$9 AND user_id=$10 RETURNING *`,
      [category_id, title, amount, type, currency || 'NPR',
       amountInNPR, date, note || null, id, req.userId]
    )
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' })
    }
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const deleteTransaction = async (req, res) => {
  const { id } = req.params
  try {
    await pool.query(
      'DELETE FROM transactions WHERE id = $1 AND user_id = $2',
      [id, req.userId]
    )
    res.json({ message: 'Transaction deleted' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const getSummary = async (req, res) => {
  const { month, year } = req.query
  try {
    const result = await pool.query(`
      SELECT
        SUM(CASE WHEN type='income'  THEN amount_in_npr ELSE 0 END) AS total_income,
        SUM(CASE WHEN type='expense' THEN amount_in_npr ELSE 0 END) AS total_expense
      FROM transactions
      WHERE user_id=$1
        AND EXTRACT(MONTH FROM date)=$2
        AND EXTRACT(YEAR  FROM date)=$3
    `, [req.userId, month, year])

    const { total_income, total_expense } = result.rows[0]
    res.json({
      total_income:  parseFloat(total_income  || 0),
      total_expense: parseFloat(total_expense || 0),
      balance: parseFloat(total_income || 0) - parseFloat(total_expense || 0)
    })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

module.exports = {
  getTransactions, createTransaction,
  updateTransaction, deleteTransaction, getSummary
}