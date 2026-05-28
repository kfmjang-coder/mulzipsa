const { verifyJWT } = require('../services/auth');

function authGuard(req, res, next) {
  const token = req.cookies?.mz_token;
  if (!token) {
    req.user = null;
    return next();
  }
  const payload = verifyJWT(token);
  req.user = payload ? { user_id: payload.user_id, email: payload.email } : null;
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ ok: false, message: '로그인이 필요해요', code: 'AUTH_REQUIRED' });
  }
  next();
}

module.exports = { authGuard, requireAuth };
