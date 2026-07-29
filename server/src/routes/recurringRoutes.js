const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const {
  getRecurring, createRecurring, updateRecurring, deleteRecurring
} = require('../controllers/recurringController');

router.use(auth);
router.get('/',       getRecurring);
router.post('/',      createRecurring);
router.put('/:id',    updateRecurring);
router.delete('/:id', deleteRecurring);

module.exports = router;