// ============================================
// storage.js - LocalStorage Manager
// ============================================

const KEYS = {
  settings: 'water_settings',
  logs: 'water_logs',
  drinks: 'water_drinks',
  plant: 'water_plant'
};

const DEFAULT_SETTINGS = {
  dailyGoal: 2000,
  weight: 60,
  gender: 'male',
  age: 25,
  activityLevel: 'medium',
  glassSize: 250,
  wakeTime: '07:00',
  sleepTime: '23:00',
  reminderInterval: 60,
  soundId: 'water-drop',
  onboardingCompleted: false
};

const DEFAULT_DRINK_TYPES = [
  { id: 'water', name: 'Nước lọc', icon: '💧', hydrationFactor: 1.0 },
  { id: 'tea', name: 'Trà', icon: '🍵', hydrationFactor: 0.9 },
  { id: 'coffee', name: 'Cà phê', icon: '☕', hydrationFactor: 0.8 },
  { id: 'milk', name: 'Sữa', icon: '🥛', hydrationFactor: 0.9 },
  { id: 'juice', name: 'Nước ép', icon: '🧃', hydrationFactor: 0.85 },
  { id: 'smoothie', name: 'Sinh tố', icon: '🥤', hydrationFactor: 0.85 },
  { id: 'soda', name: 'Nước có ga', icon: '🫧', hydrationFactor: 0.7 }
];

const DEFAULT_PLANT = {
  level: 1,
  xp: 0,
  streak: 0,
  totalDaysCompleted: 0,
  lastCompletedDate: null
};

// ---- Helpers ----

function load(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function save(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ---- Settings ----

export function getSettings() {
  const stored = load(KEYS.settings);
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(settings) {
  save(KEYS.settings, settings);
}

// ---- Date Utility ----

export function getDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ---- Logs ----

function _getAllLogsRaw() {
  return load(KEYS.logs) || {};
}

export function getAllLogs() {
  return _getAllLogsRaw();
}

export function getTodayLogs() {
  const all = _getAllLogsRaw();
  const today = getDateStr();
  return all[today] || [];
}

export function getLogsForDate(dateStr) {
  const all = _getAllLogsRaw();
  return all[dateStr] || [];
}

export function getLogsForRange(startDate, endDate) {
  const all = _getAllLogsRaw();
  const result = {};
  const start = new Date(startDate);
  const end = new Date(endDate);

  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const key = getDateStr(d);
    result[key] = all[key] || [];
  }
  return result;
}

export function addLog(amount, drinkTypeId = 'water') {
  const all = _getAllLogsRaw();
  const today = getDateStr();
  if (!all[today]) all[today] = [];

  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  all[today].push({
    time,
    amount: Number(amount),
    drinkTypeId
  });

  save(KEYS.logs, all);
  return all[today];
}

export function deleteLog(dateStr, index) {
  const all = _getAllLogsRaw();
  if (!all[dateStr]) return;

  all[dateStr].splice(index, 1);
  if (all[dateStr].length === 0) {
    delete all[dateStr];
  }
  save(KEYS.logs, all);
}

// ---- Drink Types ----

export function getDrinkTypes() {
  const stored = load(KEYS.drinks);
  return stored || [...DEFAULT_DRINK_TYPES];
}

export function saveDrinkTypes(types) {
  save(KEYS.drinks, types);
}

export function addDrinkType(type) {
  const types = getDrinkTypes();
  types.push(type);
  save(KEYS.drinks, types);
  return types;
}

export function deleteDrinkType(id) {
  let types = getDrinkTypes();
  types = types.filter(t => t.id !== id);
  save(KEYS.drinks, types);
  return types;
}

// ---- Plant ----

export function getPlant() {
  const stored = load(KEYS.plant);
  return { ...DEFAULT_PLANT, ...stored };
}

export function savePlant(plant) {
  save(KEYS.plant, plant);
}

// ---- Utility ----

export function getTodayTotal() {
  const logs = getTodayLogs();
  const drinks = getDrinkTypes();
  const drinkMap = {};
  drinks.forEach(d => { drinkMap[d.id] = d.hydrationFactor; });

  return logs.reduce((sum, entry) => {
    const factor = drinkMap[entry.drinkTypeId] ?? 1.0;
    return sum + (entry.amount * factor);
  }, 0);
}

export function clearAllData() {
  localStorage.removeItem(KEYS.settings);
  localStorage.removeItem(KEYS.logs);
  localStorage.removeItem(KEYS.drinks);
  localStorage.removeItem(KEYS.plant);
}
