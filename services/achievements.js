// 업적 정의 (도감). code 기준으로 해금 여부 판정.
const ACHIEVEMENTS = [
  { code: 'first_login',   emoji: '🎉', title: '첫 발걸음',     desc: '물집사에 처음 오신 걸 환영해요',       check: (s) => true },
  { code: 'first_feed',    emoji: '🍚', title: '첫 사료',       desc: '처음으로 사료를 줬어요',              check: (s) => s.feedCount >= 1 },
  { code: 'first_wc',      emoji: '🚰', title: '첫 환수',       desc: '처음으로 물을 갈았어요',              check: (s) => s.waterChangeCount >= 1 },
  { code: 'level_3',       emoji: '🥉', title: '초보 집사',     desc: '레벨 3 달성',                        check: (s) => s.level >= 3 },
  { code: 'level_5',       emoji: '🥈', title: '능숙한 집사',   desc: '레벨 5 달성',                        check: (s) => s.level >= 5 },
  { code: 'level_10',      emoji: '🥇', title: '마스터 집사',   desc: '레벨 10 달성',                       check: (s) => s.level >= 10 },
  { code: 'streak_3',      emoji: '🔥', title: '삼일 정성',     desc: '3일 연속 출석',                      check: (s) => s.streak >= 3 },
  { code: 'streak_7',      emoji: '⚡', title: '일주일 개근',   desc: '7일 연속 출석',                      check: (s) => s.streak >= 7 },
  { code: 'stock_full',    emoji: '📦', title: '창고지기',     desc: '아이템 3종 이상 보유',               check: (s) => s.itemCount >= 3 },
  { code: 'temp_master',   emoji: '🌡', title: '수온 마스터',   desc: '수온 위험 없이 환수 5회',            check: (s) => s.waterChangeCount >= 5 },
];

// 칭호 = 가장 높은 레벨 업적
const TITLES = { level_10: '마스터 집사', level_5: '능숙한 집사', level_3: '초보 집사' };

function getTitle(unlockedCodes) {
  for (const code of ['level_10', 'level_5', 'level_3']) {
    if (unlockedCodes.includes(code)) return TITLES[code];
  }
  return '새내기 집사';
}

// stats: { level, streak, itemCount, feedCount, waterChangeCount }
function evaluateAchievements(stats) {
  return ACHIEVEMENTS.map(a => ({
    code: a.code, emoji: a.emoji, title: a.title, desc: a.desc,
    unlocked: a.check(stats),
  }));
}

module.exports = { ACHIEVEMENTS, evaluateAchievements, getTitle };
