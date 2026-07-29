const express = require('express')
const router  = express.Router()
const auth    = require('../middleware/auth')
const {
  getMyFamily, createFamily, inviteMember, acceptInvite,
  removeMember, transferAdmin, leaveFamily,
  getFamilyBudgets, createFamilyBudget, deleteFamilyBudget,
  getFamilyTransactions, createFamilyTransaction, deleteFamilyTransaction,
  getAllowances, setAllowance, cancelInvitation
} = require('../controllers/familyController')

router.use(auth)

// Family management
router.get('/',                    getMyFamily)
router.post('/',                   createFamily)
router.post('/invite',             inviteMember)
router.post('/accept/:token',      acceptInvite)
router.delete('/leave',            leaveFamily)
router.delete('/members/:userId',  removeMember)
router.put('/members/:userId/admin', transferAdmin)
router.delete('/invitations/:id',  cancelInvitation)

// Family budgets
router.get('/budgets',             getFamilyBudgets)
router.post('/budgets',            createFamilyBudget)
router.delete('/budgets/:id',      deleteFamilyBudget)

// Family transactions
router.get('/transactions',        getFamilyTransactions)
router.post('/transactions',       createFamilyTransaction)
router.delete('/transactions/:id', deleteFamilyTransaction)

// Allowances
router.get('/allowances',          getAllowances)
router.post('/allowances',         setAllowance)

module.exports = router