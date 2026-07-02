const express = require('express');
const cors = require('cors');
const employeeRoutes = require('./routes/employeeRoutes');
const dashboardController = require('./controllers/dashboardController');
const { verifyToken, verifyRole } = require('./middleware/authMiddleware');
const attendanceRoutes = require('./routes/attendanceRoutes');


require('dotenv').config();

const db = require('./config/db');

const app = express();

// Middlewares
app.use(cors({
  origin: 'http://localhost:4200',
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(express.json());
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance', attendanceRoutes);
// Disable ETag (prevents 304 Not Modified)
app.disable('etag');

app.get(
  '/api/admin/analytics',
  verifyToken,
  verifyRole('ADMIN'),
  dashboardController.getDashboardAnalytics
);


// Disable caching for API responses
app.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});
// Test Route
app.get('/', (req, res) => {
    res.json({
        message: 'HR Backend Running',
        status: 'OK'
    });
});
// authRouts    
const authRoutes = require('./routes/authRoutes');
app.use('/api/auth', authRoutes);
app.get(
  '/api/admin/dashboard',
  verifyToken,
  verifyRole('ADMIN'),
  dashboardController.getDashboardStats
);
// Test DB Connection Route
app.get('/test-db', (req, res) => {
    db.query('SELECT 1', (err, result) => {
        if (err) {
            return res.status(500).json({
                message: 'Database connection failed',
                error: err
            });
        }
        res.json({
            message: 'Database connected successfully'
        });
    });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});