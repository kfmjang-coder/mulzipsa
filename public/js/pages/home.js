import { router } from '../router.js';
import { store } from '../store.js';
import { api } from '../api.js';
import { settings } from '../settings.js';
import { renderTabbar, bindTabbar } from '../components/tabbar.js';
import { showToast, showXpPopup, showLevelUp } from '../components/toast.js';
import { guestDeductBacteria } from '../guestStore.js';

let speechTimer = null;
let currentSpeechIdx = 0;

export async function renderHome(root) {
  if (!store.user) { router.navigate('/auth/login', { replace: true }); return; }

  root.innerHTML = `
    <div class="page-content">
      <header class="home-header">
        <div class="greet-left">
          <div class="avatar">${(store.user.nickname || '사')[0]}</div>
          <div>
            <div class="greet-text">안녕, <b>${store.user.nickname || '사용자'}</b>님!</div>
            <div class="greet-sub" id="tank-name">로딩 중…</div>
          </div>
        </div>
        <div class="header-icons">
          <div class="icon-btn" id="stats-btn">📊</div>
        </div>
      </header>

      <div class="tank-card" id="tank-card">
        <div class="level-row">
          <span class="lv-badge" id="lv-badge">Lv. -</span>
          <div class="xp-bar"><div class="xp-fill" id="xp-fill"></div></div>
          <span class="xp-text" id="xp-text">- / -</span>
        </div>
        <div class="tank-visual" id="tank-visual">
          <span class="fish f1">🐠</span>
          <span class="fish f2">🐟</span>
          <span class="fish f3">🐡</span>
          <span class="bubble b1"></span>
          <span class="bubble b2"></span>
          <span class="bubble b3"></span>
          <span class="mood" id="mood">🥰</span>
          <div class="speech" id="speech">…</div>
        </div>
        <div class="debuff-banner hidden" id="debuff-banner"></div>
      </div>

      <div class="section-title">📜 오늘의 퀘스트</div>
      <div id="quest-list"></div>
    </div>
    ${renderTabbar('/')}
  `;
  bindTabbar(root);

  // 애니메이션 off 설정 반영
  if (!settings.data.animation_on) {
    root.querySelectorAll('.fish, .bubble, .mood').forEach(el => el.style.animation = 'none');
  }

  await loadTank();
  await loadQuests();

  root.querySelector('#stats-btn').addEventListener('click', () => router.navigate('/stats'));
}

async function loadTank() {
  let tank;
  if (store.isGuest) {
    const data = store.loadGuestData();
    tank = data.tank;
    tank.level = Math.floor(tank.xp / 100) + 1;
    tank.currentXp = tank.xp % 100;
    tank.nextLevelXp = tank.level * 100;
    tank.status = evalGuestStatus(tank);
    tank.debuff = guestDebuff(tank.status);
    tank.speeches = getGuestSpeeches(tank.status);
  } else {
    try { const res = await api.getMyTank(); tank = res.tank; }
    catch (e) { console.error(e); return; }
  }

  store.tank = tank;
  const $ = id => document.getElementById(id);
  $('tank-name').textContent = tank.name;
  $('lv-badge').textContent = `Lv. ${tank.level}`;
  $('xp-fill').style.width = `${(tank.currentXp / tank.nextLevelXp) * 100}%`;
  $('xp-text').textContent = `${tank.currentXp} / ${tank.nextLevelXp}`;
  $('mood').textContent = tank.status;

  const card = $('tank-card');
  const banner = $('debuff-banner');
  card.classList.remove('debuff-algae', 'debuff-temp');
  if (tank.debuff?.type === 'algae') {
    card.classList.add('debuff-algae');
    banner.textContent = '🦠 이끼 디버프 발동!';
    banner.classList.remove('hidden');
  } else if (tank.debuff?.type === 'temp') {
    card.classList.add('debuff-temp');
    banner.textContent = '🥶 수온 위험!';
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }

  if (settings.data.animation_on) startSpeechRotation(tank.speeches || ['…']);
  else document.getElementById('speech').textContent = (tank.speeches || ['…'])[0];
}

