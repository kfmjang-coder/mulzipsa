import { router } from '../router.js';
import { store } from '../store.js';
import { api } from '../api.js';
import { showToast } from '../components/toast.js';
import { guestInventory, guestStreak } from '../guestStore.js';

// 게스트용 업적 정의 (서버 achievements.js와 동일 구조)
const GUEST_ACH = [
  { code: 'first_login', emoji: '🎉', title: '첫 발걸음', desc: '물집사에 오신 걸 환영해요', check: () => true },
  { code: 'first_feed', emoji: '🍚', title: '첫 사료', desc: '처음으로 사료를 줬어요', check: (s) => s.feedDone },
  { code: 'first_wc', emoji: '🚰', title: '첫 환수', desc: '처음으로 물을 갈았어요', check: (s) => s.wcDone },
  { code: 'level_3', emoji: '🥉', title: '초보 집사', desc: '레벨 3 달성', check: (s) => s.level >= 3 },
  { code: 'level_5', emoji: '🥈', title: '능숙한 집사', desc: '레벨 5 달성', check: (s) => s.level >= 5 },
  { code: 'level_10', emoji: '🥇', title: '마스터 집사', desc: '레벨 10 달성', check: (s) => s.level >= 10 },
  { code: 'streak_3', emoji: '🔥', title: '삼일 정성', desc: '3일 연속 출석', check: (s) => s.streak >= 3 },
  { code: 'streak_7', emoji: '⚡', title: '일주일 개근', desc: '7일 연속 출석', check: (s) => s.streak >= 7 },
  { code: 'stock_full', emoji: '📦', title: '창고지기', desc: '아이템 3종 이상', check: (s) => s.itemCount >= 3 },
];

export async function renderDex(root) {
  if (!store.user) { router.navigate('/auth/login', { replace: true }); return; }

  let data;
  if (store.isGuest) {
    const gd = store.loadGuestData();
    const level = Math.floor((gd.tank.xp || 0) / 100) + 1;
    const feedDone = gd.quests.some(q => q.category === 'feed' && q.last_done_date);
    const wcDone = gd.quests.some(q => q.category === 'water_change' && q.last_done_date);
    const stats = { level, streak: guestStreak(), itemCount: guestInventory().length, feedDone, wcDone };
    const list = GUEST_ACH.map(a => ({ code: a.code, emoji: a.emoji, title: a.title, desc: a.desc, unlocked: a.check(stats) }));
    const unlocked = list.filter(a => a.unlocked).length;
    data = { achievements: list, unlockedCount: unlocked, total: list.length, title: titleFor(level) };
  } else {
    try { data = (await api.getDex()); }
    catch (e) { console.error(e); showToast('도감 로드 실패'); return; }
  }

  const pct = Math.round((data.unlockedCount / data.total) * 100);

  root.innerHTML = `
    <div class="page-content">
      <div class="page-header">
        <button class="back-btn" id="back">←</button>
        <div class="page-title">🏆 도감</div>
      </div>

      <div class="dex-header-card">
        <div class="dex-title-badge">${data.title || '새내기 집사'}</div>
        <div class="dex-progress">업적 ${data.unlockedCount} / ${data.total} 해금</div>
        <div class="dex-progress-bar"><div class="dex-progress-fill" style="width:${pct}%"></div></div>
      </div>

      <div class="dex-grid">
        ${data.achievements.map(a => `
          <div class="dex-item ${a.unlocked ? 'unlocked' : 'locked'}">
            <div class="dex-lock-icon">${a.unlocked ? '✨' : '🔒'}</div>
            <div class="dex-emoji">${a.unlocked ? a.emoji : '❓'}</div>
            <div class="dex-name">${a.unlocked ? a.title : '???'}</div>
            <div class="dex-desc">${a.desc}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  root.querySelector('#back').addEventListener('click', () => router.back());
}

function titleFor(level) {
  if (level >= 10) return '마스터 집사';
  if (level >= 5) return '능숙한 집사';
  if (level >= 3) return '초보 집사';
  return '새내기 집사';
}
