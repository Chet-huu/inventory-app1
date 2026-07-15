const jwt = require('jsonwebtoken');
const config = require('../config/env');

/**
 * Signs a short-lived JWT carrying only the user id and role.
 * Never embed the password hash or other sensitive fields in the token.
 */
function generateToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

/**
 * Sets the JWT as an httpOnly, secure cookie so it can't be read by
 * client-side JS (mitigates XSS token theft).
 */
function setTokenCookie(res, token) {
  const expires = new Date(Date.now() + config.jwtCookieExpiresDays * 24 * 60 * 60 * 1000);
  res.cookie('token', token, {
    expires,
    httpOnly: true,
    secure: config.isProduction, // requires HTTPS in production
    sameSite: 'strict',
    path: '/',
  });
}

module.exports = { generateToken, setTokenCookie };
