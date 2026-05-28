const GUEST_KEY = 'mz_guest_data';

export const store = {
  user: null,
  tank: null,
  isGuest: false,

  setUser(user) { this.user = user; this.isGuest = false; },
  setGuest() {
    this.isGuest = true;
    this.user = { user_id: 'guest', nickname: '사용자', avatar_emoji: '🐠' };
    if (!this.loadGuestData()) this.initGuestData();
  },

  initGuestData() {
    const data = {
      tank: {
        tank_id: 'guest_tank', name: '나의 첫 어항', level: 1, xp: 0, status: '🥰',
        water_temp: 26, light_hours: 6,
        last_cleaning_date: new Date().toISOString().slice(0, 10), fish_emoji: '🐠',
      },
      quests: [
        { routine_id: 'g_feed', category: 'feed', title: '🍚 사료 급여', description: '하루 2회', cycle_days: 1, xp_reward: 5, last_done_date: '' },
        { routine_id: 'g_wc', category: 'water_change', title: '🚰 주간 환수 레이드', description: '25% 환수', cycle_days: 7, xp_reward: 20, last_done_date: '' },
        { routine_id: 'g_check', category: 'check', title: '🌡 수온 체크', description: '히터 동작 확인', cycle_days: 1, xp_reward: 3, last_done_date: '' },
      ],
    };
    localStorage.setItem(GUEST_KEY, JSON.stringify(data));
    return data;
  },

  loadGuestData() {
    try { const raw = localStorage.getItem(GUEST_KEY); return raw ? JSON.parse(raw) : null; }
    catch { return null; }
  },

  saveGuestData(data) { localStorage.setItem(GUEST_KEY, JSON.stringify(data)); },
  clearGuestData() { localStorage.removeItem(GUEST_KEY); },
};
