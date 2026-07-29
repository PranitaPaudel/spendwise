const fs = require('fs');
const csv = require('csv-parser');

const CATEGORY_KEYWORDS = {
  'Food & Dining':   ['food', 'lunch', 'dinner', 'breakfast', 'restaurant', 'cafe', 'coffee', 'snack', 'thamel', 'bhoj', 'khaja', 'pizza', 'burger', 'grocery', 'supermarket', 'bhat', 'dal'],
  'Transport':       ['bus', 'taxi', 'uber', 'pathao', 'fuel', 'petrol', 'fare', 'transport', 'vehicle', 'bike', 'auto'],
  'Shopping':        ['shop', 'mall', 'daraz', 'amazon', 'purchase', 'store', 'market', 'buy', 'clothes', 'fashion'],
  'Entertainment':   ['movie', 'cinema', 'netflix', 'youtube', 'game', 'concert', 'show', 'ticket', 'spotify'],
  'Health':          ['hospital', 'clinic', 'medicine', 'pharmacy', 'doctor', 'health', 'medical', 'lab', 'test'],
  'Education':       ['school', 'college', 'university', 'book', 'course', 'tuition', 'fee', 'study', 'exam'],
  'Utilities':       ['electricity', 'water', 'internet', 'wifi', 'phone', 'recharge', 'bill', 'rent', 'nea', 'ntc', 'ncell'],
  'Salary':          ['salary', 'wages', 'income', 'payment received', 'deposit'],
  'Freelance':       ['freelance', 'project payment', 'client', 'upwork', 'fiverr'],
};

const guessCategory = (description) => {
  if (!description) return 'Other Expense';
  const lower = description.toLowerCase();
  for (const [category, keywords] of Object.entries(CATEGORY_KEYWORDS)) {
    if (keywords.some(k => lower.includes(k))) return category;
  }
  return 'Other Expense';
};

const parseCSV = (filePath) => {
  return new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv())
      .on('data', (row) => {
        const keys = Object.keys(row).map(k => k.toLowerCase().trim());
        const vals = Object.values(row);
        const get  = (names) => {
          for (const name of names) {
            const idx = keys.findIndex(k => k.includes(name));
            if (idx !== -1) return vals[idx]?.toString().trim() || '';
          }
          return '';
        };

        const dateStr   = get(['date']);
        const desc      = get(['description', 'narration', 'particular', 'details', 'remarks']);
        const amountStr = get(['amount', 'debit', 'credit', 'transaction']);
        const typeStr   = get(['type', 'dr/cr', 'transaction type']);

        if (!dateStr || !amountStr) return;

        const amount = parseFloat(amountStr.replace(/[^0-9.]/g, ''));
        if (isNaN(amount) || amount <= 0) return;

        const type = typeStr.toLowerCase().includes('cr') ||
                     typeStr.toLowerCase().includes('credit') ||
                     typeStr.toLowerCase().includes('income')
                     ? 'income' : 'expense';

        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return;

        results.push({
          title:         desc || 'Imported transaction',
          amount,
          type,
          date:          date.toISOString().split('T')[0],
          currency:      'NPR',
          suggestedCategory: guessCategory(desc),
          note:          'Imported from CSV'
        });
      })
      .on('end', () => resolve(results))
      .on('error', reject);
  });
};

module.exports = { parseCSV, guessCategory };