import { router } from './router.js';
import { settings } from './settings.js';
import { store } from './store.js';
import { api } from './api.js';
import { showStreakToast } from './components/toast.js';

import { renderAuth } from './pages/auth.js';
import { renderHome } from './pages/home.js';
import { renderInventory } from './pages/inventory.js';
import { renderSettings } from './pages/settings.js';
import { renderDebug } from './pages/debug.js';
import { renderStats } from './pages/stats.js';
import { renderDex } from './pages/dex.js';
import { renderFriends } from './pages/friends.js';
import { renderRanking } from './pages/ranking.js';

router.register('/', (root) => renderHome(root));
router.register('/auth/login', (root) => renderAuth(root, 'login'));
router.register('/auth/signup', (root) => renderAuth(root, 'signup'));
router.register('/auth/reset', (root) => renderAuth(root, 'reset'));
router.register('/inventory', (root) => renderInventory(root));
router.register('/stats', (root) => renderStats(root));
router.register('/settings', (root) => renderSettings(root));
router.register('/settings/debug', (root) => renderDebug(root));
router.register('/dex', (root) => renderDex(root));
router.register('/friends', (root) => renderFriends(root));
router.register('/ranking', (root) => renderRanking(root));

async function bootstrap() {
  settings.load();

  try {
    const res = await api.me();
    if (res.user) {
      store.setUser(res.user);
      // 서버 설정 동기화
      try {
        const s = (await api.getSettings()).settings;
        if (s) {
          settings.data.font_size = s.font_size || 'normal';
          settings.data.theme = (s.dark_mode === 'true') ? 'dark' : 'light';
          settings.data.animation_on = s.animation_on !== 'false';
          settings.data.debug_mode = s.debug_mode === 'true';
          settings.data.alert_time = s.alert_time || '09:00';
          try { settings.data.alerts = s.alerts ? JSON.parse(s.alerts) : ['09:00','19:00']; }
          catch { settings.data.alerts = ['09:00','19:00']; }
          settings.save(); settings.apply();
        }
      } catch {}
    } else {
      const hasGuest = store.loadGuestData();
      if (hasGuest) store.setGuest();
    }
  } catch (e) {
    console.warn('me() failed', e);
  }

  router.init();

  if (!store.user && location.pathname === '/') {
    router.navigate('/auth/login', { replace: true });
  }
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/service-worker.js').catch(console.warn);
}

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
  if (settings.data.theme === 'system') settings.apply();
});

bootstrap();

// 가입/로그인 시 스트릭 토스트 노출용 헬퍼 (auth.js에서 호출)
window.__showStreak = (streak) => {
  if (streak && streak.isNewDay && streak.reward > 0) {
    showStreakToast(streak.streak, streak.reward);
  }
};

window.__mz = { router, settings, store, api };
