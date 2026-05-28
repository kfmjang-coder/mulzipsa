const { findOne, findAll, append, updateRow } = require('./sheetsClient');

// 출석 스트릭 체크 & 갱신. code='daily_login' 행을 사용.
async function checkInStreak(userId) {
  const today = new Date().toISOString().slice(0, 10);
  let rec = await findOne('Achievements', a => a.user_id === userId && a.code === 'daily_login');

  if (!rec) {
    rec = {
      ach_id: `a_${Date.now()}`, user_id: userId, code: 'daily_login',
      title: '출석', unlocked_at: today, streak_count: 1,
    };
    await append('Achievements', rec);
    return { streak: 1, isNewDay: true, reward: 10 };
  }

  const last = rec.unlocked_at;
  if (last === today) {
    return { streak: parseInt(rec.streak_count) || 1, isNewDay: false, reward: 0 };
  }

  const diff = Math.floor((new Date(today) - new Date(last)) / 86400000);
  let streak = parseInt(rec.streak_count) || 1;
  streak = diff === 1 ? streak + 1 : 1; // 연속이면 +1, 끊겼으면 리셋

  await updateRow('Achievements', a => a.ach_id === rec.ach_id, {
    unlocked_at: today, streak_count: streak,
  });

  const reward = 10 + Math.min(streak * 2, 30); // 스트릭 길수록 보너스(최대 40)
  return { streak, isNewDay: true, reward };
}

async function getStreak(userId) {
  const rec = await findOne('Achievements', a => a.user_id === userId && a.code === 'daily_login');
  return rec ? parseInt(rec.streak_count) || 0 : 0;
}

module.exports = { checkInStreak, getStreak };
