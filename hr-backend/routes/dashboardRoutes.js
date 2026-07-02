const dashboardController = require('./controllers/dashboardController');
const { verifyToken, verifyRole } = require('./middleware/authMiddleware');

app.get(
  '/api/admin/dashboard',
  verifyToken,
  verifyRole('ADMIN'),
  dashboardController.getDashboardStats
);