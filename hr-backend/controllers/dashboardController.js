const db = require('../config/db');

exports.getDashboardStats = (req, res) => {

  const stats = {};

  db.query('SELECT COUNT(*) AS totalEmployees FROM employees', (err, empResult) => {

    if (err) return res.status(500).json({ message: 'Error' });

    stats.totalEmployees = empResult[0].totalEmployees;

    const today = new Date().toISOString().split('T')[0];

    db.query(
      'SELECT COUNT(*) AS presentToday FROM attendance WHERE date = ? AND status = "PRESENT"',
      [today],
      (err, attResult) => {

        if (err) return res.status(500).json({ message: 'Error' });

        stats.presentToday = attResult[0].presentToday;
        stats.absentToday = stats.totalEmployees - stats.presentToday;

        res.json(stats);
      }
    );

  });
  
};
// GET /api/admin/analytics
exports.getDashboardAnalytics = (req, res) => {
  const days = 7;

  // attendance present count per day for last 7 days
  const sql = `
    SELECT date, COUNT(*) AS present
    FROM attendance
    WHERE status='PRESENT' AND date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
    GROUP BY date
    ORDER BY date ASC
  `;

  db.query(sql, [days], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Database error' });

    // fill missing days with 0
    const map = {};
    rows.forEach(r => map[r.date.toISOString().split('T')[0]] = r.present);

    const series = [];
    for (let i = days; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      series.push({ date: key, present: map[key] || 0 });
    }

    // top 5 employees with most absences (simple: days without PRESENT in last 30 days)
    const topSql = `
      SELECT e.id, e.first_name, e.last_name,
             SUM(CASE WHEN a.status='PRESENT' THEN 0 ELSE 1 END) AS absent_count
      FROM employees e
      LEFT JOIN attendance a
        ON a.employee_id = e.id AND a.date >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
      GROUP BY e.id
      ORDER BY absent_count DESC
      LIMIT 5
    `;

    db.query(topSql, (err2, top) => {
      if (err2) return res.status(500).json({ message: 'Database error' });

      res.json({
        last7Days: series,
        topAbsences: top
      });
    });
  });
};
