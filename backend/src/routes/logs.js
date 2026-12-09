import express from 'express';
import { query } from '../db/database.js';
import { verifyToken } from './auth.js';

const router = express.Router();

// GET /api/logs - list activity logs (scoped to dean's faculty when logged in as dean)
router.get('/', verifyToken, async (req, res) => {
  try {
    const { faculty_key, action, search } = req.query;

    let sql = 'SELECT * FROM activity_logs WHERE 1=1';
    const params = [];

    if (req.admin?.role === 'dean' && req.admin?.faculty_key) {
      sql += ' AND faculty_key = ?';
      params.push(req.admin.faculty_key);
    } else if (faculty_key && faculty_key !== 'ALL') {
      sql += ' AND faculty_key = ?';
      params.push(faculty_key);
    }

    if (action && action !== 'ALL') {
      sql += ' AND action = ?';
      params.push(action);
    }

    if (search && search.trim()) {
      sql += ' AND (admin_username LIKE ? OR admin_name LIKE ? OR details LIKE ? OR target_tracking_id LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY created_at DESC LIMIT 200';

    const logs = await query(sql, params);
    res.json({ success: true, count: logs.length, data: logs });
  } catch (err) {
    console.error('Error fetching activity logs:', err);
    res.status(500).json({ error: 'Loglarni yuklashda xatolik' });
  }
});

export default router;
