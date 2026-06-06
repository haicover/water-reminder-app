// ============================================================
// modules/tracker.js — Home Tab (Water Tracker)
// Organic Minimal Theme · Vietnamese UI · ES Module
// ============================================================

import * as Storage from './storage.js';
import { playSound } from './reminder.js';

// ── Module state ──────────────────────────────────────────────
let customAmount = 250; 
const DAYS_VI = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

// ── Helpers ───────────────────────────────────────────────────
function getGreeting() {
    const h = new Date().getHours();
    if (h >= 5 && h < 11) return 'Chào buổi sáng ☀️';
    if (h >= 11 && h < 13) return 'Chào buổi trưa 🌤️';
    if (h >= 13 && h < 18) return 'Chào buổi chiều 🌅';
    return 'Chào buổi tối 🌙';
}

function getFormattedDate() {
    const now = new Date();
    const day = DAYS_VI[now.getDay()];
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    return `${day}, ${dd} tháng ${mm} ${yyyy}`;
}

function formatTime(timeStr) {
    if (!timeStr) return '--:--';
    return timeStr;
}

function getDrinkIcon(drinkTypeId, drinkTypes) {
    const t = drinkTypes.find(d => d.id === drinkTypeId);
    return t ? t.icon : '💧';
}

function getDrinkName(drinkTypeId, drinkTypes) {
    const t = drinkTypes.find(d => d.id === drinkTypeId);
    return t ? t.name : 'Nước lọc';
}

function getNextReminderTime(settings) {
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    
    const [wakeH, wakeM] = (settings.wakeTime || '07:00').split(':').map(Number);
    const [sleepH, sleepM] = (settings.sleepTime || '23:00').split(':').map(Number);
    
    const wakeMins = wakeH * 60 + wakeM;
    const sleepMins = sleepH * 60 + sleepM;
    const interval = settings.reminderInterval || 60;
    
    if (currentMins < wakeMins) {
        return `Nhắc lại lúc ${settings.wakeTime}`;
    }
    
    if (currentMins >= sleepMins) {
        return `Ngày mai lúc ${settings.wakeTime}`;
    }
    
    let nextMins = wakeMins;
    while (nextMins <= currentMins) {
        nextMins += interval;
    }
    
    if (nextMins > sleepMins) {
        return `Ngày mai lúc ${settings.wakeTime}`;
    }
    
    const h = String(Math.floor(nextMins / 60)).padStart(2, '0');
    const m = String(nextMins % 60).padStart(2, '0');
    return `Nhắc lại lúc ${h}:${m}`;
}

// ── Drop Animation Effect ─────────────────────────────────────
function triggerDropAnimation() {
    const appContainer = document.getElementById('app');
    if (!appContainer) return;

    // Create container for animation
    const container = document.createElement('div');
    container.className = 'droplet-animation-overlay';
    container.innerHTML = `<div class="dropping-water-drop">💧</div>`;
    appContainer.appendChild(container);

    setTimeout(() => {
        container.remove();
    }, 600);
}

// ── Build HTML ────────────────────────────────────────────────
function buildHTML(settings, todayTotal, todayLogs, drinkTypes) {
    const dailyGoal = settings.dailyGoal || 2000;
    const progressPercent = Math.min(100, (todayTotal / dailyGoal) * 100);
    const remaining = Math.max(0, dailyGoal - todayTotal);
    const waveTranslate = 100 - progressPercent; // 100 = empty, 0 = full

    const glassSize = settings.glassSize || 250;
    const totalCups = Math.max(4, Math.min(12, Math.ceil(dailyGoal / glassSize)));
    const filledCups = Math.floor(todayTotal / glassSize);

    // Timeline logs
    const reversedLogs = [...todayLogs].reverse();
    let timelineHTML = '';
    
    if (reversedLogs.length === 0) {
        timelineHTML = `
            <div class="cute-empty-state">
                <div class="cute-illustration">💧</div>
                <p class="cute-empty-text">Hôm nay chưa uống gì cả, bắt đầu thôi!</p>
            </div>`;
    } else {
        timelineHTML = reversedLogs.map((log, displayIdx) => {
            const actualIndex = todayLogs.length - 1 - displayIdx;
            const icon = getDrinkIcon(log.drinkTypeId, drinkTypes);
            const name = getDrinkName(log.drinkTypeId, drinkTypes);
            return `
            <div class="timeline-item">
                <div class="timeline-time">${formatTime(log.time)}</div>
                <div class="timeline-icon">${icon}</div>
                <div class="timeline-info">
                    <span class="timeline-name">${name}</span>
                    <span class="timeline-amount">${log.amount}ml</span>
                </div>
                <button class="btn--icon timeline-delete" data-actual-index="${actualIndex}" style="font-size: 16px; width: 28px; height: 28px;">×</button>
            </div>`;
        }).join('');
    }

    // Glass cups indicators row
    let cupsHTML = '';
    for (let i = 1; i <= totalCups; i++) {
        const isFilled = i <= filledCups ? 'filled' : '';
        cupsHTML += `
        <div class="glass-indicator-item ${isFilled}">
            <div class="glass-indicator-fill"></div>
            <span class="glass-indicator-label">${i}</span>
        </div>`;
    }

    return `
    <div class="home-header">
        <h2 class="home-greeting">${getGreeting()}</h2>
        <p class="home-date">${getFormattedDate()}</p>
    </div>

    <!-- Giant Wave Circle -->
    <div class="progress-ring-container">
        <div class="progress-wave-fill">
            <div class="rising-wave" style="transform: translateY(${waveTranslate}%);"></div>
            <div class="rising-wave rising-wave--back" style="transform: translateY(${waveTranslate}%);"></div>
        </div>
        <div class="progress-center">
            <span class="progress-amount">${Math.round(todayTotal)}</span>
            <span class="progress-goal">/ ${dailyGoal} ml</span>
            <span class="progress-percent">${Math.round(progressPercent)}%</span>
        </div>
    </div>

    <!-- Next Reminder Label -->
    <div class="reminder-chip">
        <span>🕒</span>
        <span>${getNextReminderTime(settings)}</span>
    </div>

    <!-- Prominent Uống Ngay Button -->
    <button class="btn-drink-now-giant" id="drinkNowBtn">
        <span class="drink-now-emoji">💧</span>
        <span>Uống ngay</span>
    </button>

    <!-- Hàng Ly Nhỏ Biểu Thị Lần Uống -->
    <div class="cups-indicator-row">
        ${cupsHTML}
    </div>

    <!-- Custom Select/Adjust Size -->
    <div class="glass-card" style="padding: 16px 20px;">
        <div style="font-size: 13px; font-weight: 700; color: var(--text-secondary); margin-bottom: 12px; text-align: center;">💧 Lượng nước tùy chỉnh</div>
        <div class="home-quick-selector">
            <button class="btn btn--icon" id="quickMinus" style="width: 38px; height: 38px;">−</button>
            <div class="quick-amount-pill">
                <span>${customAmount}</span> ml
            </div>
            <button class="btn btn--icon" id="quickPlus" style="width: 38px; height: 38px;">+</button>
        </div>
    </div>

    <!-- Today's Timeline -->
    <div class="timeline-title">Lịch sử hôm nay</div>
    <div class="today-timeline">
        ${timelineHTML}
    </div>
    `;
}

