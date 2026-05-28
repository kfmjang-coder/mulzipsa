import { router } from '../router.js';
import { store } from '../store.js';
import { api } from '../api.js';
import { showToast } from '../components/toast.js';

export async function renderFriends(root) {
  if (!store.user) { router.navigate('/auth/login', { replace: true }); return; }

  // 게스트는 친구 기능 불가 → 가입 유도
  if (store.isGuest) {
    root.innerHTML = `
      <div class="page-content">
        <div class="page-header">
          <button class="back-btn" id="back">←</button>
          <div class="page-title">👥 친구 어항</div>
        </div>
        <div class="upsell-card">
          <div class="us-emoji">👥</div>
          <div class="us-title">친구 기능은 회원 전용이에요</div>
          <div class="us-desc">친구 어항을 방문하고 내 어항을 자랑하려면<br/>회원가입이 필요해요. 게스트 진행도는 그대로 유지돼요!</div>
          <button class="btn-primary" id="go-signup">회원가입하기</button>
        </div>
      </div>
    `;
    root.querySelector('#back').addEventListener('click', () => router.back());
    root.querySelector('#go-signup').addEventListener('click', () => router.navigate('/auth/signup'));
    return;
  }

  let myCode = '------';
  let friends = [];
  try {
    myCode = (await api.getFriendCode()).code;
    friends = (await api.getFriends()).friends;
  } catch (e) { console.error(e); }

  root.innerHTML = `
    <div class="page-content">
      <div class="page-header">
        <button class="back-btn" id="back">←</button>
        <div class="page-title">👥 친구 어항</div>
      </div>

      <div class="friend-code-card">
        <div class="friend-code-label">🔑 내 어항 공유 코드 (친구에게 알려주세요)</div>
        <div class="friend-code-value" id="my-code">${myCode}</div>
        <div class="friend-visit-row">
          <input id="visit-code" placeholder="친구 코드 입력" maxlength="8" />
          <button class="friend-visit-btn" id="visit-btn">방문</button>
        </div>
      </div>

      <div class="section-title">🏠 방문한 어항</div>
      <div id="friend-list">
        ${friends.length === 0 ? '<div class="text-secondary" style="text-align:center;padding:20px;">아직 방문한 친구가 없어요</div>' : ''}
      </div>
    </div>
  `;
  root.querySelector('#back').addEventListener('click', () => router.back());

  // 코드 복사
  root.querySelector('#my-code').addEventListener('click', () => {
    navigator.clipboard?.writeText(myCode).then(() => showToast('코드 복사됨!')).catch(() => {});
  });

  // 친구 목록 렌더
  const listEl = root.querySelector('#friend-list');
  friends.forEach(f => {
    const card = document.createElement('div');
    card.className = 'friend-card';
    card.innerHTML = `
      <span class="f-fish">🐠</span>
      <div class="f-info">
        <div class="f-name">${f.nickname}</div>
        <div class="f-meta">코드 ${f.code}</div>
      </div>
      <button class="f-visit" data-code="${f.code}">방문 →</button>
    `;
    card.querySelector('.f-visit').addEventListener('click', () => visitFriend(f.code));
    listEl.appendChild(card);
  });

  // 방문 버튼
  root.querySelector('#visit-btn').addEventListener('click', () => {
    const code = root.querySelector('#visit-code').value.trim();
    if (!code) { showToast('코드를 입력해주세요'); return; }
    visitFriend(code);
  });
}

async function visitFriend(code) {
  try {
    const res = await api.visitFriend(code);
    showFriendTank(res.friend);
  } catch (e) {
    showToast(e.message || '방문 실패');
  }
}

function showFriendTank(friend) {
  router.openModal((modalRoot) => {
    modalRoot.innerHTML = `
      <div class="modal-overlay" id="ov">
        <div class="modal-box">
          <div class="sheet-title">${friend.nickname}님의 어항</div>
          <div class="friend-tank-preview">
            <span class="ff">${friend.fish_emoji}</span>
            <span class="ff" style="left:55%;top:55%;font-size:20px;">${friend.fish_emoji}</span>
            <span class="fm">${friend.status}</span>
          </div>
          <div style="font-size:14px;font-weight:500;">${friend.tank_name}</div>
          <div class="text-secondary" style="font-size:12px;margin-top:4px;">Lv.${friend.level} · 수온 ${friend.water_temp}°C</div>
          <div class="modal-buttons">
            <button class="btn-confirm" id="close" style="flex:1;">구경 완료 👋</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector('#close').addEventListener('click', () => router.back());
    modalRoot.querySelector('#ov').addEventListener('click', (e) => { if (e.target.id === 'ov') router.back(); });
  });
}
