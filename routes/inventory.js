const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { findOne, findAll, append, updateRow, deleteRow } = require('../services/sheetsClient');
const { authGuard, requireAuth } = require('../middleware/authGuard');
const { analyzeInventory } = require('../services/invAnalysis');

const router = express.Router();
router.use(authGuard);

// 내 어항의 인벤토리 목록
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    if (!tank) return res.json({ ok: true, items: [] });
    const items = await findAll('Inventory', i => i.tank_id === tank.tank_id);
    const mapped = items.map(i => ({
      item_id: i.item_id,
      emoji: i.emoji || '📦',
      item_name: i.item_name,
      total_amount: i.total_amount,
      unit: i.unit,
      current_stock_pct: parseFloat(i.current_stock_pct) || 0,
      purchase_date: i.purchase_date || '',
      low: (parseFloat(i.current_stock_pct) || 0) <= 15,
    }));
    const analysis = analyzeInventory(items);
    res.json({ ok: true, items: mapped, analysis });
  } catch (e) { next(e); }
});

// 아이템 추가
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    if (!tank) return res.status(404).json({ ok: false, message: '어항이 없어요' });

    const { emoji, item_name, total_amount, unit, current_stock_pct, purchase_date } = req.body;
    if (!item_name) return res.status(400).json({ ok: false, message: '아이템 이름을 입력해주세요' });

    const item_id = `i_${uuidv4().slice(0, 8)}`;
    const item = {
      item_id, tank_id: tank.tank_id,
      emoji: emoji || '📦',
      item_name,
      total_amount: total_amount || '',
      unit: unit || '',
      current_stock_pct: current_stock_pct !== undefined ? current_stock_pct : 100,
      purchase_date: purchase_date || '',
      created_at: new Date().toISOString(),
    };
    await append('Inventory', item);
    res.json({ ok: true, item });
  } catch (e) { next(e); }
});

// 아이템 수정
router.patch('/:itemId', requireAuth, async (req, res, next) => {
  try {
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    const item = await findOne('Inventory', i => i.item_id === req.params.itemId && i.tank_id === tank.tank_id);
    if (!item) return res.status(404).json({ ok: false, message: '아이템을 찾을 수 없어요' });

    const allowed = ['emoji', 'item_name', 'total_amount', 'unit', 'current_stock_pct', 'purchase_date'];
    const updates = {};
    for (const k of allowed) if (req.body[k] !== undefined) updates[k] = req.body[k];

    const updated = await updateRow('Inventory', i => i.item_id === item.item_id, updates);
    res.json({ ok: true, item: updated });
  } catch (e) { next(e); }
});

// 아이템 삭제
router.delete('/:itemId', requireAuth, async (req, res, next) => {
  try {
    const tank = await findOne('Tanks', t => t.user_id === req.user.user_id);
    const item = await findOne('Inventory', i => i.item_id === req.params.itemId && i.tank_id === tank.tank_id);
    if (!item) return res.status(404).json({ ok: false, message: '아이템을 찾을 수 없어요' });

    await deleteRow('Inventory', i => i.item_id === item.item_id);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

module.exports = router;
