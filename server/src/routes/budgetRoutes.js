const express = require('express')
const router  = express.Router()
const auth    = require('../middleware/auth')
const { getBudgets, upsertBudget, deleteBudget } = require('../controllers/budgetController')

router.use(auth)
router.get('/',     getBudgets)
router.post('/',    upsertBudget)
router.delete('/:id', deleteBudget)

module.exports = router