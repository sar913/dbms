const express = require('express');
const router = express.Router();
const { getBookingItems, createBookingItem } = require('../controllers/bookingItemController');

router.get('/:bookingId', getBookingItems);
router.post('/', createBookingItem);

module.exports = router;
