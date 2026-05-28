import { router } from '../router.js';
import { store } from '../store.js';
import { api } from '../api.js';
import { settings } from '../settings.js';
import { renderTabbar, bindTabbar } from '../components/tabbar.js';
import { showToast } from '../components/toast.js';

export async function renderSettings(root) {
  if (!store.user) { router.navigate('/auth/login', { replace: true }); return; }

  const s = settings.data;
  const isGuest = store.isGuest;

  root.innerHTML = `
    <div class="page-content">
      <div class="page-title" style="margin-bottom:16px;">⚙️ 설정</div>

      <div class="setting-group">
        <div class="setting-group-title">👤 프로필</div>
        <div class="setting-row">
          <div><div class="setting-label">닉네임</div><div class="setting-desc">어항이 부를 이름</div></div>
          <input class="setting-input" id="set-nickname" value="${store.user.nickname || '사용자'}" />
        </div>
        <div class="setting-row">
          <div><div class="setting-label">어항 이름</div><div class="setting-desc">메인 화면 표시</div></div>
          <input class="setting-input" id="set-tankname" value="${store.tank?.name || '나의 첫 어항'}" />
        </div>
        <div class="setting-row">
          <div><div class="setting-label">저장</div><div class="setting-desc">${isGuest ? '게스트는 로컬 저장' : '서버에 저장'}</div></div>
          <button class="debug-btn" id="save-profile">프로필 저장</button>
        </div>
      </div>

      <div class="setting-group">
        <div class="setting-group-title">🔤 표시</div>
        <div class="setting-row">
          <div><div class="setting-label">폰트 크기</div><div class="setting-desc">본문 기준</div></div>
          <div class="size-chips" id="font-chips">
            <div class="size-chip ${s.font_size==='small'?'active':''}" data-size="small">작게</div>
            <div class="size-chip ${s.font_size==='normal'?'active':''}" data-size="normal">보통</div>
            <div class="size-chip ${s.font_size==='large'?'active':''}" data-size="large">크게</div>
          </div>
        </div>
        <div class="setting-row">
          <div><div class="setting-label">다크 모드</div><div class="setting-desc">야간 가독성</div></div>
          <div class="toggle ${s.theme==='dark'?'on':''}" id="tg-dark"></div>
        </div>
        <div class="setting-row">
          <div><div class="setting-label">애니메이션</div><div class="setting-desc">물고기·기포 효과</div></div>
          <div class="toggle ${s.animation_on?'on':''}" id="tg-anim"></div>
        </div>
      </div>

      <div class="setting-group">
        <div class="setting-group-title">🔔 사료 알림 (여러 개 설정 가능)</div>
        <div id="alert-list"></div>
        <div class="setting-row" style="border-bottom:none;">
          <div><div class="setting-label">＋ 알림 추가</div><div class="setting-desc">오전·오후 등 원하는 만큼</div></div>
          <button class="debug-btn" id="add-alert">＋ 추가</button>
        </div>
      </div>

      <div class="setting-group">
        <div class="setting-group-title">🛠 개발자</div>
        <div class="setting-row">
          <div><div class="setting-label">디버그 모드 <span class="debug-badge">DEV</span></div><div class="setting-desc">XP·잔량 직접 조작</div></div>
          <div class="toggle ${s.debug_mode?'on':''}" id="tg-debug"></div>
        </div>
        <div class="setting-row" id="row-debug-panel" style="${s.debug_mode?'':'display:none;'}">
          <div><div class="setting-label">디버그 패널 열기</div><div class="setting-desc">테스트 도구</div></div>
          <button class="debug-btn" id="open-debug">패널 →</button>
        </div>
      </div>

      ${isGuest ? `
        <button class="btn-primary" id="upgrade-acc">👤 회원가입하고 데이터 지키기</button>
      ` : `
        <button class="logout-btn" id="logout-btn">로그아웃</button>
      `}
    </div>
    ${renderTabbar('/settings')}
  `;
  bindTabbar(root);

  // 폰트 크기
  root.querySelectorAll('#font-chips .size-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      root.querySelectorAll('#font-chips .size-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      settings.set('font_size', chip.dataset.size);
      syncServer({ font_size: chip.dataset.size });
    });
  });

  // 다크모드
  const tgDark = root.querySelector('#tg-dark');
  tgDark.addEventListener('click', () => {
    const on = tgDark.classList.toggle('on');
    settings.set('theme', on ? 'dark' : 'light');
    syncServer({ dark_mode: on });
  });

  // 애니메이션
  const tgAnim = root.querySelector('#tg-anim');
  tgAnim.addEventListener('click', () => {
    const on = tgAnim.classList.toggle('on');
    settings.set('animation_on', on);
    syncServer({ animation_on: on });
  });

  // 디버그 토글
  const tgDebug = root.querySelector('#tg-debug');
  tgDebug.addEventListener('click', () => {
    const on = tgDebug.classList.toggle('on');
    settings.set('debug_mode', on);
    root.querySelector('#row-debug-panel').style.display = on ? '' : 'none';
    syncServer({ debug_mode: on });
  });
  root.querySelector('#open-debug')?.addEventListener('click', () => router.navigate('/settings/debug'));

  // 다중 알림 관리
  let alertTimes = Array.isArray(settings.data.alerts) ? [...settings.data.alerts] : ['09:00', '19:00'];
  if (alertTimes.length === 0) alertTimes = ['09:00'];

  function renderAlerts() {
    const listEl = root.querySelector('#alert-list');
    listEl.innerHTML = alertTimes.map((t, i) => `
      <div class="setting-row">
        <div><div class="setting-label">알림 ${i + 1}</div><div class="setting-desc">${alertHint(t)}</div></div>
        <div style="display:flex;align-items:center;gap:6px;">
          <input class="setting-input" type="time" value="${t}" data-idx="${i}" />
          ${alertTimes.length > 1 ? `<button class="debug-btn danger" data-del="${i}" style="padding:6px 10px;">✕</button>` : ''}
        </div>
      </div>
    `).join('');

    listEl.querySelectorAll('input[type=time]').forEach(inp => {
      inp.addEventListener('change', (e) => {
        alertTimes[parseInt(e.target.dataset.idx)] = e.target.value;
        saveAlerts();
        renderAlerts();
      });
    });
    listEl.querySelectorAll('[data-del]').forEach(btn => {
      btn.addEventListener('click', () => {
        alertTimes.splice(parseInt(btn.dataset.del), 1);
        saveAlerts();
        renderAlerts();
        showToast('알림 삭제됨');
      });
    });
  }

  function alertHint(t) {
    const h = parseInt((t || '0').split(':')[0]);
    return h < 12 ? '오전' : (h < 18 ? '오후' : '저녁');
  }

  function saveAlerts() {
    settings.set('alerts', alertTimes);
    syncServer({ alerts: JSON.stringify(alertTimes) });
  }

  root.querySelector('#add-alert').addEventListener('click', () => {
    alertTimes.push('12:00');
    saveAlerts();
    renderAlerts();
    showToast('알림 추가됨');
  });

  renderAlerts();

  // 프로필 저장
  root.querySelector('#save-profile').addEventListener('click', async () => {
    const nickname = root.querySelector('#set-nickname').value.trim();
    const tank_name = root.querySelector('#set-tankname').value.trim();
    if (store.isGuest) {
      store.user.nickname = nickname;
      const data = store.loadGuestData();
      if (data.tank) data.tank.name = tank_name;
      store.saveGuestData(data);
      showToast('저장됐어요!');
    } else {
      try {
        await api.updateProfile({ nickname, tank_name });
        store.user.nickname = nickname;
        showToast('저장됐어요!');
      } catch (e) { showToast('저장 실패'); }
    }
  });

  // 로그아웃 / 업그레이드
  root.querySelector('#logout-btn')?.addEventListener('click', async () => {
    try { await api.logout(); } catch {}
    store.user = null; store.isGuest = false;
    router.navigate('/auth/login', { replace: true });
  });
  root.querySelector('#upgrade-acc')?.addEventListener('click', () => router.navigate('/auth/signup'));
}

function syncServer(patch) {
  if (store.isGuest) return; // 게스트는 로컬만
  api.updateSettings(patch).catch(() => {});
}
