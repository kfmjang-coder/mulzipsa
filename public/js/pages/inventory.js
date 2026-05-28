import { router } from '../router.js';
import { store } from '../store.js';
import { api } from '../api.js';
import { renderTabbar, bindTabbar } from '../components/tabbar.js';
import { showToast } from '../components/toast.js';
import { guestInventory, guestAddItem, guestUpdateItem, guestDeleteItem } from '../guestStore.js';
import { analyzeInventory } from '../invAnalysis.js';

const EMOJIS = ['🐟', '💊', '🧪', '🌿', '🧂', '💧', '🍤', '🦐', '🪨', '🌡'];
const UNITS = ['g', 'kg', 'ml', 'L', '정', '회분', '개'];

// 구매 날짜 → "오늘", "3일 전", "2025-01-05" 형태
function purchaseInfo(dateStr) {
  try {
    const today = new Date(); today.setHours(0,0,0,0);
    const d = new Date(dateStr); d.setHours(0,0,0,0);
    const days = Math.floor((today - d) / 86400000);
    if (days === 0) return '오늘 구매';
    if (days === 1) return '어제 구매';
    if (days < 0) return dateStr;
    if (days <= 30) return `${days}일 전`;
    return dateStr;
  } catch { return dateStr; }
}

export async function renderInventory(root) {
  if (!store.user) { router.navigate('/auth/login', { replace: true }); return; }

  root.innerHTML = `
    <div class="page-content">
      <div class="inv-header">
        <div class="page-title">🎒 식량 창고</div>
        <button class="inv-add-btn" id="add-btn">＋ 추가</button>
      </div>
      <div class="inv-grid" id="inv-grid">
        <div class="text-secondary" style="grid-column:1/-1;text-align:center;padding:20px;">불러오는 중…</div>
      </div>
    </div>
    ${renderTabbar('/inventory')}
  `;
  bindTabbar(root);
  root.querySelector('#add-btn').addEventListener('click', () => openItemSheet());

  await loadInventory();
}

async function loadInventory() {
  let items = [];
  if (store.isGuest) {
    items = guestInventory().map(i => ({ ...i, current_stock_pct: parseFloat(i.current_stock_pct) || 0, low: (parseFloat(i.current_stock_pct) || 0) <= 15 }));
  } else {
    try { items = (await api.getInventory()).items; }
    catch (e) { console.error(e); showToast('불러오기 실패'); return; }
  }

  // 분석 (유통기한/소비속도) - 게스트/회원 모두 프론트에서 계산
  const analysis = analyzeInventory(items);
  const analysisMap = {};
  analysis.items.forEach(a => { analysisMap[a.item_id] = a; });

  const grid = document.getElementById('inv-grid');
  if (!grid) return;
  grid.innerHTML = items.map(it => {
    const a = analysisMap[it.item_id] || {};
    let badges = '';
    if (a.expiry_warning) {
      const cls = a.expiry_warning.level === 'danger' ? 'expiry-danger' : 'expiry-warn';
      badges += `<div class="inv-expiry ${cls}">${a.expiry_warning.level === 'danger' ? '🔴' : '🟡'} ${a.expiry_warning.message}</div>`;
    }
    if (a.consumption) {
      badges += `<div class="inv-consume">📉 ${a.consumption.days_left}일 후 소진 예상</div>`;
    }
    return `
    <div class="inv-card ${it.low ? 'low' : ''}" data-id="${it.item_id}">
      <div class="inv-card-menu" data-menu="${it.item_id}">⋯</div>
      <div class="inv-emoji">${it.emoji || '📦'}</div>
      <div class="inv-name">${it.item_name}</div>
      <div class="inv-stock-bar"><div class="inv-stock-fill ${it.low ? 'low' : ''}" style="width:${it.current_stock_pct}%"></div></div>
      <div class="inv-stock-pct ${it.low ? 'low' : ''}">${it.current_stock_pct}%</div>
      ${it.purchase_date ? `<div class="inv-purchase">🛒 ${purchaseInfo(it.purchase_date)}</div>` : ''}
      ${badges}
      ${it.low ? '<div class="inv-warn">⚠️ 식량 부족!</div>' : ''}
    </div>`;
  }).join('') + `
    <div class="inv-add-card" id="add-card">
      <div class="plus">＋</div>
      <div>새 아이템</div>
    </div>
  `;

  grid.querySelector('#add-card').addEventListener('click', () => openItemSheet());
  grid.querySelectorAll('[data-menu]').forEach(el => {
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = el.dataset.menu;
      const item = items.find(x => x.item_id === id);
      openContextMenu(e, item);
    });
  });
}

