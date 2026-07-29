const pool = require('../config/db')
const { predictNextMonths }           = require('../services/linearRegression')
const { generateRecommendations,
        calculatePotentialSavings }   = require('../services/budgetOptimizer')

// GET predictions for all expense categories
const getPredictions = async (req, res) => {
  try {
    // Get monthly spending per category for last 6 months
    const result = await pool.query(`
      SELECT
        c.id   AS category_id,
        c.name AS category_name,
        c.color,
        EXTRACT(YEAR  FROM t.date) AS year,
        EXTRACT(MONTH FROM t.date) AS month,
        SUM(t.amount_in_npr)       AS total
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = $1
        AND t.type    = 'expense'
        AND t.date   >= NOW() - INTERVAL '6 months'
      GROUP BY c.id, c.name, c.color, year, month
      ORDER BY c.id, year, month
    `, [req.userId])

    // Group by category
    const categoryMap = {}
    for (const row of result.rows) {
      if (!categoryMap[row.category_id]) {
        categoryMap[row.category_id] = {
          id:    row.category_id,
          name:  row.category_name,
          color: row.color,
          data:  []
        }
      }
      categoryMap[row.category_id].data.push({
        x: parseInt(row.year) * 12 + parseInt(row.month), // convert to sequential index
        y: parseFloat(row.total)
      })
    }

    // Run linear regression for each category
    const predictions = []
    for (const cat of Object.values(categoryMap)) {
      if (cat.data.length < 2) continue

      const result = predictNextMonths(cat.data, 3)
      if (!result) continue

      predictions.push({
        categoryId:   cat.id,
        categoryName: cat.name,
        color:        cat.color,
        historicalData: cat.data,
        predictions:  result.predictions,
        rSquared:     result.rSquared,
        trend:        result.slope > 0 ? 'increasing' : result.slope < 0 ? 'decreasing' : 'stable'
      })
    }

    res.json(predictions)

  } catch (err) {
    console.error('Predictions error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// GET budget recommendations
const getRecommendations = async (req, res) => {
  const { month, year } = req.query
  const m = month || new Date().getMonth() + 1
  const y = year  || new Date().getFullYear()

  try {
    // Get actual spending this month per category
    const actualResult = await pool.query(`
      SELECT
        c.id   AS category_id,
        c.name AS category_name,
        c.type,
        SUM(t.amount_in_npr) AS actual
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = $1
        AND EXTRACT(MONTH FROM t.date) = $2
        AND EXTRACT(YEAR  FROM t.date) = $3
      GROUP BY c.id, c.name, c.type
    `, [req.userId, m, y])

    // Get budgets for this month
    const budgetResult = await pool.query(`
      SELECT category_id, amount
      FROM budgets
      WHERE user_id = $1 AND month = $2 AND year = $3
    `, [req.userId, m, y])

    const budgetMap = {}
    for (const b of budgetResult.rows) {
      budgetMap[b.category_id] = parseFloat(b.amount)
    }

    // Get 3-month average per category
    const avgResult = await pool.query(`
      SELECT
        category_id,
        AVG(monthly_total) AS avg_3month
      FROM (
        SELECT
          category_id,
          EXTRACT(MONTH FROM date) AS month,
          EXTRACT(YEAR  FROM date) AS year,
          SUM(amount_in_npr)       AS monthly_total
        FROM transactions
        WHERE user_id = $1
          AND type    = 'expense'
          AND date   >= NOW() - INTERVAL '3 months'
        GROUP BY category_id, month, year
      ) monthly
      GROUP BY category_id
    `, [req.userId])

    const avgMap = {}
    for (const a of avgResult.rows) {
      avgMap[a.category_id] = parseFloat(a.avg_3month)
    }

    // Build category data for optimizer
    const categoryData = actualResult.rows.map(row => ({
      name:          row.category_name,
      type:          row.type,
      actual:        parseFloat(row.actual),
      budget:        budgetMap[row.category_id] || null,
      average3Month: avgMap[row.category_id] || null
    }))

    const recommendations    = generateRecommendations(categoryData)
    const potentialSavings   = calculatePotentialSavings(recommendations)

    res.json({ recommendations, potentialSavings, month: m, year: y })

  } catch (err) {
    console.error('Recommendations error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// GET anomaly logs for this user
const getAnomalies = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        al.*,
        t.title  AS transaction_title,
        t.amount AS transaction_amount,
        t.date   AS transaction_date,
        c.name   AS category_name,
        c.color  AS category_color
      FROM anomaly_logs al
      LEFT JOIN transactions t ON al.transaction_id = t.id
      LEFT JOIN categories   c ON al.category_id    = c.id
      WHERE al.user_id = $1
      ORDER BY al.created_at DESC
      LIMIT 20
    `, [req.userId])

    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

// Mark anomaly as read
const markAnomalyRead = async (req, res) => {
  const { id } = req.params
  try {
    await pool.query(
      'UPDATE anomaly_logs SET is_read = true WHERE id = $1 AND user_id = $2',
      [id, req.userId]
    )
    res.json({ message: 'Marked as read' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

module.exports = { getPredictions, getRecommendations, getAnomalies, markAnomalyRead }