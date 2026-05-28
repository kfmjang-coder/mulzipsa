// 프론트 인벤토리 분석 (게스트 모드용 - 서버 invAnalysis.js와 동일 로직)

const SHELF_LIFE = [
  { match: ['사료', '🐟', '🍤', '🦐'], days: 90,  label: '사료' },
  { match: ['박테리아', '💊'],         days: 180, label: '박테리아제' },
  { match: ['수질', '안정제', '🧪'],   days: 365, label: '수질조절제' },
  { match: ['영양제', '🌿'],           days: 180, label: '영양제' },
  { match: ['소금', '🧂'],             days: 730, label: '소금' },
];

function guessShelfLife(item) {
  const name = (item.item_name || '') + (item.emoji || '');
  for (const s of SHELF_LIFE) {
    if (s.match.some(m => name.includes(m))) return { days: s.days, label: s.label };
  }
  return { days: 180, label: '일반' };
}

function daysSince(dateStr) {
  if (!dateStr) return null;
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const d = new Date(dateStr); d.setHours(0, 0, 0, 0);
    return Math.floor((today - d) / 86400000);
  } catch { return null; }
}

export function analyzeItem(item) {
  const stock = parseFloat(item.current_stock_pct) || 0;
  const elapsed = daysSince(item.purchase_date);
  const shelf = guessShelfLife(item);

  const result = {
    item_id: item.item_id, emoji: item.emoji || '📦', item_name: item.item_name,
    current_stock_pct: stock, purchase_date: item.purchase_date || '',
    elapsed_days: elapsed, shelf_life_days: shelf.days,
    expiry_warning: null, consumption: null,
  };

  if (elapsed !== null) {
    if (elapsed >= shelf.days) {
      result.expiry_warning = { level: 'danger', message: `산 지 ${elapsed}일 — 교체 권장!` };
    } else if (elapsed >= shelf.days * 0.8) {
      result.expiry_warning = { level: 'warn', message: `산 지 ${elapsed}일 — 곧 교체 시기` };
    }
  }

  if (elapsed !== null && elapsed >= 3 && stock < 100) {
    const consumedPct = 100 - stock;
    const pctPerDay = consumedPct / elapsed;
    if (pctPerDay > 0) {
      result.consumption = {
        cycle_days: Math.round(100 / pctPerDay),
        days_left: Math.round(stock / pctPerDay),
        message: `평균 ${Math.round(100 / pctPerDay)}일에 한 통 · 약 ${Math.round(stock / pctPerDay)}일 후 소진`,
      };
    }
  }
  return result;
}

export function analyzeInventory(items) {
  const analyzed = items.map(analyzeItem);
  const withDate = analyzed.filter(a => a.elapsed_days !== null);
  let oldest = null;
  if (withDate.length > 0) {
    oldest = withDate.reduce((a, b) => (a.elapsed_days >= b.elapsed_days ? a : b));
  }
  const warnings = analyzed.filter(a => a.expiry_warning);
  return { items: analyzed, oldest, warnings };
}
