const express = require('express');
const { findAll } = require('../services/sheetsClient');
const { calculateLevel } = require('../services/gameLogic');
const { authGuard, requireAuth } = require('../middleware/authGuard');

const router = express.Router();
router.use(authGuard);

// 캐시 (30초) - 랭킹은 자주 안 변하므로
let cache = { t: 0, data: null };

router.get('/', requireAuth, async (req, res, next) => {
  try {
    if (cache.data && Date.now() - cache.t < 30000) {
      return res.json(buildResponse(cache.data, req.user.user_id));
    }

    const tanks = await findAll('Tanks');
    const users = await findAll('Users');
    const userMap = {};
    users.forEach(u => { userMap[u.user_id] = u.nickname; });

    const ranked = tanks
      .map(t => {
        const xp = parseInt(t.xp) || 0;
        return {
          user_id: t.user_id,
          nickname: userMap[t.user_id] || '익명',
          tank_name: t.name,
          fish_emoji: t.fish_emoji || '🐠',
          xp,
          level: calculateLevel(xp).level,
        };
      })
      .sort((a, b) => b.xp - a.xp);

    cache = { t: Date.now(), data: ranked };
    res.json(buildResponse(ranked, req.user.user_id));
  } catch (e) { next(e); }
});

function buildResponse(ranked, myUserId) {
  const top = ranked.slice(0, 20).map((r, i) => ({ ...r, rank: i + 1, isMe: r.user_id === myUserId }));
  const myIndex = ranked.findIndex(r => r.user_id === myUserId);
  const myRank = myIndex >= 0 ? {
    rank: myIndex + 1,
    total: ranked.length,
    ...ranked[myIndex],
  } : null;
  return { ok: true, top, myRank };
}

module.exports = router;
