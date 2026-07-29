const pool = require('../config/db')
const { predictNextMonths } = require('../services/linearRegression')

const getGoals = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM goals WHERE user_id = $1 ORDER BY target_date ASC`,
      [req.userId]
    )

    // For each goal, calculate projection using linear regression
    const goalsWithProjection = await Promise.all(result.rows.map(async (goal) => {
      // Get monthly savings history
      const savingsResult = await pool.query(`
        SELECT
          EXTRACT(YEAR  FROM date) AS year,
          EXTRACT(MONTH FROM date) AS month,
          SUM(CASE WHEN type='income'  THEN amount_in_npr ELSE 0 END) -
          SUM(CASE WHEN type='expense' THEN amount_in_npr ELSE 0 END) AS net_savings
        FROM transactions
        WHERE user_id = $1
          AND date >= NOW() - INTERVAL '6 months'
        GROUP BY year, month
        ORDER BY year, month
      `, [req.userId])

      let projectedCompletion = null
      let monthlySavingRate   = 0

      if (savingsResult.rows.length >= 2) {
        const dataPoints = savingsResult.rows.map((r, i) => ({
          x: i + 1,
          y: Math.max(0, parseFloat(r.net_savings))
        }))

        const prediction = predictNextMonths(dataPoints, 12)
        if (prediction) {
          monthlySavingRate = prediction.predictions[0]?.predicted || 0
          const remaining   = parseFloat(goal.target_amount) - parseFloat(goal.saved_amount)
          if (monthlySavingRate > 0) {
            const monthsNeeded = Math.ceil(remaining / monthlySavingRate)
            const projected    = new Date()
            projected.setMonth(projected.getMonth() + monthsNeeded)
            projectedCompletion = projected.toISOString().split('T')[0]
          }
        }
      }

      const progress = Math.min(100, Math.round(
        (parseFloat(goal.saved_amount) / parseFloat(goal.target_amount)) * 100
      ))

      return {
        ...goal,
        progress,
        monthlySavingRate: Math.round(monthlySavingRate),
        projectedCompletion
      }
    }))

    res.json(goalsWithProjection)
  } catch (err) {
    console.error('Goals error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

const createGoal = async (req, res) => {
  const { title, target_amount, saved_amount, target_date } = req.body
  try {
    const result = await pool.query(
      `INSERT INTO goals (user_id, title, target_amount, saved_amount, target_date)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.userId, title, target_amount, saved_amount || 0, target_date]
    )
    res.status(201).json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const updateGoal = async (req, res) => {
  const { id } = req.params
  const { title, target_amount, saved_amount, target_date, status } = req.body
  try {
    const result = await pool.query(
      `UPDATE goals SET
        title=$1, target_amount=$2, saved_amount=$3,
        target_date=$4, status=$5
       WHERE id=$6 AND user_id=$7 RETURNING *`,
      [title, target_amount, saved_amount, target_date, status || 'active', id, req.userId]
    )
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const deleteGoal = async (req, res) => {
  const { id } = req.params
  try {
    await pool.query(
      'DELETE FROM goals WHERE id = $1 AND user_id = $2',
      [id, req.userId]
    )
    res.json({ message: 'Goal deleted' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

module.exports = { getGoals, createGoal, updateGoal, deleteGoal }