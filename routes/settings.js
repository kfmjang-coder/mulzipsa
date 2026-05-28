const express = require('express');
const { findOne, append, updateRow } = require('../services/sheetsClient');
const { authGuard, requireAuth } = require('../middleware/authGuard');

const router = express.Router();
router.use(authGuard);

const DEFAULTS = {
  font_size: 'normal', dark_mode: 'false', animation_on: 'true',
  alert_time: '09:00', alerts: '["09:00","19:00"]', debug_mode: 'false',
};

router.get('/', requireAuth, async (req, res, next) => {
  try {
    let s = await findOne('Settings', x => x.user_id === req.user.user_id);
    if (!s) {
      s = { user_id: req.user.user_id, ...DEFAULTS };
      await append('Settings', s);
    }
    res.json({ ok: true, settings: s });
  } catch (e) { next(e); }
});

router.patch('/', requireAuth, async (req, res, next) => {
  try {
    let s = await findOne('Settings', x => x.user_id === req.user.user_id);
    if (!s) {
      s = { user_id: req.user.user_id, ...DEFAULTS };
      await append('Settings', s);
    }
    const allowed = ['font_size', 'dark_mode', 'animation_on', 'alert_time', 'alerts', 'debug_mode'];
    const updates = {};
    for (const k of allowed) if (req.body[k] !== undefined) updates[k] = String(req.body[k]);
    const updated = await updateRow('Settings', x => x.user_id === req.user.user_id, updates);
    res.json({ ok: true, settings: updated });
  } catch (e) { next(e); }
});

// 프로필 (닉네임/어항이름) 업데이트
router.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const { nickname, tank_name } = req.body;
    if (nickname) {
      await updateRow('Users', u => u.user_id === req.user.user_id, { nickname });
    }
    if (tank_name) {
      const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
      if (tank) await updateRow('Tanks', t => t.tank_id === tank.tank_id, { name: tank_name });
    }
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