function evalGuestStatus(tank) {
  const temp = parseFloat(tank.water_temp) || 26;
  const light = parseFloat(tank.light_hours) || 6;
  if (temp < 22 || temp > 30) return '🥶';
  if (light > 8) return '🤢';
  if (light > 6) return '😐';
  return '🥰';
}
function guestDebuff(status) {
  if (status === '🤢') return { type: 'algae' };
  if (status === '🥶') return { type: 'temp' };
  return null;
}

function startSpeechRotation(speeches) {
  if (speechTimer) clearInterval(speechTimer);
  currentSpeechIdx = 0;
  const el = document.getElementById('speech');
  if (!el) return;
  el.textContent = speeches[0];
  if (speeches.length <= 1) return;
  speechTimer = setInterval(() => {
    const el2 = document.getElementById('speech');
    if (!el2) { clearInterval(speechTimer); return; }
    currentSpeechIdx = (currentSpeechIdx + 1) % speeches.length;
    el2.style.opacity = '0';
    setTimeout(() => { el2.textContent = speeches[currentSpeechIdx]; el2.style.opacity = '1'; }, 400);
  }, 5000);
}

async function loadQuests() {
  let quests = [];
  if (store.isGuest) {
    const data = store.loadGuestData();
    const today = new Date().toISOString().slice(0, 10);
    quests = data.quests.map(q => {
      const last = q.last_done_date;
      let due = true;
      if (last) {
        const days = Math.floor((new Date(today) - new Date(last)) / 86400000);
        due = days >= q.cycle_days;
      }
      return { ...q, due };
    });
  } else {
    try { quests = (await api.getTodayQuests()).quests; }
    catch (e) { console.error(e); return; }
  }

  const list = document.getElementById('quest-list');
  if (!list) return;
  if (quests.length === 0) {
    list.innerHTML = '<div class="text-secondary" style="text-align:center;padding:20px;">오늘 할 퀘스트가 없어요!</div>';
    return;
  }

  list.innerHTML = quests.map(q => `
    <div class="quest-item ${!q.due ? 'done' : ''}" data-id="${q.routine_id}" data-category="${q.category}" data-xp="${q.xp_reward}">
      <div class="quest-info">
        <div class="quest-title">${q.title}</div>
        <div class="quest-desc">${q.description || ''}</div>
      </div>
      <div class="quest-actions">
        <span class="xp-pill">+${q.xp_reward}</span>
        <button class="q-btn ${!q.due ? 'done' : ''}" ${!q.due ? 'disabled' : ''}>${q.due ? '완료' : '✓'}</button>
      </div>
    </div>
  `).join('');

  list.querySelectorAll('.quest-item').forEach(el => {
    const btn = el.querySelector('.q-btn');
    if (btn.disabled) return;
    btn.addEventListener('click', () => handleQuestClick(el));
  });
}

function handleQuestClick(el) {
  const id = el.dataset.id;
  const category = el.dataset.category;
  const xp = parseInt(el.dataset.xp);
  if (category === 'water_change') openWaterChangeModal(id, xp);
  else completeQuest(id, xp, el);
}

async function completeQuest(id, xp, el) {
  if (store.isGuest) return completeGuestQuest(id, xp, el);
  try {
    const res = await api.completeQuest(id);
    showXpPopup(res.xpGained);
    if (res.leveledUp) showLevelUp(res.levelInfo.level);
    el.classList.add('done');
    el.querySelector('.q-btn').disabled = true;
    await loadTank();
  } catch (err) { showToast(err.message || '오류'); }
}

