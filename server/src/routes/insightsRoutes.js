const express = require('express')
const router  = express.Router()
const auth    = require('../middleware/auth')
const {
  getPredictions, getRecommendations,
  getAnomalies,   markAnomalyRead
} = require('../controllers/insightsController')

router.use(auth)
router.get('/predictions',        getPredictions)
router.get('/recommendations',    getRecommendations)
router.get('/anomalies',          getAnomalies)
router.put('/anomalies/:id/read', markAnomalyRead)

module.exports = router