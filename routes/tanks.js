const express = require('express');
const { findOne, findAll, updateRow } = require('../services/sheetsClient');
const { calculateLevel, pickSpeech, getAllSpeeches } = require('../services/gameLogic');
const { evaluateTankStatus } = require('../services/safetyCheck');
const { authGuard, requireAuth } = require('../middleware/authGuard');

const router = express.Router();
router.use(authGuard);

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    if (!tank) return res.status(404).json({ ok: false, message: '어항을 찾을 수 없어요' });

    const today = new Date().toISOString().slice(0, 10);
    const lastClean = tank.last_cleaning_date || today;
    const daysSinceCleaning = Math.floor((new Date(today) - new Date(lastClean)) / 86400000);

    const { status, debuff } = evaluateTankStatus({
      waterTemp: tank.water_temp, lightHours: tank.light_hours, daysSinceCleaning,
    });

    if (tank.status !== status) {
      await updateRow('Tanks', t => t.tank_id === tank.tank_id, { status });
    }

    const levelInfo = calculateLevel(parseInt(tank.xp) || 0);

    res.json({
      ok: true,
      tank: {
        ...tank,
        status,
        debuff,
        daysSinceCleaning,
        ...levelInfo,
        speeches: getAllSpeeches(status),
      },
    });
  } catch (e) { next(e); }
});

router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    if (!tank) return res.status(404).json({ ok: false, message: '어항이 없어요' });

    const allowed = ['name', 'water_temp', 'light_hours', 'fish_emoji', 'xp'];
    const updates = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) updates[k] = req.body[k];
    }

    const updated = await updateRow('Tanks', t => t.tank_id === tank.tank_id, updates);
    res.json({ ok: true, tank: updated });
  } catch (e) { next(e); }
});

module.exports = router;