function openContextMenu(e, item) {
  document.querySelectorAll('.context-menu').forEach(m => m.remove());
  const menu = document.createElement('div');
  menu.className = 'context-menu';
  menu.innerHTML = `
    <button data-act="edit">✏️ 수정</button>
    <button data-act="refill">💧 100%로 채우기</button>
    <button data-act="delete" class="danger">🗑 삭제</button>
  `;
  document.body.appendChild(menu);
  const rect = e.target.getBoundingClientRect();
  menu.style.top = `${rect.bottom + 4}px`;
  menu.style.left = `${Math.min(rect.left, window.innerWidth - 140)}px`;

  const close = () => { menu.remove(); document.removeEventListener('click', close); };
  setTimeout(() => document.addEventListener('click', close), 0);

  menu.querySelector('[data-act="edit"]').addEventListener('click', () => { close(); openItemSheet(item); });
  menu.querySelector('[data-act="refill"]').addEventListener('click', async () => {
    close();
    await saveItem(item.item_id, { current_stock_pct: 100 }, true);
    await loadInventory();
  });
  menu.querySelector('[data-act="delete"]').addEventListener('click', async () => {
    close();
    if (store.isGuest) guestDeleteItem(item.item_id);
    else { try { await api.deleteItem(item.item_id); } catch { showToast('삭제 실패'); return; } }
    await loadInventory();
  });
}

function openItemSheet(item = null) {
  const editing = !!item;
  const today = new Date().toISOString().slice(0, 10);
  const cur = item || { emoji: '💊', item_name: '', total_amount: '', unit: 'ml', current_stock_pct: 100, purchase_date: today };

  router.openModal((modalRoot) => {
    modalRoot.innerHTML = `
      <div class="sheet-overlay" id="sheet-overlay">
        <div class="sheet-box">
          <div class="sheet-handle"></div>
          <div class="sheet-title">${editing ? '✏️ 아이템 수정' : '＋ 새 아이템 추가'}</div>

          <label class="field-label">아이콘</label>
          <div class="emoji-picker" id="emoji-picker">
            ${EMOJIS.map(em => `<div class="emoji-chip ${em === cur.emoji ? 'selected' : ''}" data-em="${em}">${em}</div>`).join('')}
          </div>

          <label class="field-label">아이템 이름</label>
          <input class="field-input" id="f-name" value="${cur.item_name}" placeholder="예: 네오A 박테리아제" />

          <label class="field-label">총 용량</label>
          <div class="unit-row">
            <input class="field-input" id="f-amount" value="${cur.total_amount}" placeholder="예: 250" inputmode="decimal" />
            <select class="unit-select" id="f-unit">
              ${UNITS.map(u => `<option value="${u}" ${u === cur.unit ? 'selected' : ''}>${u}</option>`).join('')}
              <option value="__custom__">직접입력</option>
            </select>
          </div>
          <input class="field-input hidden" id="f-unit-custom" placeholder="단위 직접 입력" style="margin-top:8px;" />

          <label class="field-label">현재 잔량 (%)</label>
          <input class="field-input" id="f-stock" value="${cur.current_stock_pct}" type="number" min="0" max="100" />

          <label class="field-label">🛒 구매 날짜</label>
          <input class="field-input" id="f-purchase" value="${cur.purchase_date || today}" type="date" />

          <div class="modal-buttons">
            <button class="btn-cancel" id="s-cancel">취소</button>
            <button class="btn-confirm" id="s-save">${editing ? '수정' : '저장'}</button>
          </div>
        </div>
      </div>
    `;

    let selectedEmoji = cur.emoji;
    modalRoot.querySelectorAll('.emoji-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        modalRoot.querySelectorAll('.emoji-chip').forEach(c => c.classList.remove('selected'));
        chip.classList.add('selected');
        selectedEmoji = chip.dataset.em;
      });
    });

    // 단위 직접입력 토글
    const unitSel = modalRoot.querySelector('#f-unit');
    const unitCustom = modalRoot.querySelector('#f-unit-custom');
    unitSel.addEventListener('change', () => {
      if (unitSel.value === '__custom__') unitCustom.classList.remove('hidden');
      else unitCustom.classList.add('hidden');
    });

    modalRoot.querySelector('#s-cancel').addEventListener('click', () => router.back());
    modalRoot.querySelector('#sheet-overlay').addEventListener('click', (ev) => {
      if (ev.target.id === 'sheet-overlay') router.back();
    });

    modalRoot.querySelector('#s-save').addEventListener('click', async () => {
      const name = modalRoot.querySelector('#f-name').value.trim();
      if (!name) { showToast('이름을 입력해주세요'); return; }
      let unit = unitSel.value;
      if (unit === '__custom__') unit = unitCustom.value.trim() || '';
      const body = {
        emoji: selectedEmoji,
        item_name: name,
        total_amount: modalRoot.querySelector('#f-amount').value.trim(),
        unit,
        current_stock_pct: parseFloat(modalRoot.querySelector('#f-stock').value) || 0,
        purchase_date: modalRoot.querySelector('#f-purchase').value || '',
      };

      try {
        if (editing) await saveItem(cur.item_id, body, false);
        else {
          if (store.isGuest) guestAddItem({ ...body });
          else await api.addItem(body);
        }
        router.back();
        await loadInventory();
      } catch (e) { showToast(e.message || '저장 실패'); }
    });
  });
}

async function saveItem(id, body, silentReload) {
  if (store.isGuest) guestUpdateItem(id, body);
  else await api.updateItem(id, body);
}
