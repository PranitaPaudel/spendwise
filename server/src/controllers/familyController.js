const pool   = require('../config/db')
const crypto = require('crypto')
const { sendFamilyInvite } = require('../services/emailService')
// ── GET family info for current user ──────────────────────────
const getMyFamily = async (req, res) => {
  try {
    // Check if user is in a family
    const memberResult = await pool.query(`
      SELECT fm.*, f.name AS family_name, f.created_by, f.created_at AS family_created_at
      FROM family_members fm
      JOIN families f ON fm.family_id = f.id
      WHERE fm.user_id = $1 AND fm.status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0) {
      return res.json({ family: null })
    }

    const membership = memberResult.rows[0]
    const familyId   = membership.family_id

    // Get all members
    const membersResult = await pool.query(`
      SELECT fm.*, u.name, u.email, u.created_at AS user_created_at
      FROM family_members fm
      JOIN users u ON fm.user_id = u.id
      WHERE fm.family_id = $1
      ORDER BY fm.role DESC, fm.joined_at ASC
    `, [familyId])

    // Get pending invitations
    const inviteResult = await pool.query(`
      SELECT * FROM family_invitations
      WHERE family_id = $1 AND status = 'pending'
      ORDER BY created_at DESC
    `, [familyId])

    res.json({
      family: {
        id:         familyId,
        name:       membership.family_name,
        created_by: membership.created_by,
        created_at: membership.family_created_at,
        myRole:     membership.role,
      },
      members:     membersResult.rows,
      invitations: inviteResult.rows
    })
  } catch (err) {
    console.error('getMyFamily error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// ── CREATE a new family ────────────────────────────────────────
const createFamily = async (req, res) => {
  const { name } = req.body
  if (!name?.trim()) {
    return res.status(400).json({ error: 'Family name is required' })
  }

  try {
    // Check if user already in a family
    const existing = await pool.query(`
      SELECT id FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'You are already in a family group. Leave your current family first.' })
    }

    // Create family
    const familyResult = await pool.query(
      'INSERT INTO families (name, created_by) VALUES ($1, $2) RETURNING *',
      [name.trim(), req.userId]
    )
    const family = familyResult.rows[0]

    // Add creator as admin
    await pool.query(
      `INSERT INTO family_members (family_id, user_id, role, status)
       VALUES ($1, $2, 'admin', 'active')`,
      [family.id, req.userId]
    )

    res.status(201).json({ family })
  } catch (err) {
    console.error('createFamily error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// ── INVITE a member by email ───────────────────────────────────
const inviteMember = async (req, res) => {
  const { email } = req.body

  try {
    // Get user's family and check admin role
    const memberResult = await pool.query(`
      SELECT fm.family_id, fm.role FROM family_members fm
      WHERE fm.user_id = $1 AND fm.status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0) {
      return res.status(403).json({ error: 'You are not in a family group' })
    }

    const { family_id, role } = memberResult.rows[0]

    if (role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can invite members' })
    }

    // Check if email is already a member
    const alreadyMember = await pool.query(`
      SELECT fm.id FROM family_members fm
      JOIN users u ON fm.user_id = u.id
      WHERE fm.family_id = $1 AND u.email = $2 AND fm.status = 'active'
    `, [family_id, email.toLowerCase()])

    if (alreadyMember.rows.length > 0) {
      return res.status(400).json({ error: 'This person is already a member of your family' })
    }

    // Check for existing pending invite
    const existingInvite = await pool.query(`
      SELECT id FROM family_invitations
      WHERE family_id = $1 AND email = $2 AND status = 'pending'
    `, [family_id, email.toLowerCase()])

    if (existingInvite.rows.length > 0) {
      return res.status(400).json({ error: 'An invitation has already been sent to this email' })
    }

    // Generate invite token
    const token     = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days

    await pool.query(`
      INSERT INTO family_invitations (family_id, invited_by, email, token, expires_at)
      VALUES ($1, $2, $3, $4, $5)
    `, [family_id, req.userId, email.toLowerCase(), token, expiresAt])

    // Get family name and inviter name
    const infoResult = await pool.query(`
      SELECT f.name AS family_name, u.name AS inviter_name
      FROM families f, users u
      WHERE f.id = $1 AND u.id = $2
    `, [family_id, req.userId])

    const { family_name, inviter_name } = infoResult.rows[0]

    // Send invite email
    await sendFamilyInvite(email, inviter_name, family_name, token)

    res.json({ message: `Invitation sent to ${email}` })
  } catch (err) {
    console.error('inviteMember error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// ── ACCEPT invitation via token ────────────────────────────────
const acceptInvite = async (req, res) => {
  const { token } = req.params

  try {
    // Find valid invitation
    const inviteResult = await pool.query(`
      SELECT fi.*, f.name AS family_name
      FROM family_invitations fi
      JOIN families f ON fi.family_id = f.id
      WHERE fi.token = $1
        AND fi.status = 'pending'
        AND fi.expires_at > NOW()
    `, [token])

    if (inviteResult.rows.length === 0) {
      return res.status(400).json({ error: 'Invalid or expired invitation link' })
    }

    const invite = inviteResult.rows[0]

    // Check if user already in a family
    const existingMember = await pool.query(`
      SELECT id FROM family_members WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (existingMember.rows.length > 0) {
      return res.status(400).json({ error: 'You are already in a family group. Leave your current family first.' })
    }

    // Add user to family
    await pool.query(`
      INSERT INTO family_members (family_id, user_id, role, status)
      VALUES ($1, $2, 'member', 'active')
      ON CONFLICT (family_id, user_id) DO UPDATE SET status = 'active'
    `, [invite.family_id, req.userId])

    // Mark invite as accepted
    await pool.query(`
      UPDATE family_invitations SET status = 'accepted' WHERE token = $1
    `, [token])

    res.json({ message: `You have joined ${invite.family_name}!`, familyName: invite.family_name })
  } catch (err) {
    console.error('acceptInvite error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// ── REMOVE a member (admin only) ──────────────────────────────
const removeMember = async (req, res) => {
  const { userId } = req.params

  try {
    const memberResult = await pool.query(`
      SELECT family_id, role FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0 || memberResult.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can remove members' })
    }

    const { family_id } = memberResult.rows[0]

    if (parseInt(userId) === req.userId) {
      return res.status(400).json({ error: 'You cannot remove yourself. Transfer admin role first.' })
    }

    await pool.query(`
      DELETE FROM family_members
      WHERE family_id = $1 AND user_id = $2
    `, [family_id, userId])

    res.json({ message: 'Member removed successfully' })
  } catch (err) {
    console.error('removeMember error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// ── TRANSFER admin role ────────────────────────────────────────
const transferAdmin = async (req, res) => {
  const { userId } = req.params

  try {
    const memberResult = await pool.query(`
      SELECT family_id, role FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0 || memberResult.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can transfer the admin role' })
    }

    const { family_id } = memberResult.rows[0]

    // Make target user admin
    await pool.query(`
      UPDATE family_members SET role = 'admin'
      WHERE family_id = $1 AND user_id = $2
    `, [family_id, userId])

    // Demote current admin to member
    await pool.query(`
      UPDATE family_members SET role = 'member'
      WHERE family_id = $1 AND user_id = $2
    `, [family_id, req.userId])

    res.json({ message: 'Admin role transferred successfully' })
  } catch (err) {
    console.error('transferAdmin error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// ── LEAVE family ───────────────────────────────────────────────
const leaveFamily = async (req, res) => {
  try {
    const memberResult = await pool.query(`
      SELECT family_id, role FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0) {
      return res.status(400).json({ error: 'You are not in a family group' })
    }

    const { family_id, role } = memberResult.rows[0]

    if (role === 'admin') {
      // Check if there are other members
      const otherMembers = await pool.query(`
        SELECT id FROM family_members
        WHERE family_id = $1 AND user_id != $2 AND status = 'active'
      `, [family_id, req.userId])

      if (otherMembers.rows.length > 0) {
        return res.status(400).json({
          error: 'Transfer admin role to another member before leaving'
        })
      }

      // Last member — delete the family entirely
      await pool.query('DELETE FROM families WHERE id = $1', [family_id])
    } else {
      await pool.query(`
        DELETE FROM family_members WHERE family_id = $1 AND user_id = $2
      `, [family_id, req.userId])
    }

    res.json({ message: 'You have left the family group' })
  } catch (err) {
    console.error('leaveFamily error:', err.message)
    res.status(500).json({ error: 'Server error' })
  }
}

// ── FAMILY BUDGETS ─────────────────────────────────────────────
const getFamilyBudgets = async (req, res) => {
  const { month, year } = req.query
  const m = month || new Date().getMonth() + 1
  const y = year  || new Date().getFullYear()

  try {
    const memberResult = await pool.query(`
      SELECT family_id FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0) {
      return res.status(403).json({ error: 'Not in a family group' })
    }

    const { family_id } = memberResult.rows[0]

    const result = await pool.query(`
      SELECT fb.*,
        COALESCE((
          SELECT SUM(ft.amount)
          FROM family_transactions ft
          WHERE ft.budget_id = fb.id
            AND ft.type = 'expense'
        ), 0) AS spent
      FROM family_budgets fb
      WHERE fb.family_id = $1 AND fb.month = $2 AND fb.year = $3
      ORDER BY fb.name
    `, [family_id, m, y])

    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const createFamilyBudget = async (req, res) => {
  const { name, amount, month, year, color } = req.body

  try {
    const memberResult = await pool.query(`
      SELECT family_id, role FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0) {
      return res.status(403).json({ error: 'Not in a family group' })
    }

    const { family_id, role } = memberResult.rows[0]

    if (role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can create family budgets' })
    }

    const result = await pool.query(`
      INSERT INTO family_budgets (family_id, name, amount, month, year, color)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (family_id, name, month, year)
      DO UPDATE SET amount = $3, color = $6
      RETURNING *
    `, [family_id, name, amount, month, year, color || '#4CAF50'])

    res.status(201).json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const deleteFamilyBudget = async (req, res) => {
  const { id } = req.params
  try {
    const memberResult = await pool.query(`
      SELECT family_id, role FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0 || memberResult.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can delete budgets' })
    }

    await pool.query('DELETE FROM family_budgets WHERE id = $1', [id])
    res.json({ message: 'Budget deleted' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

// ── FAMILY TRANSACTIONS ────────────────────────────────────────
const getFamilyTransactions = async (req, res) => {
  const { month, year } = req.query
  const m = month || new Date().getMonth() + 1
  const y = year  || new Date().getFullYear()

  try {
    const memberResult = await pool.query(`
      SELECT family_id FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0) {
      return res.status(403).json({ error: 'Not in a family group' })
    }

    const { family_id } = memberResult.rows[0]

    const result = await pool.query(`
      SELECT ft.*, u.name AS added_by_name, fb.name AS budget_name, fb.color AS budget_color
      FROM family_transactions ft
      LEFT JOIN users u ON ft.added_by = u.id
      LEFT JOIN family_budgets fb ON ft.budget_id = fb.id
      WHERE ft.family_id = $1
        AND EXTRACT(MONTH FROM ft.date) = $2
        AND EXTRACT(YEAR  FROM ft.date) = $3
      ORDER BY ft.date DESC, ft.created_at DESC
    `, [family_id, m, y])

    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const createFamilyTransaction = async (req, res) => {
  const { budget_id, title, amount, type, date, note } = req.body

  try {
    const memberResult = await pool.query(`
      SELECT family_id FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0) {
      return res.status(403).json({ error: 'Not in a family group' })
    }

    const { family_id } = memberResult.rows[0]

    const result = await pool.query(`
      INSERT INTO family_transactions
        (family_id, budget_id, added_by, title, amount, type, date, note)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `, [family_id, budget_id || null, req.userId, title, amount, type, date, note || null])

    res.status(201).json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const deleteFamilyTransaction = async (req, res) => {
  const { id } = req.params
  try {
    const memberResult = await pool.query(`
      SELECT family_id, role FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0) {
      return res.status(403).json({ error: 'Not in a family group' })
    }

    const { family_id, role } = memberResult.rows[0]

    // Only admin or the person who added it can delete
    const txnResult = await pool.query(
      'SELECT added_by FROM family_transactions WHERE id = $1 AND family_id = $2',
      [id, family_id]
    )

    if (txnResult.rows.length === 0) {
      return res.status(404).json({ error: 'Transaction not found' })
    }

    if (role !== 'admin' && txnResult.rows[0].added_by !== req.userId) {
      return res.status(403).json({ error: 'You can only delete your own transactions' })
    }

    await pool.query('DELETE FROM family_transactions WHERE id = $1', [id])
    res.json({ message: 'Transaction deleted' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

// ── ALLOWANCES ─────────────────────────────────────────────────
const getAllowances = async (req, res) => {
  const { month, year } = req.query
  const m = month || new Date().getMonth() + 1
  const y = year  || new Date().getFullYear()

  try {
    const memberResult = await pool.query(`
      SELECT family_id FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0) {
      return res.status(403).json({ error: 'Not in a family group' })
    }

    const { family_id } = memberResult.rows[0]

    const result = await pool.query(`
      SELECT fa.*, u.name AS member_name, u.email AS member_email
      FROM family_allowances fa
      JOIN users u ON fa.user_id = u.id
      WHERE fa.family_id = $1 AND fa.month = $2 AND fa.year = $3
    `, [family_id, m, y])

    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

const setAllowance = async (req, res) => {
  const { user_id, amount, month, year } = req.body

  try {
    const memberResult = await pool.query(`
      SELECT family_id, role FROM family_members
      WHERE user_id = $1 AND status = 'active'
    `, [req.userId])

    if (memberResult.rows.length === 0 || memberResult.rows[0].role !== 'admin') {
      return res.status(403).json({ error: 'Only admins can set allowances' })
    }

    const { family_id } = memberResult.rows[0]

    const result = await pool.query(`
      INSERT INTO family_allowances (family_id, user_id, amount, month, year)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (family_id, user_id, month, year)
      DO UPDATE SET amount = $3
      RETURNING *
    `, [family_id, user_id, amount, month, year])

    res.status(201).json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

// ── CANCEL invitation ──────────────────────────────────────────
const cancelInvitation = async (req, res) => {
  const { id } = req.params
  try {
    await pool.query(
      'UPDATE family_invitations SET status = $1 WHERE id = $2',
      ['expired', id]
    )
    res.json({ message: 'Invitation cancelled' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
}

module.exports = {
  getMyFamily, createFamily, inviteMember, acceptInvite,
  removeMember, transferAdmin, leaveFamily,
  getFamilyBudgets, createFamilyBudget, deleteFamilyBudget,
  getFamilyTransactions, createFamilyTransaction, deleteFamilyTransaction,
  getAllowances, setAllowance, cancelInvitation
}