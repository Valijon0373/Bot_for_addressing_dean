import express from 'express';
import bcrypt from 'bcryptjs';
import { query, getOne, run, logActivity } from '../db/database.js';
import { verifyToken, requireSuperAdmin } from './auth.js';

const router = express.Router();

// GET /api/deans - list all faculty dean accounts (superadmin only)
router.get('/', verifyToken, requireSuperAdmin, async (req, res) => {
  try {
    const deans = await query(
      "SELECT id, username, name, role, faculty_key, faculty_name, created_at FROM admins WHERE role = 'dean' ORDER BY id ASC"
    );
    res.json({ success: true, data: deans });
  } catch (err) {
    console.error('Error fetching deans:', err);
    res.status(500).json({ error: 'Dekanlar ro\'yxatini olishda xatolik' });
  }
});

// PUT /api/deans/:id - update a dean's login, name, or password (superadmin only)
router.put('/:id', verifyToken, requireSuperAdmin, async (req, res) => {
  const deanId = req.params.id;
  const { username, name, password } = req.body;

  if (!username || !username.trim()) {
    return res.status(400).json({ error: 'Login (username) kiritilishi shart' });
  }
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Dekan ismi kiritilishi shart' });
  }
  if (password && password.length < 4) {
    return res.status(400).json({ error: "Parol kamida 4 ta belgidan iborat bo'lishi kerak" });
  }

  try {
    const dean = await getOne("SELECT * FROM admins WHERE id = ? AND role = 'dean'", [deanId]);
    if (!dean) {
      return res.status(404).json({ error: 'Dekan hisobi topilmadi' });
    }

    const cleanUsername = username.trim();
    const cleanName = name.trim();

    const duplicate = await getOne(
      'SELECT id FROM admins WHERE username = ? AND id != ?',
      [cleanUsername, deanId]
    );
    if (duplicate) {
      return res.status(400).json({ error: 'Bu login allaqachon boshqa foydalanuvchiga biriktirilgan' });
    }

    if (password && password.trim()) {
      const hash = await bcrypt.hash(password.trim(), 10);
      await run(
        'UPDATE admins SET username = ?, name = ?, password_hash = ? WHERE id = ?',
        [cleanUsername, cleanName, hash, deanId]
      );
    } else {
      await run(
        'UPDATE admins SET username = ?, name = ? WHERE id = ?',
        [cleanUsername, cleanName, deanId]
      );
    }

    await logActivity({
      admin: req.admin,
      action: 'DEAN_UPDATED',
      details: `${dean.faculty_name} dekani (${cleanUsername}, ${cleanName})${password ? ' + paroli' : ''} yangilandi`,
      req
    });

    const updated = await getOne(
      'SELECT id, username, name, role, faculty_key, faculty_name, created_at FROM admins WHERE id = ?',
      [deanId]
    );

    res.json({ success: true, data: updated, message: "Dekan ma'lumotlari saqlandi" });
  } catch (err) {
    console.error('Error updating dean:', err);
    res.status(500).json({ error: "Dekan ma'lumotlarini saqlashda xatolik" });
  }
});

export default router;
