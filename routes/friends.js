const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { findOne, findAll, append, updateRow } = require('../services/sheetsClient');
const { calculateLevel } = require('../services/gameLogic');
const { authGuard, requireAuth } = require('../middleware/authGuard');

const router = express.Router();
router.use(authGuard);

// 내 공유 코드 조회/발급 (user_id 앞 6자리를 코드로 사용)
router.get('/my-code', requireAuth, async (req, res, next) => {
  try {
    // user_id 형태: u_xxxxxxxx → 뒤 8자를 대문자 코드로
    const code = req.user.user_id.replace('u_', '').toUpperCase();
    res.json({ ok: true, code });
  } catch (e) { next(e); }
});

// 친구 어항 방문 (공유코드로 조회)
router.get('/visit/:code', requireAuth, async (req, res, next) => {
  try {
    const code = req.params.code.toLowerCase();
    const targetUserId = 'u_' + code;

    if (targetUserId === req.user.user_id) {
      return res.status(400).json({ ok: false, message: '본인 어항이에요!' });
    }

    const friendUser = await findOne('Users', u => u.user_id === targetUserId);
    if (!friendUser) {
      return res.status(404).json({ ok: false, message: '그 코드의 친구를 찾을 수 없어요' });
    }
    const friendTank = await findOne('Tanks', t => t.user_id === targetUserId);
    if (!friendTank) {
      return res.status(404).json({ ok: false, message: '친구의 어항이 없어요' });
    }

    // 방문 기록 저장
    const existing = await findOne('Friends', f => f.user_id === req.user.user_id && f.friend_user_id === targetUserId);
    const now = new Date().toISOString();
    if (existing) {
      await updateRow('Friends', f => f.friend_id === existing.friend_id, { visited_at: now });
    } else {
      await append('Friends', {
        friend_id: `f_${uuidv4().slice(0, 8)}`,
        user_id: req.user.user_id,
        friend_user_id: targetUserId,
        friend_nickname: friendUser.nickname,
        visited_at: now,
      });
    }

    const lv = calculateLevel(parseInt(friendTank.xp) || 0);
    res.json({
      ok: true,
      friend: {
        nickname: friendUser.nickname,
        tank_name: friendTank.name,
        level: lv.level,
        status: friendTank.status || '🥰',
        fish_emoji: friendTank.fish_emoji || '🐠',
        water_temp: friendTank.water_temp,
      },
    });
  } catch (e) { next(e); }
});

// 방문한 친구 목록
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const list = await findAll('Friends', f => f.user_id === req.user.user_id);
    list.sort((a, b) => (b.visited_at || '').localeCompare(a.visited_at || ''));
    res.json({
      ok: true,
      friends: list.map(f => ({
        friend_user_id: f.friend_user_id,
        nickname: f.friend_nickname,
        code: f.friend_user_id.replace('u_', '').toUpperCase(),
        visited_at: f.visited_at,
      })),
    });
  } catch (e) { next(e); }
});

module.exports = router;
