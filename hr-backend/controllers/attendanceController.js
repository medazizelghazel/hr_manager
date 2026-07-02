const db = require('../config/db');
const PDFDocument = require('pdfkit');

// Utils
const todayStr = () => new Date().toISOString().split('T')[0];
const nowTimeStr = () => new Date().toTimeString().slice(0, 8); // HH:MM:SS

const getEmployeeIdByUserId = (userId, cb) => {
  db.query('SELECT id FROM employees WHERE user_id = ?', [userId], (err, rows) => {
    if (err) return cb(err);
    if (!rows || rows.length === 0) return cb(null, null);
    return cb(null, rows[0].id);
  });
};

// ============================================================
// ADMIN JSON
// GET /api/attendance/admin?date=YYYY-MM-DD&status=PRESENT|ABSENT|ALL&search=...
// ============================================================
exports.getAdminAttendance = (req, res) => {
  const date = req.query.date || todayStr();
  const status = (req.query.status || 'ALL').toUpperCase();
  const search = (req.query.search || '').trim();
  const like = `%${search}%`;

  const totalSql = `
    SELECT COUNT(*) AS total
    FROM employees e
    JOIN users u ON e.user_id = u.id
    WHERE (e.first_name LIKE ? OR e.last_name LIKE ? OR u.email LIKE ? OR u.username LIKE ?)
  `;

  db.query(totalSql, [like, like, like, like], (err, totalRes) => {
    if (err) return res.status(500).json({ message: 'Database error (total)' });

    const total = totalRes[0].total;

    const presentSql = `
      SELECT 
        e.id, e.first_name, e.last_name, e.phone,
        u.email, u.username,
        a.check_in, a.check_out, a.status
      FROM attendance a
      JOIN employees e ON a.employee_id = e.id
      JOIN users u ON e.user_id = u.id
      WHERE a.date = ? AND a.status = 'PRESENT'
        AND (e.first_name LIKE ? OR e.last_name LIKE ? OR u.email LIKE ? OR u.username LIKE ?)
      ORDER BY e.id DESC
    `;

    db.query(presentSql, [date, like, like, like, like], (err2, presentList) => {
      if (err2) return res.status(500).json({ message: 'Database error (present)' });

      const absentSql = `
        SELECT 
          e.id, e.first_name, e.last_name, e.phone,
          u.email, u.username
        FROM employees e
        JOIN users u ON e.user_id = u.id
        WHERE e.id NOT IN (
          SELECT employee_id FROM attendance WHERE date = ? AND status = 'PRESENT'
        )
        AND (e.first_name LIKE ? OR e.last_name LIKE ? OR u.email LIKE ? OR u.username LIKE ?)
        ORDER BY e.id DESC
      `;

      db.query(absentSql, [date, like, like, like, like], (err3, absentList) => {
        if (err3) return res.status(500).json({ message: 'Database error (absent)' });

        const present = presentList.length;
        const absent = absentList.length;

        let rows = [];
        if (status === 'PRESENT') rows = presentList;
        else if (status === 'ABSENT') rows = absentList.map(a => ({ ...a, status: 'ABSENT', check_in: null, check_out: null }));
        else rows = [
          ...presentList,
          ...absentList.map(a => ({ ...a, status: 'ABSENT', check_in: null, check_out: null }))
        ];

        res.json({ date, search, status, total, present, absent, rows });
      });
    });
  });
};

