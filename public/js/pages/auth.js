import { router } from '../router.js';
import { store } from '../store.js';
import { api } from '../api.js';

export function renderAuth(root, mode = 'login') {
  // 비밀번호 재설정 모드
  if (mode === 'reset') return renderReset(root);

  root.innerHTML = `
    <div class="auth-wrap">
      <div class="splash">
        <div class="splash-logo">🐠</div>
        <h1>물집사</h1>
        <p>내 어항을 다마고치처럼~</p>
      </div>
      <div class="auth-tabs">
        <div class="auth-tab ${mode === 'login' ? 'active' : ''}" data-mode="login">로그인</div>
        <div class="auth-tab ${mode === 'signup' ? 'active' : ''}" data-mode="signup">회원가입</div>
      </div>
      <form id="auth-form">
        ${mode === 'signup' ? `
          <label class="field-label">닉네임</label>
          <input class="field-input" name="nickname" placeholder="어항이 부를 이름" required minlength="2" />
        ` : ''}
        <label class="field-label">이메일</label>
        <input class="field-input" name="email" type="email" placeholder="you@example.com" required />
        <label class="field-label">비밀번호</label>
        <input class="field-input" name="password" type="password" placeholder="6자 이상" required minlength="6" />
        <div id="auth-error"></div>
        <button class="btn-primary" type="submit">${mode === 'signup' ? '가입하고 시작하기' : '로그인'}</button>
      </form>
      <button class="btn-secondary" id="guest-btn">👻 게스트로 둘러보기</button>
      <div class="auth-footer">
        ${mode === 'login'
          ? '처음이신가요? <a id="to-signup">회원가입</a> · <a id="to-reset">비밀번호 찾기</a>'
          : '이미 계정이 있나요? <a id="to-login">로그인</a>'}
      </div>
    </div>
  `;

  root.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      router.navigate(tab.dataset.mode === 'signup' ? '/auth/signup' : '/auth/login');
    });
  });
  root.querySelector('#to-signup')?.addEventListener('click', () => router.navigate('/auth/signup'));
  root.querySelector('#to-login')?.addEventListener('click', () => router.navigate('/auth/login'));
  root.querySelector('#to-reset')?.addEventListener('click', () => router.navigate('/auth/reset'));

  root.querySelector('#guest-btn').addEventListener('click', () => {
    store.setGuest();
    router.navigate('/', { replace: true });
  });

  root.querySelector('#auth-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = root.querySelector('#auth-error');
    errEl.innerHTML = '';
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd);
    try {
      const res = mode === 'signup' ? await api.signup(body) : await api.login(body);
      store.setUser(res.user);
      store.clearGuestData();
      if (res.streak && window.__showStreak) window.__showStreak(res.streak);
      router.navigate('/', { replace: true });
    } catch (err) {
      errEl.innerHTML = `<div class="error-msg">${err.message || '오류가 발생했어요'}</div>`;
    }
  });
}

// 비밀번호 재설정 화면
function renderReset(root) {
  root.innerHTML = `
    <div class="auth-wrap">
      <div class="splash">
        <div class="splash-logo">🔑</div>
        <h1>비밀번호 찾기</h1>
        <p>가입할 때 정한 닉네임으로 본인 확인해요</p>
      </div>
      <form id="reset-form">
        <label class="field-label">이메일</label>
        <input class="field-input" name="email" type="email" placeholder="가입한 이메일" required />
        <label class="field-label">닉네임 (본인 확인용)</label>
        <input class="field-input" name="nickname" placeholder="가입 시 정한 닉네임" required />
        <label class="field-label">새 비밀번호</label>
        <input class="field-input" name="newPassword" type="password" placeholder="6자 이상" required minlength="6" />
        <div id="reset-error"></div>
        <div id="reset-success"></div>
        <button class="btn-primary" type="submit">비밀번호 변경</button>
      </form>
      <div class="auth-footer"><a id="back-login">← 로그인으로 돌아가기</a></div>
    </div>
  `;

  root.querySelector('#back-login').addEventListener('click', () => router.navigate('/auth/login'));

  root.querySelector('#reset-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = root.querySelector('#reset-error');
    const okEl = root.querySelector('#reset-success');
    errEl.innerHTML = ''; okEl.innerHTML = '';
    const fd = new FormData(e.target);
    const body = Object.fromEntries(fd);
    try {
      const res = await api.resetPassword(body);
      okEl.innerHTML = `<div class="error-msg" style="background:#EAF3DE;color:#27500A;">${res.message}</div>`;
      setTimeout(() => router.navigate('/auth/login'), 1800);
    } catch (err) {
      errEl.innerHTML = `<div class="error-msg">${err.message || '오류가 발생했어요'}</div>`;
    }
  });
}
