const express = require('express');
const { ObjectId } = require('mongodb');
const { getDb } = require('../db');
const { HttpError, asyncHandler } = require('../http');
const {
  COOKIE_NAME,
  verifyPassword,
  signUser,
  cookieOptions,
  requireAuth,
} = require('../auth');

const router = express.Router();

router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) throw new HttpError(400, 'Email and password are required.');

    const db = getDb();
    const user = await db.collection('users').findOne({ email: String(email).toLowerCase().trim() });
    if (!user) throw new HttpError(401, 'Invalid email or password.');
    if (!user.active) throw new HttpError(403, 'This account has been disabled. Contact the administrator.');

    const ok = await verifyPassword(String(password), user.passwordHash);
    if (!ok) throw new HttpError(401, 'Invalid email or password.');

    const person = await db.collection('people').findOne({ personId: user.personId });
    const branch = user.branchId
      ? await db.collection('branches').findOne({ branchId: user.branchId })
      : null;
    const name = person ? `${person.firstName} ${person.lastName}` : user.email;

    const token = signUser(user, name);
    res.cookie(COOKIE_NAME, token, cookieOptions());
    await db.collection('users').updateOne({ _id: user._id }, { $set: { lastLoginAt: new Date() } });

    res.json({
      user: {
        email: user.email,
        role: user.role,
        name,
        personId: user.personId,
        branchId: user.branchId ?? null,
        branchName: branch?.name || null,
        customerNo: user.customerNo ?? null,
        employeeNo: user.employeeNo ?? null,
      },
    });
  })
);

router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
  res.json({ ok: true });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const db = getDb();
    const person = await db.collection('people').findOne({ personId: req.user.personId });
    const branch = req.user.branchId
      ? await db.collection('branches').findOne({ branchId: req.user.branchId })
      : null;
    const unread = await db.collection('notifications').countDocuments({
      userId: new ObjectId(req.user.sub),
      read: false,
    });
    res.json({
      user: {
        email: req.user.email,
        role: req.user.role,
        name: req.user.name,
        personId: req.user.personId,
        branchId: req.user.branchId,
        branchName: branch?.name || null,
        customerNo: req.user.customerNo,
        employeeNo: req.user.employeeNo,
        dob: person?.dob || null,
      },
      unreadNotifications: unread,
    });
  })
);

module.exports = router;
