function calculateLevel(totalXp) {
  let level = 1, remaining = totalXp;
  while (remaining >= level * 100) {
    remaining -= level * 100;
    level++;
  }
  return { level, currentXp: remaining, nextLevelXp: level * 100, totalXp };
}

function addXp(currentTotalXp, gained) {
  const before = calculateLevel(currentTotalXp);
  const after = calculateLevel(currentTotalXp + gained);
  return { ...after, leveledUp: after.level > before.level, gained };
}

const SPEECH_POOL = {
  '🥰': ['오늘도 챙겨줘서 고마워요~', '물이 반짝반짝해요! ✨', '구피들이 행복해해요 💕', '최고의 집사예요!'],
  '😐': ['슬슬 환수 생각나요…', '오늘 사료는 드셨나요?', '심심해요…', '한 번 봐주세요 👀'],
  '🤢': ['으악, 이끼가 자라고 있어요!', '조명 시간 좀 줄여줄래요?', '청소가 필요해요 🦠', '도와주세요!'],
  '🥶': ['추워요!! 히터 확인 부탁해요', '수온이 너무 낮아요 🥶', '온도 좀 봐주세요!', '으들으들…'],
};

function pickSpeech(status) {
  const pool = SPEECH_POOL[status] || SPEECH_POOL['😐'];
  return pool[Math.floor(Math.random() * pool.length)];
}

function getAllSpeeches(status) {
  return SPEECH_POOL[status] || SPEECH_POOL['😐'];
}

module.exports = { calculateLevel, addXp, pickSpeech, getAllSpeeches };
