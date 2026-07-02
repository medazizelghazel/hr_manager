const express = require('express');
const router = express.Router();

const attendanceController = require('../controllers/attendanceController');
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');

// ADMIN
router.get('/admin', verifyToken, verifyRole('ADMIN'), attendanceController.getAdminAttendance);
router.get('/admin/pdf', verifyToken, verifyRole('ADMIN'), attendanceController.exportAdminAttendancePdf);

// EMPLOYEE
router.get('/me/today', verifyToken, verifyRole('EMPLOYEE'), attendanceController.getMyToday);
router.post('/check-in', verifyToken, verifyRole('EMPLOYEE'), attendanceController.checkIn);
router.post('/check-out', verifyToken, verifyRole('EMPLOYEE'), attendanceController.checkOut);
router.get('/me', verifyToken, verifyRole('EMPLOYEE'), attendanceController.getMyHistory);

module.exports = router;