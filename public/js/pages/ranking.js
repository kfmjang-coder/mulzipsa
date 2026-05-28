import { router } from '../router.js';
import { store } from '../store.js';
import { api } from '../api.js';
import { showToast } from '../components/toast.js';

export async function renderRanking(root) {
  if (!store.user) { router.navigate('/auth/login', { replace: true }); return; }

  if (store.isGuest) {
    root.innerHTML = `
      <div class="page-content">
        <div class="page-header">
          <button class="back-btn" id="back">←</button>
          <div class="page-title">🥇 랭킹</div>
        </div>
        <div class="upsell-card">
          <div class="us-emoji">🥇</div>
          <div class="us-title">랭킹은 회원 전용이에요</div>
          <div class="us-desc">전체 집사들과 경쟁하려면 회원가입이 필요해요.<br/>지금 가입하면 게스트 진행도가 그대로 반영돼요!</div>
          <button class="btn-primary" id="go-signup">회원가입하기</button>
        </div>
      </div>
    `;
    root.querySelector('#back').addEventListener('click', () => router.back());
    root.querySelector('#go-signup').addEventListener('click', () => router.navigate('/auth/signup'));
    return;
  }

  let data;
  try { data = await api.getRanking(); }
  catch (e) { console.error(e); showToast('랭킹 로드 실패'); return; }

  root.innerHTML = `
    <div class="page-content">
      <div class="page-header">
        <button class="back-btn" id="back">←</button>
        <div class="page-title">🥇 랭킹</div>
      </div>

      ${data.myRank ? `
        <div class="my-rank-banner">
          <div class="mr-rank">${data.myRank.rank}위</div>
          <div class="mr-sub">전체 ${data.myRank.total}명 중 · Lv.${data.myRank.level} (${data.myRank.xp} XP)</div>
        </div>
      ` : ''}

      <div class="section-title">🏆 TOP 20</div>
      ${data.top.map(r => `
        <div class="rank-item ${r.isMe ? 'me' : ''}">
          <div class="rank-num ${r.rank <= 3 ? 'top' + r.rank : ''}">${medal(r.rank)}</div>
          <span class="rank-fish">${r.fish_emoji}</span>
          <div class="rank-info">
            <div class="rank-name">${r.nickname}${r.isMe ? ' (나)' : ''}</div>
            <div class="rank-tank">${r.tank_name}</div>
          </div>
          <div class="rank-level">Lv.${r.level}</div>
        </div>
      `).join('')}
    </div>
  `;
  root.querySelector('#back').addEventListener('click', () => router.back());
}

function medal(rank) {
  if (rank === 1) return '🥇';
  if (rank === 2) return '🥈';
  if (rank === 3) return '🥉';
  return rank;
}
