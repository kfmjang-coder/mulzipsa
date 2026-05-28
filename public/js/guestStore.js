import { store } from './store.js';

// 게스트용 인벤토리 기본 시드
export function ensureGuestInventory() {
  const data = store.loadGuestData();
  if (!data.inventory) {
    data.inventory = [
      { item_id: 'gi_food', emoji: '🐟', item_name: '테트라 사료', total_amount: '50', unit: 'g', current_stock_pct: 80 },
      { item_id: 'gi_bact', emoji: '💊', item_name: '네오A 박테리아제', total_amount: '250', unit: 'ml', current_stock_pct: 100 },
    ];
    store.saveGuestData(data);
  }
  return data.inventory;
}

export function guestInventory() {
  return ensureGuestInventory();
}

export function guestAddItem(item) {
  const data = store.loadGuestData();
  if (!data.inventory) data.inventory = [];
  item.item_id = 'gi_' + Date.now();
  data.inventory.push(item);
  store.saveGuestData(data);
  return item;
}

export function guestUpdateItem(id, updates) {
  const data = store.loadGuestData();
  const it = data.inventory.find(x => x.item_id === id);
  if (it) Object.assign(it, updates);
  store.saveGuestData(data);
  return it;
}

export function guestDeleteItem(id) {
  const data = store.loadGuestData();
  data.inventory = (data.inventory || []).filter(x => x.item_id !== id);
  store.saveGuestData(data);
}

export function guestDeductBacteria() {
  const data = store.loadGuestData();
  if (!data.inventory) return null;
  const b = data.inventory.find(i => (i.item_name || '').includes('박테리아'));
  if (!b) return null;
  const cur = parseFloat(b.current_stock_pct) || 0;
  b.current_stock_pct = Math.max(0, Math.round((cur - 5) * 10) / 10);
  store.saveGuestData(data);
  return { item_name: b.item_name, newStock: b.current_stock_pct, low: b.current_stock_pct <= 15 };
}


// ===== 게스트 도감/업적 (로컬 판정) =====
export function guestStreak() {
  return parseInt(localStorage.getItem('mz_guest_streak') || '1');
}

export function bumpGuestStreak() {
  const today = new Date().toISOString().slice(0, 10);
  const last = localStorage.getItem('mz_guest_streak_date');
  let streak = parseInt(localStorage.getItem('mz_guest_streak') || '0');
  if (last === today) return streak;
  const diff = last ? Math.floor((new Date(today) - new Date(last)) / 86400000) : 999;
  streak = diff === 1 ? streak + 1 : 1;
  localStorage.setItem('mz_guest_streak', String(streak));
  localStorage.setItem('mz_guest_streak_date', today);
  return streak;
}
