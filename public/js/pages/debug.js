import { router } from '../router.js';
import { store } from '../store.js';
import { api } from '../api.js';
import { showToast } from '../components/toast.js';

export async function renderDebug(root) {
  if (!store.user) { router.navigate('/auth/login', { replace: true }); return; }

  let tank = store.tank;
  if (!store.isGuest && !tank) {
    try { tank = (await api.getMyTank()).tank; store.tank = tank; } catch {}
  }
  if (store.isGuest) {
    const d = store.loadGuestData();
    tank = d.tank;
  }

  root.innerHTML = `
    <div class="page-content">
      <div class="page-header">
        <button class="back-btn" id="back">←</button>
        <div class="page-title">🛠 디버그 패널</div>
      </div>

      <div class="debug-card">
        <div class="setting-label" style="margin-bottom:8px;">어항 상태 조작</div>
        <div class="debug-row">
          <label>XP</label>
          <input id="d-xp" type="number" value="${tank?.xp || 0}" />
        </div>
        <div class="debug-row">
          <label>수온(°C)</label>
          <input id="d-temp" type="number" step="0.5" value="${tank?.water_temp || 26}" />
        </div>
        <div class="debug-row">
          <label>조명(h)</label>
          <input id="d-light" type="number" value="${tank?.light_hours || 6}" />
        </div>
        <button class="debug-btn" id="apply" style="width:100%;margin-top:6px;">적용</button>
      </div>

      <div class="debug-card">
        <div class="setting-label" style="margin-bottom:8px;">빠른 액션</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="debug-btn" id="add50">+50 XP</button>
          <button class="debug-btn" id="cold">수온 18°C (🥶)</button>
          <button class="debug-btn" id="algae">조명 10h (🤢)</button>
          <button class="debug-btn danger" id="reset">게스트 초기화</button>
        </div>
      </div>

      <div class="debug-card">
        <div class="setting-label" style="margin-bottom:8px;">현재 상태</div>
        <div class="debug-mono" id="state-dump">로딩…</div>
      </div>
    </div>
  `;

  root.querySelector('#back').addEventListener('click', () => router.back());

  const dump = () => {
    const t = store.isGuest ? store.loadGuestData().tank : store.tank;
    document.getElementById('state-dump').textContent = JSON.stringify(t, null, 2);
  };
  dump();

  const apply = async (patch) => {
    if (store.isGuest) {
      const d = store.loadGuestData();
      Object.assign(d.tank, patch);
      store.saveGuestData(d);
      store.tank = d.tank;
    } else {
      try { const r = await api.updateTank(patch); store.tank = r.tank; }
      catch (e) { showToast('실패: ' + (e.message || '')); return; }
    }
    dump();
    showToast('적용됨!');
  };

  root.querySelector('#apply').addEventListener('click', () => apply({
    xp: parseInt(root.querySelector('#d-xp').value) || 0,
    water_temp: parseFloat(root.querySelector('#d-temp').value) || 26,
    light_hours: parseInt(root.querySelector('#d-light').value) || 6,
  }));

  root.querySelector('#add50').addEventListener('click', () => {
    const cur = store.isGuest ? store.loadGuestData().tank : store.tank;
    apply({ xp: (parseInt(cur.xp) || 0) + 50 });
  });
  root.querySelector('#cold').addEventListener('click', () => apply({ water_temp: 18 }));
  root.querySelector('#algae').addEventListener('click', () => apply({ light_hours: 10 }));
  root.querySelector('#reset').addEventListener('click', () => {
    if (store.isGuest) {
      store.clearGuestData();
      store.initGuestData();
      store.tank = store.loadGuestData().tank;
      dump();
      showToast('게스트 데이터 초기화됨');
    } else {
      showToast('회원 계정은 초기화 불가');
    }
  });
}
