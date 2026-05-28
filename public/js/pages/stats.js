import { router } from '../router.js';
import { store } from '../store.js';
import { api } from '../api.js';
import { renderTabbar, bindTabbar } from '../components/tabbar.js';
import { analyzeInventory } from '../invAnalysis.js';

export async function renderStats(root) {
  if (!store.user) { router.navigate('/auth/login', { replace: true }); return; }

  let tank = store.tank;
  let items = [];
  let streak = 0;

  if (store.isGuest) {
    const d = store.loadGuestData();
    tank = d.tank;
    items = d.inventory || [];
    tank.level = Math.floor(tank.xp / 100) + 1;
    streak = parseInt(localStorage.getItem('mz_guest_streak') || '1');
  } else {
    try {
      const r = await api.getMyTank(); tank = r.tank; store.tank = tank;
      items = (await api.getInventory()).items;
    } catch (e) { console.error(e); }
  }

  const lowCount = items.filter(i => (parseFloat(i.current_stock_pct) || 0) <= 15).length;
  const analysis = analyzeInventory(items);

  root.innerHTML = `
    <div class="page-content">
      <div class="page-title" style="margin-bottom:16px;">📊 통계</div>

      <div class="streak-big">
        <div class="num">🔥 ${streak}일</div>
        <div class="lbl">연속 출석 중!</div>
      </div>

      <div class="stat-grid">
        <div class="stat-card">
          <div class="stat-value">Lv.${tank?.level || 1}</div>
          <div class="stat-label">어항 레벨</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${tank?.xp || 0}</div>
          <div class="stat-label">누적 XP</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${items.length}</div>
          <div class="stat-label">보유 아이템</div>
        </div>
        <div class="stat-card">
          <div class="stat-value" style="${lowCount>0?'color:var(--color-danger);':''}">${lowCount}</div>
          <div class="stat-label">부족 아이템</div>
        </div>
      </div>

      <div class="setting-group">
        <div class="setting-group-title">🎮 더보기</div>
        <div class="setting-row" id="go-dex" style="cursor:pointer;">
          <div><div class="setting-label">🏆 도감 / 업적</div><div class="setting-desc">달성한 업적 모아보기</div></div>
          <div style="color:var(--text-tertiary);">→</div>
        </div>
        <div class="setting-row" id="go-friends" style="cursor:pointer;">
          <div><div class="setting-label">👥 친구 어항</div><div class="setting-desc">친구 어항 방문하기</div></div>
          <div style="color:var(--text-tertiary);">→</div>
        </div>
        <div class="setting-row" id="go-ranking" style="cursor:pointer;">
          <div><div class="setting-label">🥇 랭킹</div><div class="setting-desc">전체 집사 순위</div></div>
          <div style="color:var(--text-tertiary);">→</div>
        </div>
      </div>

      ${analysis.warnings.length > 0 ? `
        <div class="setting-group">
          <div class="setting-group-title">⏳ 유통기한 경고</div>
          ${analysis.warnings.map(w => `
            <div class="setting-row">
              <div class="setting-label">${w.emoji} ${w.item_name}</div>
              <div style="font-size:11px;color:${w.expiry_warning.level === 'danger' ? 'var(--color-danger)' : '#BA7517'};">${w.expiry_warning.message}</div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      ${analysis.oldest ? `
        <div class="setting-group">
          <div class="setting-group-title">📦 가장 오래된 아이템</div>
          <div class="setting-row">
            <div class="setting-label">${analysis.oldest.emoji} ${analysis.oldest.item_name}</div>
            <div style="font-size:12px;color:var(--text-secondary);">${analysis.oldest.elapsed_days}일 전 구매</div>
          </div>
          ${analysis.oldest.consumption ? `
          <div class="setting-row">
            <div><div class="setting-desc">소비 속도</div></div>
            <div style="font-size:11px;color:var(--text-secondary);">${analysis.oldest.consumption.message}</div>
          </div>` : ''}
        </div>
      ` : ''}

      <div class="setting-group">
        <div class="setting-group-title">🐠 어항 정보</div>
        <div class="setting-row"><div class="setting-label">상태</div><div>${tank?.status || '🥰'}</div></div>
        <div class="setting-row"><div class="setting-label">수온</div><div>${tank?.water_temp || 26}°C</div></div>
        <div class="setting-row"><div class="setting-label">조명 시간</div><div>${tank?.light_hours || 6}h</div></div>
      </div>

      ${lowCount > 0 ? `
        <div class="setting-group">
          <div class="setting-group-title">⚠️ 보충 필요</div>
          ${items.filter(i => (parseFloat(i.current_stock_pct)||0) <= 15).map(i => `
            <div class="setting-row">
              <div class="setting-label">${i.emoji || '📦'} ${i.item_name}</div>
              <div style="color:var(--color-danger);font-family:var(--font-game);">${i.current_stock_pct}%</div>
            </div>
          `).join('')}
        </div>
      ` : ''}
    </div>
    ${renderTabbar('/stats')}
  `;
  bindTabbar(root);

  root.querySelector('#go-dex')?.addEventListener('click', () => router.navigate('/dex'));
  root.querySelector('#go-friends')?.addEventListener('click', () => router.navigate('/friends'));
  root.querySelector('#go-ranking')?.addEventListener('click', () => router.navigate('/ranking'));
}
