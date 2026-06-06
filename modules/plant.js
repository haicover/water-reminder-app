// =============================================================================
// modules/plant.js — Plant Gamification Tab
// Organic Minimal Theme · Vietnamese UI · ES Module
// =============================================================================

import * as Storage from './storage.js';

// ── Plant level definitions ──────────────────────────────────────────────────
export const PLANT_LEVELS = [
  { level: 1, name: 'Hạt giống',   xpRequired: 0,    icon: '🌰' },
  { level: 2, name: 'Mầm',         xpRequired: 100,  icon: '🌱' },
  { level: 3, name: 'Cây non',     xpRequired: 300,  icon: '🪴' },
  { level: 4, name: 'Cây nhỏ',     xpRequired: 600,  icon: '🌿' },
  { level: 5, name: 'Cây trung',   xpRequired: 1000, icon: '🌳' },
  { level: 6, name: 'Cây lớn',     xpRequired: 1500, icon: '🌲' },
  { level: 7, name: 'Cây ra hoa',  xpRequired: 2100, icon: '🌸' }
];

let container = null;

export function init() {
  container = document.getElementById('tab-plant');
}

export function render() {
  if (!container) init();
  const plant = _getPlant();
  const lvl   = _getLevelInfo(plant.xp);
  const next  = PLANT_LEVELS[lvl.level] || null; // next level (null if max)
  const isMax = !next;

  container.innerHTML = `
    <div class="plant-page">
      ${_renderScene(lvl, plant)}
      ${_renderInfo(lvl, next, plant, isMax)}
      ${_renderStats(plant)}
    </div>
  `;

  _attachEvents(plant);
}

/** Check goal completion to reward XP */
export function checkPlantProgress() {
  const plant    = _getPlant();
  const settings = Storage.getSettings();
  const todayStr = Storage.getDateStr(new Date());
  const total    = Storage.getTodayTotal();

  if (total < settings.dailyGoal) return;
  if (plant.lastCompletedDate === todayStr) return;

  // Streak logic
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yStr = Storage.getDateStr(yesterday);

  if (plant.lastCompletedDate === yStr) {
    plant.streak += 1;
  } else {
    plant.streak = 1;
  }

  // XP calculation
  const streakBonus = Math.min(plant.streak * 20, 100);
  const xpGain      = 100 + streakBonus;
  plant.xp += xpGain;
  plant.totalDaysCompleted += 1;
  plant.lastCompletedDate  = todayStr;

  // Level calculation
  const lvl = _getLevelInfo(plant.xp);
  plant.level = lvl.level;

  Storage.savePlant(plant);

  // Trigger animation & show message
  _triggerWateringAnimation();
  window.showToast('🎉', `Mục tiêu nước hoàn thành! +${xpGain} XP`);
  render();
}

window.checkPlantProgress = checkPlantProgress; // Expose globally

// ── Helpers ──────────────────────────────────────────────────────────────────

function _getPlant() {
  let plant = Storage.getPlant();
  if (!plant) {
    plant = {
      xp: 0,
      level: 1,
      streak: 0,
      totalDaysCompleted: 0,
      lastCompletedDate: null
    };
    Storage.savePlant(plant);
  }
  return plant;
}

function _getLevelInfo(xp) {
  let current = PLANT_LEVELS[0];
  for (const lvl of PLANT_LEVELS) {
    if (xp >= lvl.xpRequired) current = lvl;
    else break;
  }
  return current;
}

// ── Scene ────────────────────────────────────────────────────────────────────

function _renderScene(lvl, plant) {
  // Generate random stars for sky
  let stars = '';
  for (let i = 0; i < 25; i++) {
    const x    = Math.random() * 100;
    const y    = Math.random() * 70;
    const size = 1 + Math.random() * 2;
    const delay = Math.random() * 3;
    stars += `<div class="star" style="left:${x}%;top:${y}%;width:${size}px;height:${size}px;--twinkle-duration:${2 + delay}s"></div>`;
  }

  return `
    <div class="plant-scene" id="plant-scene">
      <div class="plant-sky">${stars}</div>
      <div class="plant-stage-container">
        <div class="plant-body" id="plant-body">
          ${_renderPlantStage(lvl.level)}
        </div>
        <div class="plant-pot">
          <div class="plant-soil"></div>
        </div>
      </div>
      <button class="water-btn" id="plant-water-btn" title="Tưới nước">💧</button>
    </div>`;
}

// ── Pure CSS Stages ──────────────────────────────────────────────────────────

