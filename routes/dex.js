const express = require('express');
const { findOne, findAll } = require('../services/sheetsClient');
const { evaluateAchievements, getTitle } = require('../services/achievements');
const { getStreak } = require('../services/streak');
const { calculateLevel } = require('../services/gameLogic');
const { authGuard, requireAuth } = require('../middleware/authGuard');

const router = express.Router();
router.use(authGuard);

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    const items = tank ? await findAll('Inventory', i => i.tank_id === tank.tank_id) : [];
    const routines = tank ? await findAll('Routines', r => r.tank_id === tank.tank_id) : [];
    const streak = await getStreak(req.user.user_id);

    const level = calculateLevel(parseInt(tank?.xp) || 0).level;

    // 완료 횟수 추정: last_done_date 있으면 최소 1회 한 것으로 간주
    const feedDone = routines.find(r => r.category === 'feed' && r.last_done_date) ? 1 : 0;
    const wcDone = routines.find(r => r.category === 'water_change' && r.last_done_date) ? 1 : 0;

    const stats = {
      level, streak, itemCount: items.length,
      feedCount: feedDone, waterChangeCount: wcDone,
    };

    const list = evaluateAchievements(stats);
    const unlockedCodes = list.filter(a => a.unlocked).map(a => a.code);

    res.json({
      ok: true,
      achievements: list,
      title: getTitle(unlockedCodes),
      unlockedCount: unlockedCodes.length,
      total: list.length,
      fishEmoji: tank?.fish_emoji || '🐠',
    });
  } catch (e) { next(e); }
});

module.exports = router;
