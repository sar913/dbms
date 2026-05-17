const express = require('express');
const router = express.Router();
const turfController = require('../controllers/turfController');

router.get('/settings', turfController.getSettings);
router.put('/settings', turfController.updateSettings);

module.exports = router;