function _renderPlantStage(level) {
  switch (level) {
    case 1:
      // Seed: Brown seed
      return `<div class="seed" style="width:14px;height:20px;background:#8b5a2b;border-radius:var(--radius-full);transform:rotate(15deg);"></div>`;
    case 2:
      // Sprout: Small green sprout
      return `
        <div class="stem" style="height:35px;width:4px;">
          <div class="leaf" style="width:12px;height:8px;left:-10px;top:4px;transform:rotate(-35deg);"></div>
          <div class="leaf" style="width:12px;height:8px;right:-10px;top:2px;transform:rotate(35deg);border-radius:0 var(--radius-full);"></div>
        </div>`;
    case 3:
      // Young: Taller stem, 4 leaves
      return `
        <div class="stem" style="height:55px;width:5px;">
          <div class="leaf" style="width:16px;height:10px;left:-14px;top:8px;transform:rotate(-30deg);"></div>
          <div class="leaf" style="width:16px;height:10px;right:-14px;top:18px;transform:rotate(30deg);border-radius:0 var(--radius-full);"></div>
          <div class="leaf" style="width:14px;height:9px;left:-12px;top:28px;transform:rotate(-30deg);"></div>
          <div class="leaf" style="width:14px;height:9px;right:-12px;top:38px;transform:rotate(30deg);border-radius:0 var(--radius-full);"></div>
        </div>`;
    case 4:
      // Small Tree: Thicker stem, 6 leaves, 1 branch
      return `
        <div class="stem" style="height:75px;width:6px;">
          <div class="branch" style="width:20px;height:4px;right:-20px;top:24px;transform:rotate(25deg);">
            <div class="leaf" style="width:14px;height:9px;right:-10px;top:-6px;transform:rotate(10deg);"></div>
          </div>
          <div class="leaf" style="width:18px;height:11px;left:-16px;top:8px;transform:rotate(-25deg);"></div>
          <div class="leaf" style="width:18px;height:11px;right:-16px;top:12px;transform:rotate(25deg);border-radius:0 var(--radius-full);"></div>
          <div class="leaf" style="width:16px;height:10px;left:-14px;top:38px;transform:rotate(-25deg);"></div>
          <div class="leaf" style="width:16px;height:10px;right:-14px;top:48px;transform:rotate(25deg);border-radius:0 var(--radius-full);"></div>
        </div>`;
    case 5:
      // Medium Tree: 2 branches, 8 leaves
      return `
        <div class="stem" style="height:95px;width:8px;">
          <div class="branch" style="width:24px;height:5px;right:-24px;top:30px;transform:rotate(20deg);">
            <div class="leaf" style="width:15px;height:10px;right:-8px;top:-6px;"></div>
          </div>
          <div class="branch" style="width:22px;height:5px;left:-22px;top:50px;transform:rotate(-20deg);transform-origin:right center;">
            <div class="leaf" style="width:15px;height:10px;left:-8px;top:-6px;border-radius:0 var(--radius-full);"></div>
          </div>
          <div class="leaf" style="width:20px;height:12px;left:-18px;top:10px;transform:rotate(-20deg);"></div>
          <div class="leaf" style="width:20px;height:12px;right:-18px;top:18px;transform:rotate(20deg);border-radius:0 var(--radius-full);"></div>
          <div class="leaf" style="width:18px;height:11px;left:-16px;top:34px;transform:rotate(-20deg);"></div>
          <div class="leaf" style="width:18px;height:11px;right:-16px;top:66px;transform:rotate(20deg);border-radius:0 var(--radius-full);"></div>
        </div>`;
    case 6:
      // Large Tree: Thick stem, multiple branches, lush
      return `
        <div class="stem" style="height:120px;width:10px;background:linear-gradient(to right, #8b5a2b, #5c3a21);">
          <div class="branch" style="width:28px;height:6px;right:-28px;top:40px;transform:rotate(25deg);background:#8b5a2b;">
            <div class="leaf" style="width:18px;height:11px;right:-10px;top:-6px;"></div>
            <div class="leaf" style="width:14px;height:9px;right:4px;top:-10px;"></div>
          </div>
          <div class="branch" style="width:26px;height:6px;left:-26px;top:65px;transform:rotate(-25deg);transform-origin:right center;background:#8b5a2b;">
            <div class="leaf" style="width:18px;height:11px;left:-10px;top:-6px;border-radius:0 var(--radius-full);"></div>
            <div class="leaf" style="width:14px;height:9px;left:4px;top:-10px;border-radius:0 var(--radius-full);"></div>
          </div>
          <div class="leaf" style="width:22px;height:13px;left:-20px;top:10px;transform:rotate(-20deg);"></div>
          <div class="leaf" style="width:22px;height:13px;right:-20px;top:16px;transform:rotate(20deg);border-radius:0 var(--radius-full);"></div>
          <div class="leaf" style="width:20px;height:12px;left:-18px;top:32px;transform:rotate(-20deg);"></div>
          <div class="leaf" style="width:20px;height:12px;right:-18px;top:85px;transform:rotate(20deg);border-radius:0 var(--radius-full);"></div>
        </div>`;
    case 7:
      // Flowering Tree: Lush leaves with blooming pink flowers
      return `
        <div class="stem" style="height:120px;width:11px;background:linear-gradient(to right, #8b5a2b, #5c3a21);">
          <div class="branch" style="width:30px;height:6px;right:-30px;top:40px;transform:rotate(25deg);background:#8b5a2b;">
            <div class="leaf" style="width:18px;height:11px;right:-10px;top:-6px;"></div>
            <div class="flower" style="right:-4px;top:-14px;"><div class="flower-center"></div></div>
          </div>
          <div class="branch" style="width:28px;height:6px;left:-28px;top:65px;transform:rotate(-25deg);transform-origin:right center;background:#8b5a2b;">
            <div class="leaf" style="width:18px;height:11px;left:-10px;top:-6px;border-radius:0 var(--radius-full);"></div>
            <div class="flower" style="left:-4px;top:-14px;"><div class="flower-center"></div></div>
          </div>
          <div class="leaf" style="width:22px;height:13px;left:-20px;top:10px;transform:rotate(-20deg);"></div>
          <div class="leaf" style="width:22px;height:13px;right:-20px;top:16px;transform:rotate(20deg);border-radius:0 var(--radius-full);"></div>
          <div class="flower" style="left:-16px;top:32px;"><div class="flower-center"></div></div>
          <div class="flower" style="right:-16px;top:80px;"><div class="flower-center"></div></div>
          <div class="flower" style="left:4px;top:2px;"><div class="flower-center"></div></div>
        </div>`;
  }
}

