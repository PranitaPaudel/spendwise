const express  = require('express');
const router   = express.Router();
const multer   = require('multer');
const auth     = require('../middleware/auth');
const { importCSV } = require('../controllers/csvController');

const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'text/csv' ||
        file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

router.use(auth);
router.post('/import', upload.single('file'), importCSV);

module.exports = router;