// ============================================================
// ADMIN PDF
// GET /api/attendance/admin/pdf?date=...&status=...&search=...
// ============================================================
exports.exportAdminAttendancePdf = (req, res) => {
  const date = req.query.date || todayStr();
  const status = (req.query.status || 'ALL').toUpperCase();
  const search = (req.query.search || '').trim();
  const like = `%${search}%`;

  const presentSql = `
    SELECT 
      e.id, e.first_name, e.last_name, e.phone,
      u.email, u.username,
      a.check_in, a.check_out, a.status
    FROM attendance a
    JOIN employees e ON a.employee_id = e.id
    JOIN users u ON e.user_id = u.id
    WHERE a.date = ? AND a.status = 'PRESENT'
      AND (e.first_name LIKE ? OR e.last_name LIKE ? OR u.email LIKE ? OR u.username LIKE ?)
    ORDER BY e.id DESC
  `;

  const absentSql = `
    SELECT 
      e.id, e.first_name, e.last_name, e.phone,
      u.email, u.username
    FROM employees e
    JOIN users u ON e.user_id = u.id
    WHERE e.id NOT IN (
      SELECT employee_id FROM attendance WHERE date = ? AND status = 'PRESENT'
    )
    AND (e.first_name LIKE ? OR e.last_name LIKE ? OR u.email LIKE ? OR u.username LIKE ?)
    ORDER BY e.id DESC
  `;

  db.query(presentSql, [date, like, like, like, like], (err, presentList) => {
    if (err) return res.status(500).json({ message: 'Database error (present)' });

    db.query(absentSql, [date, like, like, like, like], (err2, absentList) => {
      if (err2) return res.status(500).json({ message: 'Database error (absent)' });

      let rows = [];
      if (status === 'PRESENT') rows = presentList;
      else if (status === 'ABSENT') rows = absentList.map(a => ({ ...a, status: 'ABSENT', check_in: null, check_out: null }));
      else rows = [
        ...presentList,
        ...absentList.map(a => ({ ...a, status: 'ABSENT', check_in: null, check_out: null }))
      ];

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="attendance_${date}.pdf"`);

      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      doc.pipe(res);

      doc.fontSize(18).text('Attendance Report', { align: 'center' });
      doc.moveDown(0.5);
      doc.fontSize(12).text(`Date: ${date}`);
      doc.text(`Status filter: ${status}`);
      doc.text(`Search: ${search || '-'}`);
      doc.moveDown(1);

      doc.fontSize(11).text('ID | Name | Email | Username | Status | Check-in | Check-out');
      doc.moveDown(0.3);
      doc.text('-----------------------------------------------------------------------');
      doc.moveDown(0.5);

      rows.forEach(r => {
        const name = `${r.first_name} ${r.last_name}`;
        const line = `${r.id} | ${name} | ${r.email || '-'} | ${r.username || '-'} | ${r.status} | ${r.check_in || '-'} | ${r.check_out || '-'}`;
        doc.text(line, { width: 520 });
      });

      doc.moveDown(1);
      doc.fontSize(10).text(`Generated at: ${new Date().toLocaleString()}`, { align: 'right' });
      doc.end();
    });
  });
};

// ============================================================
// EMPLOYEE
// ============================================================

// GET /api/attendance/me/today
exports.getMyToday = (req, res) => {
  const userId = req.user.id;
  const date = todayStr();

  getEmployeeIdByUserId(userId, (err, employeeId) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!employeeId) return res.status(404).json({ message: 'Employee profile not found' });

    db.query(
      'SELECT date, check_in, check_out, status FROM attendance WHERE employee_id = ? AND date = ?',
      [employeeId, date],
      (err2, rows) => {
        if (err2) return res.status(500).json({ message: 'Database error' });
        if (!rows || rows.length === 0) return res.json({ date, status: 'ABSENT', check_in: null, check_out: null });
        return res.json(rows[0]);
      }
    );
  });
};

// POST /api/attendance/check-in
exports.checkIn = (req, res) => {
  const userId = req.user.id;
  const date = todayStr();
  const nowTime = nowTimeStr();

  getEmployeeIdByUserId(userId, (err, employeeId) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!employeeId) return res.status(404).json({ message: 'Employee profile not found' });

    const sql = `
      INSERT INTO attendance (employee_id, date, check_in, check_out, status)
      VALUES (?, ?, ?, NULL, 'PRESENT')
      ON DUPLICATE KEY UPDATE
        check_in = IF(check_in IS NULL, VALUES(check_in), check_in),
        status = 'PRESENT'
    `;

    db.query(sql, [employeeId, date, nowTime], (err2) => {
      if (err2) return res.status(500).json({ message: 'Check-in failed' });
      return res.json({ message: 'Checked in', date, check_in: nowTime });
    });
  });
};

// POST /api/attendance/check-out
exports.checkOut = (req, res) => {
  const userId = req.user.id;
  const date = todayStr();
  const nowTime = nowTimeStr();

  getEmployeeIdByUserId(userId, (err, employeeId) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!employeeId) return res.status(404).json({ message: 'Employee profile not found' });

    const sql = `
      UPDATE attendance
      SET check_out = ?
      WHERE employee_id = ? AND date = ?
        AND status = 'PRESENT'
        AND check_in IS NOT NULL
        AND check_out IS NULL
    `;

    db.query(sql, [nowTime, employeeId, date], (err2, result) => {
      if (err2) return res.status(500).json({ message: 'Check-out failed' });
      if (!result || result.affectedRows === 0) {
        return res.status(400).json({ message: 'Cannot check-out before check-in (or already checked out)' });
      }
      return res.json({ message: 'Checked out', date, check_out: nowTime });
    });
  });
};

// GET /api/attendance/me?from=YYYY-MM-DD&to=YYYY-MM-DD
exports.getMyHistory = (req, res) => {
  const userId = req.user.id;
  const from = req.query.from;
  const to = req.query.to;

  if (!from || !to) {
    return res.status(400).json({ message: 'from and to are required (YYYY-MM-DD)' });
  }

  getEmployeeIdByUserId(userId, (err, employeeId) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    if (!employeeId) return res.status(404).json({ message: 'Employee profile not found' });

    const sql = `
      SELECT date, check_in, check_out, status
      FROM attendance
      WHERE employee_id = ? AND date BETWEEN ? AND ?
      ORDER BY date DESC
    `;

    db.query(sql, [employeeId, from, to], (err2, rows) => {
      if (err2) return res.status(500).json({ message: 'Database error' });
      return res.json(rows);
    });
  });
};