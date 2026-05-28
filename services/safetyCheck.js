function validateTempSwing(tankTemp, newWaterTemp) {
  const t1 = parseFloat(tankTemp), t2 = parseFloat(newWaterTemp);
  const diff = Math.abs(t1 - t2);
  if (diff > 2) {
    return { ok: false, diff, message: `⚠️ 수온차 ${diff.toFixed(1)}°C! 물고기 쇼크 위험이에요. 온도를 맞춰주세요.` };
  }
  return { ok: true, diff, message: '✅ 안전한 수온 범위예요' };
}

function evaluateTankStatus({ waterTemp, lightHours, daysSinceCleaning }) {
  const temp = parseFloat(waterTemp) || 26;
  const light = parseFloat(lightHours) || 6;
  const dirty = parseInt(daysSinceCleaning) || 0;

  if (temp < 22 || temp > 30) {
    return { status: '🥶', debuff: { type: 'temp', label: '수온 위험', color: '#60a5fa' } };
  }
  if (light > 8 || dirty > 7) {
    return { status: '🤢', debuff: { type: 'algae', label: '이끼 위험', color: '#4ade80' } };
  }
  if (light > 6 || dirty > 4) {
    return { status: '😐', debuff: null };
  }
  return { status: '🥰', debuff: null };
}

module.exports = { validateTempSwing, evaluateTankStatus };
