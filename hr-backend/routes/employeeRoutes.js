const express = require('express');
const router = express.Router();

const { getAllEmployees, createEmployee, deleteEmployee, exportEmployeePdf } = require('../controllers/employeeController');
const { verifyToken, verifyRole } = require('../middleware/authMiddleware');

router.get('/', verifyToken, verifyRole('ADMIN'), getAllEmployees);
router.post('/', verifyToken, verifyRole('ADMIN'), createEmployee);
router.delete('/:id', verifyToken, verifyRole('ADMIN'), deleteEmployee);

router.get('/:id/pdf', verifyToken, exportEmployeePdf);

module.exports = router;