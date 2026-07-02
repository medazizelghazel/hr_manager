const db = require('../config/db');
const bcrypt = require('bcryptjs');
const PDFDocument = require('pdfkit');

// GET ALL EMPLOYEES
exports.getAllEmployees = (req, res) => {
  const sql = `
    SELECT 
      e.id,
      e.first_name,
      e.last_name,
      e.phone,
      u.email,
      u.username
    FROM employees e
    JOIN users u ON e.user_id = u.id
  `;

  db.query(sql, (err, results) => {
    if (err) return res.status(500).json({ message: 'Database error' });
    res.json(results);
  });
};

// CREATE EMPLOYEE
exports.createEmployee = async (req, res) => {
  const { first_name, last_name, phone, username, email, password } = req.body;

  if (!first_name || !last_name || !username || !email || !password) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    const hashedPassword = await bcrypt.hash(password, 10);

    const userSql = `
      INSERT INTO users (username, email, password, role)
      VALUES (?, ?, ?, 'EMPLOYEE')
    `;

    db.query(userSql, [username, email, hashedPassword], (err, userResult) => {
      if (err) return res.status(500).json({ message: 'User creation failed' });

      const userId = userResult.insertId;

      const employeeSql = `
        INSERT INTO employees (first_name, last_name, phone, user_id)
        VALUES (?, ?, ?, ?)
      `;

      db.query(employeeSql, [first_name, last_name, phone, userId], (err2) => {
        if (err2) return res.status(500).json({ message: 'Employee creation failed' });
        res.status(201).json({ message: 'Employee created successfully' });
      });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE EMPLOYEE
exports.deleteEmployee = (req, res) => {
  const { id } = req.params;

  const sql = `DELETE FROM employees WHERE id = ?`;

  db.query(sql, [id], (err) => {
    if (err) return res.status(500).json({ message: 'Delete failed' });
    res.json({ message: 'Employee deleted successfully' });
  });
};

// ============================================================
// PDF - GET /api/employees/:id/pdf?month=YYYY-MM
// Admin can export any employee; employee can export only self
// ============================================================
exports.exportEmployeePdf = (req, res) => {
  const employeeId = Number(req.params.id);
  if (!employeeId) return res.status(400).json({ message: 'Invalid employee id' });

  const profileSql = `
    SELECT 
      e.id, e.first_name, e.last_name, e.phone, e.user_id,
      u.email, u.username, u.role
    FROM employees e
    JOIN users u ON e.user_id = u.id
    WHERE e.id = ?
    LIMIT 1
  `;

  db.query(profileSql, [employeeId], (err, rows) => {
    if (err) return res.status(500).json({ message: 'Database error (profile)' });
    if (!rows || rows.length === 0) return res.status(404).json({ message: 'Employee not found' });

    const emp = rows[0];

    const requester = req.user; // {id, role}
    const isAdmin = requester.role === 'ADMIN';
    const isOwner = requester.role === 'EMPLOYEE' && requester.id === emp.user_id;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const month = (req.query.month || new Date().toISOString().slice(0, 7)); // YYYY-MM
    const [y, m] = month.split('-').map(Number);
    if (!y || !m) return res.status(400).json({ message: 'Invalid month. Use YYYY-MM' });

    const from = `${y}-${String(m).padStart(2, '0')}-01`;
    const lastDay = new Date(y, m, 0).getDate();
    const to = `${y}-${String(m).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

    const summarySql = `
      SELECT 
        SUM(CASE WHEN status='PRESENT' THEN 1 ELSE 0 END) AS presentDays
      FROM attendance
      WHERE employee_id = ? AND date BETWEEN ? AND ?
    `;

    db.query(summarySql, [employeeId, from, to], (err2, sumRows) => {
      if (err2) return res.status(500).json({ message: 'Database error (summary)' });

      const presentDays = Number(sumRows?.[0]?.presentDays || 0);
      const daysInMonth = lastDay;
      const absentDays = Math.max(0, daysInMonth - presentDays);
      const rate = daysInMonth > 0 ? Math.round((presentDays / daysInMonth) * 100) : 0;

      const detailsSql = `
        SELECT date, check_in, check_out, status
        FROM attendance
        WHERE employee_id = ? AND date BETWEEN ? AND ?
        ORDER BY date ASC
      `;

      db.query(detailsSql, [employeeId, from, to], (err3, details) => {
        if (err3) return res.status(500).json({ message: 'Database error (details)' });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
          'Content-Disposition',
          `attachment; filename="employee_${emp.id}_${month}.pdf"`
        );

        const doc = new PDFDocument({ margin: 40, size: 'A4' });
        doc.pipe(res);

        doc.fontSize(18).text('Employee Profile Report', { align: 'center' });
        doc.moveDown(0.5);
        doc.fontSize(12).text(`Month: ${month}`);
        doc.moveDown(1);

        doc.fontSize(12).text('Employee Information', { underline: true });
        doc.moveDown(0.4);
        doc.text(`ID: ${emp.id}`);
        doc.text(`Name: ${emp.first_name} ${emp.last_name}`);
        doc.text(`Phone: ${emp.phone || '-'}`);
        doc.text(`Email: ${emp.email}`);
        doc.text(`Username: ${emp.username}`);
        doc.text(`Role: ${emp.role}`);
        doc.moveDown(1);

        doc.fontSize(12).text('Attendance Summary', { underline: true });
        doc.moveDown(0.4);
        doc.text(`Present days: ${presentDays}`);
        doc.text(`Absent days: ${absentDays}`);
        doc.text(`Presence rate: ${rate}%`);
        doc.moveDown(1);

        doc.fontSize(12).text('Attendance Details', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(10).text('Date | Status | Check-in | Check-out');
        doc.text('---------------------------------------------');
        doc.moveDown(0.3);

        if (!details || details.length === 0) {
          doc.text('No attendance records for this month.');
        } else {
          details.forEach(r => {
            const line = `${r.date} | ${r.status} | ${r.check_in || '-'} | ${r.check_out || '-'}`;
            doc.text(line);
          });
        }

        doc.moveDown(1);
        doc.fontSize(9).text(`Generated at: ${new Date().toLocaleString()}`, { align: 'right' });

        doc.end();
      });
    });
  });
};