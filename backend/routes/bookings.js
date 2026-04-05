const express = require('express');
const router = express.Router();
const { getBookings, createBooking, checkSlot, cancelBooking, deleteBooking } = require('../controllers/bookingController');

router.get('/', getBookings);
router.post('/', createBooking);
router.get('/check-slot', checkSlot);
router.patch('/:id/cancel', cancelBooking);
router.delete('/:id', deleteBooking);

module.exports = router;
