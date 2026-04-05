const express = require('express');
const router = express.Router();
const { getReportStats } = require('../controllers/reportController');

router.get('/', getReportStats);

module.exports = router;
