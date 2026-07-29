const pool = require('../config/db');

const getRecurring = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, c.name as category_name, c.color as category_color
       FROM recurring_transactions r
       LEFT JOIN categories c ON r.category_id = c.id
       WHERE r.user_id = $1
       ORDER BY r.next_date ASC`,
      [req.userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const createRecurring = async (req, res) => {
  const { category_id, title, amount, type, frequency, next_date } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO recurring_transactions
        (user_id, category_id, title, amount, type, frequency, next_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [req.userId, category_id, title, amount, type, frequency || 'monthly', next_date]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const updateRecurring = async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;
  try {
    const result = await pool.query(
      `UPDATE recurring_transactions SET is_active = $1
       WHERE id = $2 AND user_id = $3 RETURNING *`,
      [is_active, id, req.userId]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const deleteRecurring = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query(
      'DELETE FROM recurring_transactions WHERE id = $1 AND user_id = $2',
      [id, req.userId]
    );
    res.json({ message: 'Recurring transaction deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getRecurring, createRecurring, updateRecurring, deleteRecurring };