const pool = require('../config/db');

// GET all categories for logged in user
const getCategories = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM categories
       WHERE user_id = $1
       ORDER BY type, name`,
      [req.userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// CREATE a new category
const createCategory = async (req, res) => {
  const { name, type, color, icon } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO categories (user_id, name, type, color, icon)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [req.userId, name, type, color || '#4CAF50', icon || 'other']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

// DELETE a category
const deleteCategory = async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query(
      'DELETE FROM categories WHERE id = $1 AND user_id = $2',
      [id, req.userId]
    );
    res.json({ message: 'Category deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

module.exports = { getCategories, createCategory, deleteCategory };