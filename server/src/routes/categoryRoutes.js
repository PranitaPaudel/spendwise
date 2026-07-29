const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const {
  getCategories, createCategory, deleteCategory
} = require('../controllers/categoryController');

router.use(auth); // all category routes require login

router.get('/', getCategories);
router.post('/', createCategory);
router.delete('/:id', deleteCategory);

module.exports = router;