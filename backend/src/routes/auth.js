import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getOne, run, logActivity } from '../db/database.js';

const router = express.Router();

export const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dean_appeal_secret_jwt_key_2026_key');
    req.admin = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
};

export const requireSuperAdmin = (req, res, next) => {
  if (req.admin?.role === 'dean') {
    return res.status(403).json({ error: 'Bu amal faqat bosh administrator uchun ruxsat etilgan' });
  }
  next();
};

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const admin = await getOne('SELECT * FROM admins WHERE username = ?', [username.trim()]);
    if (!admin) {
      return res.status(401).json({ error: "Foydalanuvchi nomi yoki parol noto'g'ri" });
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: "Foydalanuvchi nomi yoki parol noto'g'ri" });
    }

    const adminPayload = {
      id: admin.id,
      username: admin.username,
      name: admin.name,
      role: admin.role || 'superadmin',
      faculty_key: admin.faculty_key || null,
      faculty_name: admin.faculty_name || null
    };

    const token = jwt.sign(
      adminPayload,
      process.env.JWT_SECRET || 'dean_appeal_secret_jwt_key_2026_key',
      { expiresIn: '7d' }
    );

    await logActivity({
      admin: adminPayload,
      action: 'LOGIN',
      details: adminPayload.role === 'dean'
        ? `${adminPayload.faculty_name} dekani tizimga kirdi`
        : 'Super administrator tizimga kirdi',
      req
    });

    res.json({
      success: true,
      token,
      admin: adminPayload
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login' });
  }
});

router.get('/me', verifyToken, async (req, res) => {
  try {
    const admin = await getOne(
      'SELECT id, username, name, role, faculty_key, faculty_name FROM admins WHERE id = ?',
      [req.admin.id]
    );
    if (!admin) {
      return res.status(404).json({ error: 'Admin topilmadi' });
    }
    res.json({ admin });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load profile' });
  }
});

router.post('/change-password', verifyToken, async (req, res) => {
  const { oldPassword, newPassword } = req.body;

  if (!oldPassword || !newPassword) {
    return res.status(400).json({ error: 'Eski va yangi parollar kiritilishi shart' });
  }
  if (newPassword.length < 4) {
    return res.status(400).json({ error: "Yangi parol kamida 4 ta belgidan iborat bo'lishi kerak" });
  }

  try {
    const admin = await getOne('SELECT * FROM admins WHERE id = ?', [req.admin.id]);
    if (!admin) {
      return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    }

    const isMatch = await bcrypt.compare(oldPassword, admin.password_hash);
    if (!isMatch) {
      return res.status(400).json({ error: "Eski parol noto'g'ri" });
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await run('UPDATE admins SET password_hash = ? WHERE id = ?', [newHash, admin.id]);

    await logActivity({
      admin: req.admin,
      action: 'PASSWORD_CHANGED',
      details: `${admin.username} o'z parolini yangiladi`,
      req
    });

    res.json({ success: true, message: "Parol muvaffaqiyatli o'zgartirildi" });
  } catch (err) {
    console.error('Change password error:', err);
    res.status(500).json({ error: "Parolni o'zgartirishda xatolik" });
  }
});

export default router;