// ── Watering Animation ───────────────────────────────────────────────────────

function _triggerWateringAnimation() {
  const scene = document.getElementById('plant-scene');
  if (!scene) return;

  const particleContainer = document.createElement('div');
  particleContainer.className = 'water-particles';
  scene.appendChild(particleContainer);

  const count = 12;
  for (let i = 0; i < count; i++) {
    const drop = document.createElement('div');
    drop.className = 'water-particle';
    
    const x = 20 + Math.random() * 60; // 20% to 80% range
    const delay = Math.random() * 0.4;
    const duration = 0.8 + Math.random() * 0.4;
    
    drop.style.cssText = `left:${x}%; animation-delay:${delay}s; animation-duration:${duration}s;`;
    particleContainer.appendChild(drop);
  }

  // Clear container after all drops fall
  setTimeout(() => {
    particleContainer.remove();
  }, 2000);
}

// ── Info Section ─────────────────────────────────────────────────────────────

function _renderInfo(lvl, next, plant, isMax) {
  let progressHTML = '';
  if (isMax) {
    progressHTML = `<div class="plant-max-level" style="font-weight: 700; color: var(--success); text-align: center; margin-top: 8px;">🎉 Đã đạt cấp tối đa!</div>`;
  } else {
    const current = plant.xp - lvl.xpRequired;
    const needed  = next.xpRequired - lvl.xpRequired;
    const pct     = Math.min(100, Math.round((current / needed) * 100));
    progressHTML = `
      <div class="xp-bar-container">
        <div class="xp-bar">
          <div class="xp-fill" style="width:${pct}%"></div>
          <div class="xp-text">${plant.xp} / ${next.xpRequired} XP</div>
        </div>
      </div>`;
  }

  return `
    <div class="plant-info">
      <div class="plant-level-name">${lvl.name}</div>
      <div class="plant-level-number">Cấp độ ${lvl.level}</div>
      ${progressHTML}
    </div>`;
}

// ── Stats Row ────────────────────────────────────────────────────────────────

function _renderStats(plant) {
  return `
    <div class="plant-stats-row">
      <div class="plant-stat">
        <span class="plant-stat-value">🔥 ${plant.streak || 0}</span>
        <span class="plant-stat-label">Chuỗi ngày</span>
      </div>
      <div class="plant-stat">
        <span class="plant-stat-value">🌟 ${plant.xp || 0}</span>
        <span class="plant-stat-label">Tổng XP</span>
      </div>
      <div class="plant-stat">
        <span class="plant-stat-value">✅ ${plant.totalDaysCompleted || 0}</span>
        <span class="plant-stat-label">Đã hoàn thành</span>
      </div>
    </div>`;
}

// ── Events ───────────────────────────────────────────────────────────────────

function _attachEvents(plant) {
  const btn = document.getElementById('plant-water-btn');
  if (!btn) return;

  btn.addEventListener('click', () => {
    const settings = Storage.getSettings();
    const amount   = settings.glassSize || 250;
    const drinkTypes = Storage.getDrinkTypes() || [];
    const firstType = drinkTypes.length > 0 ? drinkTypes[0].id : 'water';

    // Log water drank
    Storage.addLog(amount, firstType);

    // Trigger procedural sounds if reminder loaded
    import('./reminder.js').then(mod => {
      mod.playSound(settings.soundId || 'water-drop');
    });

    _triggerWateringAnimation();
    window.showToast('💧', `Đã tưới nước và uống ${amount}ml!`);
    
    // Sync UI
    window.renderTracker?.();
    checkPlantProgress();
    render();
  });
}
