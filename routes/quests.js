const express = require('express');
const { findOne, findAll, updateRow } = require('../services/sheetsClient');
const { addXp } = require('../services/gameLogic');
const { validateTempSwing } = require('../services/safetyCheck');
const { authGuard, requireAuth } = require('../middleware/authGuard');

const router = express.Router();
router.use(authGuard);

router.get('/today', requireAuth, async (req, res, next) => {
  try {
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    if (!tank) return res.json({ ok: true, quests: [] });

    const all = await findAll('Routines', r => r.tank_id === tank.tank_id);
    const today = new Date().toISOString().slice(0, 10);

    const quests = all.map(q => {
      const last = q.last_done_date;
      const cycle = parseInt(q.cycle_days) || 1;
      let due = true;
      if (last) {
        const days = Math.floor((new Date(today) - new Date(last)) / 86400000);
        due = days >= cycle;
      }
      return {
        routine_id: q.routine_id, category: q.category, title: q.title,
        description: q.description, xp_reward: parseInt(q.xp_reward) || 5,
        last_done_date: last, due,
      };
    });

    res.json({ ok: true, quests });
  } catch (e) { next(e); }
});

router.post('/:routineId/complete', requireAuth, async (req, res, next) => {
  try {
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    const routine = await findOne('Routines', r => r.routine_id === req.params.routineId && r.tank_id === tank.tank_id);
    if (!routine) return res.status(404).json({ ok: false, message: '퀘스트를 찾을 수 없어요' });

    if (routine.category === 'water_change') {
      return res.status(400).json({
        ok: false, needConfirm: true, code: 'NEED_TEMP_CHECK',
        message: '환수는 수온 확인이 필요해요', currentTemp: tank.water_temp,
      });
    }

    const today = new Date().toISOString().slice(0, 10);
    const reward = parseInt(routine.xp_reward) || 5;
    const result = addXp(parseInt(tank.xp) || 0, reward);

    await updateRow('Tanks', t => t.tank_id === tank.tank_id, { xp: result.totalXp });
    await updateRow('Routines', r => r.routine_id === routine.routine_id, { last_done_date: today });

    res.json({
      ok: true, message: `🎉 +${reward} XP!`,
      xpGained: reward, levelInfo: result, leveledUp: result.leveledUp,
    });
  } catch (e) { next(e); }
});

router.post('/water-change/complete', requireAuth, async (req, res, next) => {
  try {
    const { newWaterTemp, confirmed } = req.body;
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    if (!tank) return res.status(404).json({ ok: false, message: '어항이 없어요' });

    if (!confirmed) {
      return res.status(400).json({
        ok: false, needConfirm: true,
        message: `잠깐! 새로 넣을 물 온도를 확인하셨나요? (현재 ${tank.water_temp}°C)`,
        currentTemp: tank.water_temp,
      });
    }

    const check = validateTempSwing(tank.water_temp, newWaterTemp);
    if (!check.ok) {
      return res.status(400).json({ ok: false, message: check.message, tempDiff: check.diff });
    }

    const routine = await findOne('Routines', r => r.tank_id === tank.tank_id && r.category === 'water_change');
    const today = new Date().toISOString().slice(0, 10);
    const reward = routine ? parseInt(routine.xp_reward) || 20 : 20;

    const result = addXp(parseInt(tank.xp) || 0, reward);
    await updateRow('Tanks', t => t.tank_id === tank.tank_id, {
      xp: result.totalXp, last_cleaning_date: today, water_temp: newWaterTemp,
    });
    if (routine) {
      await updateRow('Routines', r => r.routine_id === routine.routine_id, { last_done_date: today });
    }

    // ===== 박테리아제 자동 5% 차감 (이름에 '박테리아' 포함된 아이템) =====
    let bacteriaInfo = null;
    const items = await findAll('Inventory', i => i.tank_id === tank.tank_id);
    const bacteria = items.find(i => (i.item_name || '').includes('박테리아'));
    if (bacteria) {
      const current = parseFloat(bacteria.current_stock_pct) || 0;
      const newStock = Math.max(0, Math.round((current - 5) * 10) / 10);
      await updateRow('Inventory', i => i.item_id === bacteria.item_id, { current_stock_pct: newStock });
      bacteriaInfo = { item_name: bacteria.item_name, newStock, low: newStock <= 15 };
    }

    res.json({
      ok: true, message: '🎉 환수 레이드 완료!',
      xpGained: reward, levelInfo: result, leveledUp: result.leveledUp,
      tempCheck: check, bacteria: bacteriaInfo,
    });
  } catch (e) { next(e); }
});

module.exports = router;
