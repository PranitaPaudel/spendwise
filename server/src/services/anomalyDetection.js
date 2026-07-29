/**
 * Z-score based Anomaly Detection
 * 
 * Z-score = (value - mean) / standardDeviation
 * 
 * If Z-score > threshold (2.5), the transaction is anomalous
 * This means the spending is 2.5 standard deviations above normal
 * which statistically occurs less than 1.24% of the time
 */

const Z_SCORE_THRESHOLD = 2.5

const calculateMean = (values) =>
  values.reduce((sum, v) => sum + v, 0) / values.length

const calculateStdDev = (values, mean) => {
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length
  return Math.sqrt(variance)
}

const calculateZScore = (value, mean, stdDev) => {
  if (stdDev === 0) return 0
  return (value - mean) / stdDev
}

const detectAnomaly = (newAmount, historicalAmounts) => {
  // Need at least 3 historical data points for meaningful detection
  if (!historicalAmounts || historicalAmounts.length < 3) {
    return { isAnomaly: false, zScore: 0, reason: 'insufficient_data' }
  }

  const mean   = calculateMean(historicalAmounts)
  const stdDev = calculateStdDev(historicalAmounts, mean)
  const zScore = calculateZScore(newAmount, mean, stdDev)

  const isAnomaly = zScore > Z_SCORE_THRESHOLD

  return {
    isAnomaly,
    zScore:    Math.round(zScore * 100) / 100,
    mean:      Math.round(mean),
    stdDev:    Math.round(stdDev),
    threshold: Z_SCORE_THRESHOLD,
    message:   isAnomaly
      ? `Spending is ${zScore.toFixed(1)} standard deviations above your average of NPR ${Math.round(mean).toLocaleString()}`
      : null
  }
}

module.exports = { detectAnomaly, calculateZScore, calculateMean, calculateStdDev }