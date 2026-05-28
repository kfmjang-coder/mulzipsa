export function showToast(msg) {
  const root = document.getElementById('toast-root');
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  root.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

export function showXpPopup(xp) {
  const root = document.getElementById('xp-popup-root');
  const el = document.createElement('div');
  el.className = 'xp-popup';
  el.textContent = `+${xp} XP 🎉`;
  root.appendChild(el);
  setTimeout(() => el.remove(), 1600);
}

export function showLevelUp(level) {
  const root = document.getElementById('modal-root');
  const wrap = document.createElement('div');
  wrap.className = 'level-up-popup';
  wrap.innerHTML = `<div class="lu-content">LEVEL UP!<div class="new-level">Lv. ${level}</div></div>`;
  root.appendChild(wrap);
  wrap.addEventListener('click', () => wrap.remove());
  setTimeout(() => wrap.remove(), 2500);
}

export function showStreakToast(streak, reward) {
  const root = document.getElementById('toast-root');
  const t = document.createElement('div');
  t.className = 'streak-toast';
  t.textContent = `🔥 ${streak}일 연속 출석! +${reward} XP`;
  root.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
