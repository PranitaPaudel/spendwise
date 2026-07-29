const pool   = require('../config/db')
const bcrypt = require('bcryptjs')

// GET profile with stats
const getProfile = async (req, res) => {
  try {
    const [userRes, statsRes] = await Promise.all([
      pool.query(
        'SELECT id, name, email, currency, created_at FROM users WHERE id = $1',
        [req.userId]
      ),
      pool.query(`
        SELECT
          COUNT(*)                                                        AS total_transactions,
          SUM(CASE WHEN type='income'  THEN amount_in_npr ELSE 0 END)    AS total_income,
          SUM(CASE WHEN type='expense' THEN amount_in_npr ELSE 0 END)    AS total_expense,
          COUNT(DISTINCT EXTRACT(MONTH FROM date))                        AS active_months
        FROM transactions
        WHERE user_id = $1
      `, [req.userId])
    ])

    const user  = userRes.rows[0]
    const stats = statsRes.rows[0]

    res.json({
      ...user,
      stats: {
        totalTransactions: parseInt(stats.total_transactions || 0),
        totalIncome:       parseFloat(stats.total_income    || 0),
        totalExpense:      parseFloat(stats.total_expense   || 0),
        netSavings:        parseFloat(stats.total_income    || 0) - parseFloat(stats.total_expense || 0),
        activeMonths:      parseInt(stats.active_months     || 0)
      }
    })
  } catch (err) {
    console.error('Profile error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// UPDATE name and currency
const updateProfile = async (req, res) => {
  const { name, currency } = req.body

  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Name is required' })
  }
  if (!/^[A-Za-z][A-Za-z\s]*$/.test(name.trim())) {
    return res.status(400).json({ error: 'Name must start with a letter and contain only letters and spaces' })
  }

  try {
    const result = await pool.query(
      `UPDATE users SET name = $1, currency = $2 WHERE id = $3
       RETURNING id, name, email, currency, created_at`,
      [name.trim(), currency || 'NPR', req.userId]
    )
    res.json(result.rows[0])
  } catch (err) {
    console.error('Update profile error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// CHANGE password
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Both passwords are required' })
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters' })
  }
  if (!/[A-Z]/.test(newPassword)) {
    return res.status(400).json({ error: 'New password must contain at least one uppercase letter' })
  }
  if (!/[0-9]/.test(newPassword)) {
    return res.status(400).json({ error: 'New password must contain at least one number' })
  }
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword)) {
    return res.status(400).json({ error: 'New password must contain at least one special character' })
  }

  try {
    const result = await pool.query(
      'SELECT password FROM users WHERE id = $1',
      [req.userId]
    )
    const user = result.rows[0]

    const isMatch = await bcrypt.compare(currentPassword, user.password)
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect' })
    }

    const hashed = await bcrypt.hash(newPassword, 10)
    await pool.query(
      'UPDATE users SET password = $1 WHERE id = $2',
      [hashed, req.userId]
    )

    res.json({ message: 'Password changed successfully' })
  } catch (err) {
    console.error('Change password error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// DELETE account
const deleteAccount = async (req, res) => {
  const { password } = req.body
  if (!password) {
    return res.status(400).json({ error: 'Password is required to delete account' })
  }

  try {
    const result = await pool.query(
      'SELECT password FROM users WHERE id = $1',
      [req.userId]
    )
    const user = result.rows[0]

    const isMatch = await bcrypt.compare(password, user.password)
    if (!isMatch) {
      return res.status(400).json({ error: 'Incorrect password' })
    }

    await pool.query('DELETE FROM users WHERE id = $1', [req.userId])
    res.json({ message: 'Account deleted successfully' })
  } catch (err) {
    console.error('Delete account error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

module.exports = { getProfile, updateProfile, changePassword, deleteAccount }