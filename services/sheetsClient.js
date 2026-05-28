const { google } = require('googleapis');

const SHEET_DEFINITIONS = {
  Users: ['user_id', 'email', 'password_hash', 'nickname', 'avatar_emoji', 'provider', 'created_at', 'last_login_at'],
  Sessions: ['session_id', 'user_id', 'token', 'user_agent', 'expires_at', 'created_at'],
  Tanks: ['tank_id', 'user_id', 'name', 'level', 'xp', 'status', 'water_temp', 'light_hours', 'last_cleaning_date', 'fish_emoji', 'created_at'],
  Routines: ['routine_id', 'tank_id', 'category', 'title', 'description', 'cycle_days', 'last_done_date', 'xp_reward'],
  Inventory: ['item_id', 'tank_id', 'emoji', 'item_name', 'total_amount', 'unit', 'current_stock_pct', 'created_at'],
  Settings: ['user_id', 'font_size', 'dark_mode', 'animation_on', 'alert_time', 'alerts', 'debug_mode'],
  Achievements: ['ach_id', 'user_id', 'code', 'title', 'unlocked_at', 'streak_count'],
  Friends: ['friend_id', 'user_id', 'friend_user_id', 'friend_nickname', 'visited_at'],
};

let sheetsApi = null;
const memCache = new Map();
const CACHE_TTL_MS = 5000;

async function getSheets() {
  if (sheetsApi) return sheetsApi;
  // 클라우드(Render 등): GOOGLE_CREDENTIALS 환경변수에 JSON 문자열로 주입
  // 로컬: credentials.json 파일 사용
  const scopes = ['https://www.googleapis.com/auth/spreadsheets'];
  let authConfig;
  if (process.env.GOOGLE_CREDENTIALS) {
    authConfig = { credentials: JSON.parse(process.env.GOOGLE_CREDENTIALS), scopes };
  } else {
    authConfig = { keyFile: './credentials.json', scopes };
  }
  const auth = new google.auth.GoogleAuth(authConfig);
  const client = await auth.getClient();
  sheetsApi = google.sheets({ version: 'v4', auth: client });
  return sheetsApi;
}

async function ensureSheetsInitialized() {
  const sheets = await getSheets();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: process.env.SHEET_ID });
  const existing = meta.data.sheets.map(s => s.properties.title);
  const missing = Object.keys(SHEET_DEFINITIONS).filter(t => !existing.includes(t));

  if (missing.length > 0) {
    const requests = missing.map(title => ({ addSheet: { properties: { title } } }));
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId: process.env.SHEET_ID,
      requestBody: { requests },
    });
    for (const title of missing) {
      await sheets.spreadsheets.values.update({
        spreadsheetId: process.env.SHEET_ID,
        range: `${title}!A1`,
        valueInputOption: 'RAW',
        requestBody: { values: [SHEET_DEFINITIONS[title]] },
      });
    }
    console.log('✅ 신규 시트 생성:', missing.join(', '));
  }
}

function rowsToObjects(rows, headers) {
  if (!rows || rows.length === 0) return [];
  return rows.map(row => {
    const obj = {};
    headers.forEach((h, i) => { obj[h] = row[i] !== undefined ? row[i] : ''; });
    return obj;
  });
}

async function readAll(sheetName) {
  const cacheKey = `all:${sheetName}`;
  const cached = memCache.get(cacheKey);
  if (cached && Date.now() - cached.t < CACHE_TTL_MS) return cached.data;

  const sheets = await getSheets();
  const headers = SHEET_DEFINITIONS[sheetName];
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.SHEET_ID,
    range: `${sheetName}!A2:${String.fromCharCode(65 + headers.length - 1)}`,
  });
  const data = rowsToObjects(res.data.values || [], headers);
  memCache.set(cacheKey, { t: Date.now(), data });
  return data;
}

function clearCache(sheetName) {
  memCache.delete(`all:${sheetName}`);
}

async function append(sheetName, obj) {
  const sheets = await getSheets();
  const headers = SHEET_DEFINITIONS[sheetName];
  const row = headers.map(h => obj[h] !== undefined ? String(obj[h]) : '');
  await sheets.spreadsheets.values.append({
    spreadsheetId: process.env.SHEET_ID,
    range: `${sheetName}!A1`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [row] },
  });
  clearCache(sheetName);
}

async function findOne(sheetName, predicate) {
  const all = await readAll(sheetName);
  return all.find(predicate) || null;
}

async function findAll(sheetName, predicate) {
  const all = await readAll(sheetName);
  return predicate ? all.filter(predicate) : all;
}

async function updateRow(sheetName, predicate, updates) {
  const sheets = await getSheets();
  const headers = SHEET_DEFINITIONS[sheetName];
  const all = await readAll(sheetName);
  const idx = all.findIndex(predicate);
  if (idx === -1) return null;

  const updated = { ...all[idx], ...updates };
  const row = headers.map(h => updated[h] !== undefined ? String(updated[h]) : '');
  const sheetRow = idx + 2;

  await sheets.spreadsheets.values.update({
    spreadsheetId: process.env.SHEET_ID,
    range: `${sheetName}!A${sheetRow}:${String.fromCharCode(65 + headers.length - 1)}${sheetRow}`,
    valueInputOption: 'USER_ENTERED',
    requestBody: { values: [row] },
  });
  clearCache(sheetName);
  return updated;
}

async function deleteRow(sheetName, predicate) {
  const all = await readAll(sheetName);
  const idx = all.findIndex(predicate);
  if (idx === -1) return false;

  const sheets = await getSheets();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: process.env.SHEET_ID });
  const sheet = meta.data.sheets.find(s => s.properties.title === sheetName);

  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: process.env.SHEET_ID,
    requestBody: {
      requests: [{
        deleteDimension: {
          range: { sheetId: sheet.properties.sheetId, dimension: 'ROWS', startIndex: idx + 1, endIndex: idx + 2 },
        },
      }],
    },
  });
  clearCache(sheetName);
  return true;
}

module.exports = { ensureSheetsInitialized, readAll, append, findOne, findAll, updateRow, deleteRow, clearCache };
