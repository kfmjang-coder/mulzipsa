import { router } from '../router.js';

const TABS = [
  { path: '/', icon: '🏠', label: '홈' },
  { path: '/inventory', icon: '🎒', label: '창고' },
  { path: '/stats', icon: '📊', label: '통계' },
  { path: '/settings', icon: '⚙️', label: '설정' },
];

export function renderTabbar(activePath) {
  // 활성 탭 판정: 정확히 일치하거나 하위 경로
  const isActive = (p) => p === '/' ? activePath === '/' : activePath.startsWith(p);
  return `
    <nav class="tabbar">
      ${TABS.map(t => `
        <div class="tab-item ${isActive(t.path) ? 'active' : ''}" data-path="${t.path}">
          <span class="tab-icon">${t.icon}</span>
          <span>${t.label}</span>
        </div>
      `).join('')}
    </nav>
  `;
}

export function bindTabbar(root) {
  root.querySelectorAll('.tab-item').forEach(el => {
    el.addEventListener('click', () => {
      const p = el.dataset.path;
      if (p !== router.current) router.navigate(p);
    });
  });
}
