/**
 * Rule-based Budget Optimization Engine
 * 
 * Analyzes spending patterns against budget limits and 3-month averages
 * Generates natural-language recommendations
 */

const generateRecommendations = (categoryData) => {
  const recommendations = []

  for (const cat of categoryData) {
    const {
      name, actual, budget, average3Month, type
    } = cat

    if (type === 'income') continue // skip income categories

    // Rule 1: Over budget
    if (budget && actual > budget) {
      const overage    = actual - budget
      const overagePct = Math.round((overage / budget) * 100)
      recommendations.push({
        category: name,
        severity: overagePct > 50 ? 'high' : 'medium',
        type:     'over_budget',
        message:  `You exceeded your ${name} budget by NPR ${overage.toLocaleString()} (${overagePct}% over). Consider reducing spending in this category.`,
        saving:   Math.round(overage)
      })
    }

    // Rule 2: Spending spike vs 3-month average
    if (average3Month && average3Month > 0) {
      const spikePct = Math.round(((actual - average3Month) / average3Month) * 100)
      if (spikePct > 30 && actual > average3Month) {
        recommendations.push({
          category: name,
          severity: spikePct > 60 ? 'high' : 'medium',
          type:     'spending_spike',
          message:  `Your ${name} spending is ${spikePct}% above your 3-month average of NPR ${Math.round(average3Month).toLocaleString()}. This month you spent NPR ${Math.round(actual).toLocaleString()}.`,
          saving:   Math.round(actual - average3Month)
        })
      }
    }

    // Rule 3: No budget set — suggest one
    if (!budget && actual > 0) {
      const suggested = Math.round(actual * 0.9) // suggest 10% reduction
      recommendations.push({
        category: name,
        severity: 'low',
        type:     'no_budget',
        message:  `You have no budget set for ${name}. Based on your spending of NPR ${Math.round(actual).toLocaleString()}, we suggest setting a budget of NPR ${suggested.toLocaleString()}.`,
        saving:   Math.round(actual - suggested)
      })
    }

    // Rule 4: Well within budget — positive reinforcement
    if (budget && actual < budget * 0.7 && actual > 0) {
      const saved = budget - actual
      recommendations.push({
        category: name,
        severity: 'positive',
        type:     'under_budget',
        message:  `Great job! You are NPR ${Math.round(saved).toLocaleString()} under your ${name} budget this month.`,
        saving:   0
      })
    }
  }

  // Sort: high severity first, then medium, then positive
  const order = { high: 0, medium: 1, low: 2, positive: 3 }
  recommendations.sort((a, b) => order[a.severity] - order[b.severity])

  return recommendations
}

const calculatePotentialSavings = (recommendations) =>
  recommendations
    .filter(r => r.severity !== 'positive')
    .reduce((sum, r) => sum + (r.saving || 0), 0)

module.exports = { generateRecommendations, calculatePotentialSavings }