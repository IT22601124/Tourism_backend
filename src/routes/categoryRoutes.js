// src/routes/categoryRoutes.js (Fixed version)
const express = require('express');
const router = express.Router();
const CategoryController = require('../controller/categoryController');
const upload = require('../middleware/uploads');

router.get('/', CategoryController.getAllCategories);
router.post('/', upload.single('image'), CategoryController.createCategory);

router.get('/:category/stats', CategoryController.getCategoryStats);

module.exports = router;