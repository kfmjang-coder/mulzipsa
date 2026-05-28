const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { append, findOne, updateRow } = require('./sheetsClient');

const BCRYPT_COST = 10;
const TOKEN_EXPIRY = '7d';

async function hashPassword(plain) {
  return bcrypt.hash(plain, BCRYPT_COST);
}

async function verifyPassword(plain, hash) {
  return bcrypt.compare(plain, hash);
}

function signJWT(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: TOKEN_EXPIRY });
}

function verifyJWT(token) {
  try { return jwt.verify(token, process.env.JWT_SECRET); }
  catch { return null; }
}

async function createUser({ email, password, nickname }) {
  const existing = await findOne('Users', u => u.email === email);
  if (existing) throw Object.assign(new Error('이미 가입된 이메일이에요'), { status: 409 });

  const password_hash = await hashPassword(password);
  const user_id = `u_${uuidv4().slice(0, 8)}`;
  const now = new Date().toISOString();

  await append('Users', {
    user_id, email, password_hash, nickname,
    avatar_emoji: '🐠', provider: 'email',
    created_at: now, last_login_at: now,
  });

  return { user_id, email, nickname, avatar_emoji: '🐠' };
}

async function loginUser({ email, password }) {
  const user = await findOne('Users', u => u.email === email);
  if (!user) throw Object.assign(new Error('이메일 또는 비밀번호가 달라요'), { status: 401 });

  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) throw Object.assign(new Error('이메일 또는 비밀번호가 달라요'), { status: 401 });

  await updateRow('Users', u => u.user_id === user.user_id, { last_login_at: new Date().toISOString() });

  return { user_id: user.user_id, email: user.email, nickname: user.nickname, avatar_emoji: user.avatar_emoji };
}

// 비밀번호 재설정: 이메일 + 닉네임으로 본인 확인 후 새 비번 설정
async function resetPassword({ email, nickname, newPassword }) {
  const { findOne: fo } = require('./sheetsClient');
  const user = await fo('Users', u => u.email === email);
  if (!user) throw Object.assign(new Error('가입된 이메일이 아니에요'), { status: 404 });

  // 본인 확인: 가입 시 닉네임 일치 (대소문자/공백 무시)
  const norm = (x) => (x || '').trim().toLowerCase();
  if (norm(user.nickname) !== norm(nickname)) {
    throw Object.assign(new Error('닉네임이 일치하지 않아요'), { status: 401 });
  }
  if (!newPassword || newPassword.length < 6) {
    throw Object.assign(new Error('새 비밀번호는 6자 이상이어야 해요'), { status: 400 });
  }

  const password_hash = await hashPassword(newPassword);
  await updateRow('Users', u => u.user_id === user.user_id, { password_hash });
  return { user_id: user.user_id, email: user.email, nickname: user.nickname };
}

module.exports = { hashPassword, verifyPassword, signJWT, verifyJWT, createUser, loginUser, resetPassword };
