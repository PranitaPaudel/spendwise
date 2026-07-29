const pool   = require('../config/db');
const fs     = require('fs');
const { parseCSV }      = require('../services/csvService');
const { convertToNPR }  = require('../services/currencyService');

const importCSV = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }

  try {
    const transactions = await parseCSV(req.file.path);

    if (transactions.length === 0) {
      fs.unlinkSync(req.file.path);
      return res.status(400).json({ error: 'No valid transactions found in CSV' });
    }

    // Get user categories for matching
    const catResult = await pool.query(
      'SELECT id, name FROM categories WHERE user_id = $1', [req.userId]
    );
    const categories = catResult.rows;

    const findCategoryId = (suggestedName) => {
      const match = categories.find(c =>
        c.name.toLowerCase() === suggestedName.toLowerCase()
      );
      return match ? match.id : categories.find(c => c.name === 'Other Expense')?.id || null;
    };

    // Insert all transactions
    let inserted = 0;
    for (const txn of transactions) {
      const amountInNPR = await convertToNPR(txn.amount, txn.currency);
      const categoryId  = findCategoryId(txn.suggestedCategory);

      await pool.query(
        `INSERT INTO transactions
          (user_id, category_id, title, amount, type, currency, amount_in_npr, date, note, is_recurring)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, false)`,
        [req.userId, categoryId, txn.title, txn.amount, txn.type,
         txn.currency, amountInNPR, txn.date, txn.note]
      );
      inserted++;
    }

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      message: `Successfully imported ${inserted} transactions`,
      total:   transactions.length,
      inserted
    });

  } catch (err) {
    if (req.file?.path) fs.unlinkSync(req.file.path);
    console.error('CSV import error:', err.message);
    res.status(500).json({ error: 'Failed to import CSV' });
  }
};

module.exports = { importCSV };