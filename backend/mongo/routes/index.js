const express = require('express');
const { requireAuth, requireRole } = require('../auth');
const authRoutes = require('./auth');
const customerRoutes = require('./customer');
const managerRoutes = require('./manager');
const tellerRoutes = require('./teller');
const adminRoutes = require('./admin');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/me', requireAuth, requireRole('customer'), customerRoutes);
router.use('/manager', requireAuth, requireRole('manager'), managerRoutes);
router.use('/teller', requireAuth, requireRole('teller'), tellerRoutes);
router.use('/admin', requireAuth, requireRole('admin'), adminRoutes);

router.get('/health', (req, res) => {
  res.json({ status: 'ok', source: 'mongodb' });
});

module.exports = router;
