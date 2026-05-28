// 인벤토리 분석: 유통기한 경고, 소비 속도 추정
// purchase_date(구매일)와 current_stock_pct(현재 잔량)만으로 계산.

// 아이템 종류별 권장 사용 기간(일). 이름/이모지로 추정.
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
  return { days: 180, label: '일반' }; // 기본값
}

function daysSince(dateStr) {
  if (!dateStr) return null;
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const d = new Date(dateStr); d.setHours(0,0,0,0);
    return Math.floor((today - d) / 86400000);
  } catch { return null; }
}

// 한 아이템 분석
function analyzeItem(item) {
  const stock = parseFloat(item.current_stock_pct) || 0;
  const elapsed = daysSince(item.purchase_date);
  const shelf = guessShelfLife(item);

  const result = {
    item_id: item.item_id,
    emoji: item.emoji || '📦',
    item_name: item.item_name,
    current_stock_pct: stock,
    purchase_date: item.purchase_date || '',
    elapsed_days: elapsed,
    shelf_life_days: shelf.days,
    expiry_warning: null,
    consumption: null,
  };

  // 유통기한 경고
  if (elapsed !== null) {
    if (elapsed >= shelf.days) {
      result.expiry_warning = { level: 'danger', message: `산 지 ${elapsed}일 — 교체 권장!` };
    } else if (elapsed >= shelf.days * 0.8) {
      result.expiry_warning = { level: 'warn', message: `산 지 ${elapsed}일 — 곧 교체 시기` };
    }
  }

  // 소비 속도 추정: 경과일 동안 (100-잔량)% 소비됨
  if (elapsed !== null && elapsed >= 3 && stock < 100) {
    const consumedPct = 100 - stock;
    const pctPerDay = consumedPct / elapsed;       // 하루 소비율
    if (pctPerDay > 0) {
      const totalDays = Math.round(100 / pctPerDay); // 한 통 다 쓰는 데 걸리는 일수
      const daysLeft = Math.round(stock / pctPerDay); // 남은 잔량 소진까지
      result.consumption = {
        cycle_days: totalDays,
        days_left: daysLeft,
        message: `평균 ${totalDays}일에 한 통 · 약 ${daysLeft}일 후 소진`,
      };
    }
  }

  return result;
}

function analyzeInventory(items) {
  const analyzed = items.map(analyzeItem);

  // 가장 오래된 아이템 (구매일 기준)
  const withDate = analyzed.filter(a => a.elapsed_days !== null);
  let oldest = null;
  if (withDate.length > 0) {
    oldest = withDate.reduce((a, b) => (a.elapsed_days >= b.elapsed_days ? a : b));
  }

  const warnings = analyzed.filter(a => a.expiry_warning);

  return { items: analyzed, oldest, warnings };
}

module.exports = { analyzeItem, analyzeInventory, guessShelfLife, daysSince };