// ── Event binding ─────────────────────────────────────────────
function attachEvents(container) {
    const settings = Storage.getSettings();
    const glassSize = settings.glassSize || 250;
    const dailyGoal = settings.dailyGoal || 2000;
    const drinkTypes = Storage.getDrinkTypes() || [];

    // Giant Drink Now Button
    const drinkNowBtn = container.querySelector('#drinkNowBtn');
    if (drinkNowBtn) {
        drinkNowBtn.addEventListener('click', () => {
            const previousTotal = Storage.getTodayTotal();
            const firstDrinkId = drinkTypes.length > 0 ? drinkTypes[0].id : 'water';
            
            // Add Log
            Storage.addLog(glassSize, firstDrinkId);
            const newTotal = Storage.getTodayTotal();

            // Trigger Animation & Sound
            triggerDropAnimation();
            playSound(settings.soundId || 'water-drop');

            // Show Toast
            window.showToast?.('💧', `Đã ghi nhận ${glassSize}ml nước lọc!`);

            // Check plant/goal achievement
            if (previousTotal < dailyGoal && newTotal >= dailyGoal) {
                window.showToast?.('🎉', 'Chúc mừng! Bạn đã đạt mục tiêu nước hôm nay!');
            }

            // Sync with plant checking
            if (typeof window.checkPlantProgress === 'function') {
                window.checkPlantProgress();
            }

            // Re-render
            render();
            window.renderPlant?.();
        });
    }

    // Custom Amount Buttons
    const minusBtn = container.querySelector('#quickMinus');
    const plusBtn = container.querySelector('#quickPlus');

    if (minusBtn) {
        minusBtn.addEventListener('click', () => {
            customAmount = Math.max(50, customAmount - 50);
            renderAmount();
        });
    }

    if (plusBtn) {
        plusBtn.addEventListener('click', () => {
            customAmount = Math.min(1000, customAmount + 50);
            renderAmount();
        });
    }

    function renderAmount() {
        const pill = container.querySelector('.quick-amount-pill span');
        if (pill) pill.textContent = customAmount;
    }

    // Timeline Delete
    container.querySelectorAll('.timeline-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const actualIndex = parseInt(btn.dataset.actualIndex, 10);
            const dateStr = Storage.getDateStr(new Date());
            Storage.deleteLog(dateStr, actualIndex);
            
            window.showToast?.('🗑️', 'Đã xóa lần uống nước!');
            render();
            window.renderPlant?.();
        });
    });
}

// ══════════════════════════════════════════════════════════════
// PUBLIC API
// ══════════════════════════════════════════════════════════════

export function init() {
    const settings = Storage.getSettings();
    customAmount = settings.glassSize || 250;
}

export function render() {
    const container = document.getElementById('tab-home');
    if (!container) return;

    const settings = Storage.getSettings();
    const todayTotal = Storage.getTodayTotal();
    const todayLogs = Storage.getTodayLogs() || [];
    const drinkTypes = Storage.getDrinkTypes() || [];

    container.innerHTML = buildHTML(settings, todayTotal, todayLogs, drinkTypes);
    attachEvents(container);
}