function completeGuestQuest(id, xp, el) {
  const data = store.loadGuestData();
  const today = new Date().toISOString().slice(0, 10);
  const quest = data.quests.find(q => q.routine_id === id);
  if (!quest) return;
  quest.last_done_date = today;
  const beforeLv = Math.floor(data.tank.xp / 100) + 1;
  data.tank.xp += xp;
  const afterLv = Math.floor(data.tank.xp / 100) + 1;
  store.saveGuestData(data);
  showXpPopup(xp);
  if (afterLv > beforeLv) showLevelUp(afterLv);
  el.classList.add('done');
  el.querySelector('.q-btn').disabled = true;
  loadTank();
}

function openWaterChangeModal(routineId, xp) {
  const currentTemp = store.tank?.water_temp || 26;
  router.openModal((modalRoot) => {
    modalRoot.innerHTML = `
      <div class="modal-overlay" id="modal-overlay">
        <div class="modal-box">
          <div class="modal-title">⚠️ 잠깐!</div>
          <div class="modal-body">새로 넣을 물의 온도(<b>수온 스윙 방지</b>)를 확인하셨나요?</div>
          <div class="modal-temp">🌡 현재 어항 ${currentTemp}°C</div>
          <div class="modal-input-row">새 물 온도
            <input type="number" class="modal-input" id="new-temp" value="${currentTemp}" step="0.5" min="0" max="40" />°C
          </div>
          <div class="modal-buttons">
            <button class="btn-cancel" id="m-cancel">취소</button>
            <button class="btn-confirm" id="m-confirm">✅ 확인 완료</button>
          </div>
        </div>
      </div>
    `;
    modalRoot.querySelector('#m-cancel').addEventListener('click', () => router.back());
    modalRoot.querySelector('#modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') router.back();
    });
    modalRoot.querySelector('#m-confirm').addEventListener('click', async () => {
      const newTemp = parseFloat(modalRoot.querySelector('#new-temp').value);
      const diff = Math.abs(currentTemp - newTemp);
      if (diff > 2) { showToast(`⚠️ 수온차 ${diff.toFixed(1)}°C! 너무 차이나요`); return; }

      if (store.isGuest) {
        const data = store.loadGuestData();
        const today = new Date().toISOString().slice(0, 10);
        const q = data.quests.find(q => q.routine_id === routineId);
        if (q) q.last_done_date = today;
        const beforeLv = Math.floor(data.tank.xp / 100) + 1;
        data.tank.xp += xp;
        data.tank.water_temp = newTemp;
        data.tank.last_cleaning_date = today;
        const afterLv = Math.floor(data.tank.xp / 100) + 1;
        store.saveGuestData(data);
        const bact = guestDeductBacteria();
        router.back();
        showXpPopup(xp);
        if (afterLv > beforeLv) showLevelUp(afterLv);
        if (bact) showToast(`💊 ${bact.item_name} ${bact.newStock}%${bact.low ? ' ⚠️부족!' : ''}`);
        await loadTank();
        await loadQuests();
      } else {
        try {
          const res = await api.completeWaterChange({ newWaterTemp: newTemp, confirmed: true });
          router.back();
          showXpPopup(res.xpGained);
          if (res.leveledUp) showLevelUp(res.levelInfo.level);
          if (res.bacteria) showToast(`💊 ${res.bacteria.item_name} ${res.bacteria.newStock}%${res.bacteria.low ? ' ⚠️부족!' : ''}`);
          await loadTank();
          await loadQuests();
        } catch (err) { showToast(err.message || '오류'); }
      }
    });
  });
}

function getGuestSpeeches(status) {
  const pool = {
    '🥰': ['오늘도 챙겨줘서 고마워요~', '물이 반짝반짝해요! ✨', '구피들이 행복해해요 💕'],
    '😐': ['슬슬 환수 생각나요…', '오늘 사료는 드셨나요?', '심심해요…'],
    '🤢': ['으악, 이끼가 자라고 있어요!', '조명 시간 좀 줄여줄래요?'],
    '🥶': ['추워요!! 히터 확인 부탁해요', '수온이 너무 낮아요 🥶'],
  };
  return pool[status] || pool['🥰'];
}
