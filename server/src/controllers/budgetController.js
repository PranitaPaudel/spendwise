const pool = require('../config/db')

const getBudgets = async (req, res) => {
  const { month, year } = req.query
  const m = month || new Date().getMonth() + 1
  const y = year  || new Date().getFullYear()
  try {
    const result = await pool.query(`
      SELECT b.*, c.name as category_name, c.color as category_color,
        COALESCE((
          SELECT SUM(t.amount_in_npr)
          FROM transactions t
          WHERE t.user_id     = b.user_id
            AND t.category_id = b.category_id
            AND t.type        = 'expense'
            AND EXTRACT(MONTH FROM t.date) = b.month
            AND EXTRACT(YEAR  FROM t.date) = b.year
        ), 0) AS spent
      FROM budgets b
      JOIN categories c ON b.category_id = c.id
      WHERE b.user_id = $1 AND b.month = $2 AND b.year = $3
    `, [req.userId, m, y])
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const upsertBudget = async (req, res) => {
  const { category_id, amount, month, year } = req.body
  try {
    const result = await pool.query(`
      INSERT INTO budgets (user_id, category_id, amount, month, year)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (user_id, category_id, month, year)
      DO UPDATE SET amount = $3
      RETURNING *
    `, [req.userId, category_id, amount, month, year])
    res.status(201).json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const deleteBudget = async (req, res) => {
  const { id } = req.params
  try {
    await pool.query(
      'DELETE FROM budgets WHERE id = $1 AND user_id = $2',
      [id, req.userId]
    )
    res.json({ message: 'Budget deleted' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

module.exports = { getBudgets, upsertBudget, deleteBudget }