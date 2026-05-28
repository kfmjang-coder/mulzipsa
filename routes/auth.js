const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { createUser, loginUser, signJWT, resetPassword } = require('../services/auth');
const { append, findOne, updateRow } = require('../services/sheetsClient');
const { checkInStreak } = require('../services/streak');
const { authGuard, requireAuth } = require('../middleware/authGuard');
const { loginLimiter } = require('../middleware/rateLimit');

const router = express.Router();

function setAuthCookie(res, token) {
  res.cookie('mz_token', token, {
    httpOnly: true,
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

router.post('/signup', async (req, res, next) => {
  try {
    const { email, password, nickname } = req.body;
    if (!email || !password || !nickname) {
      return res.status(400).json({ ok: false, message: '이메일·비밀번호·닉네임을 모두 입력해주세요' });
    }
    if (password.length < 6) {
      return res.status(400).json({ ok: false, message: '비밀번호는 6자 이상이어야 해요' });
    }

    const user = await createUser({ email, password, nickname });

    const tank_id = `t_${uuidv4().slice(0, 8)}`;
    await append('Tanks', {
      tank_id, user_id: user.user_id, name: '나의 첫 어항',
      level: 1, xp: 0, status: '🥰',
      water_temp: 26, light_hours: 6, last_cleaning_date: new Date().toISOString().slice(0, 10),
      fish_emoji: '🐠', created_at: new Date().toISOString(),
    });

    const defaultQuests = [
      { category: 'feed', title: '🍚 사료 급여', description: '하루 2회, 30초 안에 다 먹을 양', cycle_days: 1, xp_reward: 5 },
      { category: 'water_change', title: '🚰 주간 환수 레이드', description: '25% 환수, 수온 맞추기', cycle_days: 7, xp_reward: 20 },
      { category: 'check', title: '🌡 수온 체크', description: '히터·쿨러 동작 확인', cycle_days: 1, xp_reward: 3 },
    ];
    for (const q of defaultQuests) {
      await append('Routines', {
        routine_id: `r_${uuidv4().slice(0, 8)}`, tank_id, ...q, last_done_date: '',
      });
    }

    // 기본 인벤토리 시드 (박테리아제 포함 - 환수 연동 데모용)
    const defaultItems = [
      { emoji: '🐟', item_name: '테트라 사료', total_amount: '50', unit: 'g', current_stock_pct: 80 },
      { emoji: '💊', item_name: '네오A 박테리아제', total_amount: '250', unit: 'ml', current_stock_pct: 100 },
    ];
    for (const it of defaultItems) {
      await append('Inventory', {
        item_id: `i_${uuidv4().slice(0, 8)}`, tank_id, ...it, created_at: new Date().toISOString(),
      });
    }

    const token = signJWT({ user_id: user.user_id, email: user.email });
    setAuthCookie(res, token);

    let streak = null;
    try { streak = await checkInStreak(user.user_id); } catch (e) { console.warn('streak', e); }

    res.json({ ok: true, user, tank_id, streak });
  } catch (e) { next(e); }
});

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ ok: false, message: '이메일과 비밀번호를 입력해주세요' });
    }
    const user = await loginUser({ email, password });
    const token = signJWT({ user_id: user.user_id, email: user.email });
    setAuthCookie(res, token);

    let streak = null;
    try { streak = await checkInStreak(user.user_id); } catch (e) { console.warn('streak', e); }

    res.json({ ok: true, user, streak });
  } catch (e) { next(e); }
});

router.post('/reset-password', async (req, res, next) => {
  try {
    const { email, nickname, newPassword } = req.body;
    if (!email || !nickname || !newPassword) {
      return res.status(400).json({ ok: false, message: '이메일, 닉네임, 새 비밀번호를 모두 입력해주세요' });
    }
    const user = await resetPassword({ email, nickname, newPassword });
    res.json({ ok: true, message: '비밀번호가 변경됐어요! 새 비밀번호로 로그인해주세요', email: user.email });
  } catch (e) { next(e); }
});

router.post('/logout', (req, res) => {
  res.clearCookie('mz_token');
  res.json({ ok: true });
});

router.get('/me', authGuard, async (req, res) => {
  if (!req.user) return res.json({ ok: true, user: null, guest: true });
  // 닉네임 등 최신 정보 동봉
  const u = await findOne('Users', x => x.user_id === req.user.user_id);
  res.json({
    ok: true,
    user: u
      ? { user_id: u.user_id, email: u.email, nickname: u.nickname, avatar_emoji: u.avatar_emoji }
      : req.user,
  });
});

module.exports = router;
