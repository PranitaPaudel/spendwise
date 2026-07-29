const pool = require('../config/db');
const { syncCurrencyRates } = require('../services/currencyService');

const getRates = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM currency_rates');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

const syncRates = async (req, res) => {
  try {
    await syncCurrencyRates();
    const result = await pool.query('SELECT * FROM currency_rates');
    res.json({ message: 'Rates synced', rates: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to sync rates' });
  }
};

module.exports = { getRates, syncRates };