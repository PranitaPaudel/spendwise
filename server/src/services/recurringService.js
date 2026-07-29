const pool = require('../config/db');
const cron = require('node-cron');

const processRecurringTransactions = async () => {
  console.log('Processing recurring transactions...');
  try {
    const result = await pool.query(
      `SELECT * FROM recurring_transactions
       WHERE is_active = true AND next_date <= CURRENT_DATE`
    );

    for (const rec of result.rows) {
      await pool.query(
        `INSERT INTO transactions
          (user_id, category_id, title, amount, type, currency, amount_in_npr, date, note, is_recurring)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, true)`,
        [rec.user_id, rec.category_id, rec.title, rec.amount,
         rec.type, rec.currency || 'NPR', rec.amount, rec.next_date,
         'Auto-generated recurring transaction']
      );

      // Calculate next date based on frequency
      let nextDate = new Date(rec.next_date);
      if (rec.frequency === 'daily')   nextDate.setDate(nextDate.getDate() + 1);
      if (rec.frequency === 'weekly')  nextDate.setDate(nextDate.getDate() + 7);
      if (rec.frequency === 'monthly') nextDate.setMonth(nextDate.getMonth() + 1);
      if (rec.frequency === 'yearly')  nextDate.setFullYear(nextDate.getFullYear() + 1);

      await pool.query(
        'UPDATE recurring_transactions SET next_date = $1 WHERE id = $2',
        [nextDate.toISOString().split('T')[0], rec.id]
      );

      console.log(`Created recurring transaction: ${rec.title}`);
    }
  } catch (err) {
    console.error('Recurring transaction error:', err.message);
  }
};

const startRecurringScheduler = () => {
  // Run every day at midnight
  cron.schedule('0 0 * * *', processRecurringTransactions);
  console.log('Recurring transaction scheduler started');
};

module.exports = { startRecurringScheduler, processRecurringTransactions };