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

module.exports = { hashPassword, verifyPassword, signJWT, verifyJWT, createUser, loginUser };
