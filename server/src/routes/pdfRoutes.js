const express = require('express')
const router  = express.Router()
const jwt     = require('jsonwebtoken')
const { generateReport } = require('../controllers/pdfController')

// Special auth that accepts token from query param for file downloads
const pdfAuth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1] || req.query.token
  if (!token) return res.status(401).json({ error: 'No token' })
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    req.userId    = decoded.userId
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}

router.get('/report', pdfAuth, generateReport)

module.exports = router