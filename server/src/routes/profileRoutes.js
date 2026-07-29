const express = require('express')
const router  = express.Router()
const auth    = require('../middleware/auth')
const {
  getProfile, updateProfile, changePassword, deleteAccount
} = require('../controllers/profileController')

router.use(auth)
router.get('/',                getProfile)
router.put('/',                updateProfile)
router.put('/change-password', changePassword)
router.delete('/',             deleteAccount)

module.exports = router