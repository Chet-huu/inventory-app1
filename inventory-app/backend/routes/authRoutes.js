const express = require('express');
const router = express.Router();

const { register, login, logout, getMe, listPendingUsers, reviewUser } = require('../controllers/authController');
const { protect, restrictTo } = require('../middleware/auth');
const { registerRules, loginRules, reviewUserRules } = require('../middleware/validators');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, registerRules, register);
router.post('/login', authLimiter, loginRules, login);
router.post('/logout', protect, logout);
router.get('/me', protect, getMe);

// Admin-only account approval workflow: new self-registrations sit as
// 'pending' and are unusable until an admin reviews them here.
router.get('/pending-users', protect, restrictTo('admin'), listPendingUsers);
router.patch('/users/:id/review', protect, restrictTo('admin'), reviewUserRules, reviewUser);

module.exports = router;
