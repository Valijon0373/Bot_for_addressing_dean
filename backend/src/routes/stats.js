import express from 'express';
import { query, getOne } from '../db/database.js';
import { verifyToken } from './auth.js';

const router = express.Router();

router.get('/', verifyToken, async (req, res) => {
  try {
    const isDean = req.admin?.role === 'dean' && req.admin?.faculty_key;
    const whereClause = isDean ? 'WHERE category_key = ?' : '';
    const params = isDean ? [req.admin.faculty_key] : [];

    const totalRow = await getOne(`SELECT COUNT(*) as total FROM appeals ${whereClause}`, params);
    const total = totalRow?.total || 0;

    const statusCounts = await query(
      `SELECT status, COUNT(*) as count FROM appeals ${whereClause} GROUP BY status`,
      params
    );

    const categoryCounts = await query(
      `SELECT category_key, MAX(category) as category, COUNT(*) as count FROM appeals ${whereClause} GROUP BY category_key`,
      params
    );

    const languageCounts = await query(
      `SELECT language, COUNT(*) as count FROM appeals ${whereClause} GROUP BY language`,
      params
    );

    const recentAppeals = await query(
      `SELECT id, tracking_id, category, category_key, faculty, dean, group_name, status, phone_number, created_at
       FROM appeals ${whereClause}
       ORDER BY created_at DESC
       LIMIT 5`,
      params
    );

    res.json({
      success: true,
      data: {
        total,
        byStatus: statusCounts,
        byCategory: categoryCounts,
        byLanguage: languageCounts,
        recent: recentAppeals
      }
    });
  } catch (err) {
    console.error('Error fetching statistics:', err);
    res.status(500).json({ error: 'Failed to fetch statistics' });
  }
});

export default router;
