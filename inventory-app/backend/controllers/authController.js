const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { generateToken, setTokenCookie } = require('../utils/generateToken');

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000; // 15 minutes

// @route POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ success: false, message: 'An account with that email already exists.' });
  }

  // First registered user ever becomes the admin and is auto-approved
  // (bootstrap — there'd otherwise be no admin around to approve anyone).
  // Every account after that is created as a pending employee request and
  // cannot log in until an admin reviews and approves it.
  const userCount = await User.countDocuments();
  const isFirstUser = userCount === 0;

  const user = await User.create({
    name,
    email,
    password,
    role: isFirstUser ? 'admin' : 'employee',
    status: isFirstUser ? 'approved' : 'pending',
  });

  if (!isFirstUser) {
    // Do NOT log the user in — their account isn't usable yet.
    return res.status(201).json({
      success: true,
      pending: true,
      message:
        'Your account request has been sent to the admin for approval. You will be able to log in once it is approved.',
    });
  }

  const token = generateToken(user);
  setTokenCookie(res, token);

  res.status(201).json({ success: true, data: { user: user.toJSON(), token } });
});

// @route POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    // Deliberately vague to avoid leaking which emails are registered.
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  if (user.isLocked()) {
    const minutesLeft = Math.ceil((user.lockUntil - Date.now()) / 60000);
    return res.status(423).json({
      success: false,
      message: `Account temporarily locked due to repeated failed logins. Try again in ${minutesLeft} minute(s).`,
    });
  }

  if (!user.isActive) {
    return res.status(403).json({ success: false, message: 'This account has been deactivated.' });
  }

  if (user.status === 'pending') {
    return res.status(403).json({
      success: false,
      message: 'Your account is still awaiting admin approval. Please check back later.',
    });
  }

  if (user.status === 'rejected') {
    return res.status(403).json({
      success: false,
      message: 'Your account request was not approved. Contact an admin for more information.',
    });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
      user.failedLoginAttempts = 0;
    }
    await user.save();
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLoginAt = new Date();
  await user.save();

  const token = generateToken(user);
  setTokenCookie(res, token);

  res.status(200).json({ success: true, data: { user: user.toJSON(), token } });
});

// @route POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  res.clearCookie('token', { httpOnly: true, sameSite: 'strict' });
  res.status(200).json({ success: true, message: 'Logged out.' });
});

// @route GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, data: { user: req.user.toJSON() } });
});

// @route GET /api/auth/pending-users
// Admin-only: everyone currently waiting on an account approval decision.
const listPendingUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ status: 'pending' }).sort({ createdAt: 1 });
  res.status(200).json({ success: true, data: { users, count: users.length } });
});

// @route PATCH /api/auth/users/:id/review
// Admin-only: approve (optionally assigning a role) or reject a pending
// account request. Nothing else can flip a pending account into a usable
// one — this is the only path in.
const reviewUser = asyncHandler(async (req, res) => {
  const { action, role } = req.body;

  const user = await User.findById(req.params.id);
  if (!user) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }

  if (user.status !== 'pending') {
    return res.status(409).json({ success: false, message: `This account was already ${user.status}.` });
  }

  user.status = action === 'approve' ? 'approved' : 'rejected';
  if (action === 'approve' && role) {
    user.role = role;
  }
  user.approvedBy = req.user._id;
  user.approvedAt = new Date();
  await user.save();

  res.status(200).json({
    success: true,
    message: action === 'approve' ? 'Account approved.' : 'Account request rejected.',
    data: { user: user.toJSON() },
  });
});

module.exports = { register, login, logout, getMe, listPendingUsers, reviewUser };
