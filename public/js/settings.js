const SETTINGS_KEY = 'mz_settings';

const defaults = {
  theme: 'light',
  font_size: 'normal',
  animation_on: true,
  debug_mode: false,
  alerts: ['09:00', '19:00'],
};

export const settings = {
  data: { ...defaults },

  load() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (raw) this.data = { ...defaults, ...JSON.parse(raw) };
    } catch {}
    this.apply();
  },

  save() { localStorage.setItem(SETTINGS_KEY, JSON.stringify(this.data)); },

  set(key, value) { this.data[key] = value; this.save(); this.apply(); },

  apply() {
    const root = document.documentElement;
    const theme = this.data.theme === 'system'
      ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      : this.data.theme;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-font-size', this.data.font_size);
  },
};
