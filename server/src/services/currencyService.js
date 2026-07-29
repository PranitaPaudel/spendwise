const pool = require('../config/db');
const axios = require('axios');

const SUPPORTED_CURRENCIES = ['USD', 'INR'];

const syncCurrencyRates = async () => {
  try {
    console.log('Syncing currency rates...');
    const res = await axios.get(
      'https://api.exchangerate-api.com/v4/latest/NPR'
    );
    const rates = res.data.rates;

    for (const curr of SUPPORTED_CURRENCIES) {
      if (rates[curr]) {
        const nprPerUnit = 1 / rates[curr];
        await pool.query(
          `INSERT INTO currency_rates (from_curr, to_curr, rate)
           VALUES ($1, 'NPR', $2)
           ON CONFLICT (from_curr, to_curr)
           DO UPDATE SET rate = $2, updated_at = NOW()`,
          [curr, nprPerUnit]
        );
        console.log(`Updated ${curr} → NPR: ${nprPerUnit.toFixed(4)}`);
      }
    }
    console.log('Currency rates synced!');
  } catch (err) {
    console.error('Currency sync error:', err.message);
  }
};

const convertToNPR = async (amount, currency) => {
  if (currency === 'NPR') return amount;
  try {
    const result = await pool.query(
      'SELECT rate FROM currency_rates WHERE from_curr = $1 AND to_curr = $2',
      [currency, 'NPR']
    );
    if (result.rows.length === 0) return amount;
    return parseFloat((amount * result.rows[0].rate).toFixed(2));
  } catch (err) {
    console.error('Conversion error:', err.message);
    return amount;
  }
};

module.exports = { syncCurrencyRates, convertToNPR };