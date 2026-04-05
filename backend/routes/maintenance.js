const express = require('express');
const router = express.Router();
const { getMaintenance, createMaintenance, deleteMaintenance } = require('../controllers/maintenanceController');

router.get('/', getMaintenance);
router.post('/', createMaintenance);
router.delete('/:id', deleteMaintenance);

module.exports = router;
