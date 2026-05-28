const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { ok: false, message: '잠시 후 다시 시도해주세요' },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { loginLimiter };
