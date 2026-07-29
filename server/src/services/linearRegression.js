/**
 * Linear Regression using Ordinary Least Squares (OLS)
 * Predicts future monthly spending per category
 * 
 * Formula: y = mx + c
 * m (slope)     = Σ((x - x̄)(y - ȳ)) / Σ((x - x̄)²)
 * c (intercept) = ȳ - m * x̄
 */

const calculateOLS = (dataPoints) => {
  const n = dataPoints.length

  if (n < 2) return null // need at least 2 data points

  const avgX = dataPoints.reduce((sum, d) => sum + d.x, 0) / n
  const avgY = dataPoints.reduce((sum, d) => sum + d.y, 0) / n

  const numerator   = dataPoints.reduce((sum, d) => sum + (d.x - avgX) * (d.y - avgY), 0)
  const denominator = dataPoints.reduce((sum, d) => sum + Math.pow(d.x - avgX, 2), 0)

  if (denominator === 0) return null // all x values are same — can't fit line

  const m = numerator / denominator
  const c = avgY - m * avgX

  // R² score — measures how well the line fits the data (0 to 1, higher is better)
  const predictions  = dataPoints.map(d => m * d.x + c)
  const ssTot = dataPoints.reduce((sum, d) => sum + Math.pow(d.y - avgY, 2), 0)
  const ssRes = dataPoints.reduce((sum, d, i) => sum + Math.pow(d.y - predictions[i], 2), 0)
  const rSquared = ssTot === 0 ? 1 : 1 - ssRes / ssTot

  return { m, c, rSquared }
}

const predictNextMonths = (dataPoints, monthsAhead = 3) => {
  const model = calculateOLS(dataPoints)
  if (!model) return null

  const { m, c, rSquared } = model
  const lastX = Math.max(...dataPoints.map(d => d.x))

  const predictions = []
  for (let i = 1; i <= monthsAhead; i++) {
    const x         = lastX + i
    const predicted = Math.max(0, Math.round(m * x + c)) // never predict negative spending
    predictions.push({ monthIndex: x, predicted })
  }

  return { predictions, slope: m, intercept: c, rSquared: Math.round(rSquared * 100) / 100 }
}

module.exports = { calculateOLS, predictNextMonths }