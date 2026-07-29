const express = require('express');
const router  = express.Router();
const auth    = require('../middleware/auth');
const { getRates, syncRates } = require('../controllers/currencyController');

router.use(auth);
router.get('/',     getRates);
router.post('/sync', syncRates);

module.exports = router;