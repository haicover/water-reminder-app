// ============================================================
// modules/history.js — History Tab (Horizontal Charts & Stats)
// Organic Minimal Theme · Vietnamese UI · ES Module
// ============================================================

import * as Storage from './storage.js';

// ── Module state ──────────────────────────────────────────────
let currentDate = new Date(); // Anchor date for the selected week
const DAY_ABBR_VI = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

// ── Date Helpers ──────────────────────────────────────────────
function addDays(date, n) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
}

function startOfWeek(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = d.getDay(); // 0=Sun, 1=Mon
    const diff = day === 0 ? -6 : 1 - day; // Align to Monday start
    return addDays(d, diff);
}

function getFormattedWeekRange(anchorDate) {
    const ws = startOfWeek(anchorDate);
    const we = addDays(ws, 6);
    const fmt = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
    return `${fmt(ws)} - ${fmt(we)}`;
}

function getDayTotal(date) {
    const dateStr = Storage.getDateStr(date);
    const logs = Storage.getLogsForDate(dateStr) || [];
    
    // Sum hydration-adjusted amounts using the factors from storage
    const drinks = Storage.getDrinkTypes();
    const drinkMap = {};
    drinks.forEach(d => { drinkMap[d.id] = d.hydrationFactor; });

    return logs.reduce((sum, entry) => {
        const factor = drinkMap[entry.drinkTypeId] ?? 1.0;
        return sum + (entry.amount * factor);
    }, 0);
}

// ── Streak & Stats Calculation ────────────────────────────────
function calculateStreak(goal) {
    let streak = 0;
    const today = new Date();
    let checkDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    
    // Iterate backwards from today to count streak
    while (true) {
        const total = getDayTotal(checkDate);
        if (total >= goal) {
            streak++;
            checkDate = addDays(checkDate, -1);
        } else {
            // If checking today and it's not complete yet, we check yesterday to see if streak is still alive
            if (streak === 0 && checkDate.toDateString() === today.toDateString()) {
                checkDate = addDays(checkDate, -1);
                continue;
            }
            break;
        }
    }
    return streak;
}

function calculateWeeklyStats(ws, goal) {
    let grandTotal = 0;
    let maxDrank = 0;
    let completedDays = 0;

    for (let i = 0; i < 7; i++) {
        const d = addDays(ws, i);
        const total = getDayTotal(d);
        grandTotal += total;
        if (total > maxDrank) maxDrank = total;
        if (total >= goal) completedDays++;
    }

    const average = Math.round(grandTotal / 7);
    return { average, maxDrank, completedDays };
}

// ── Build HTML ────────────────────────────────────────────────
function buildHTML() {
    const settings = Storage.getSettings();
    const goal = settings.dailyGoal || 2000;
    const ws = startOfWeek(currentDate);
    const streak = calculateStreak(goal);
    const stats = calculateWeeklyStats(ws, goal);

    // Build Horizontal Bar Chart rows
    let chartRowsHTML = '';
    const todayStr = Storage.getDateStr(new Date());

    for (let i = 0; i < 7; i++) {
        const d = addDays(ws, i);
        const total = getDayTotal(d);
        const progressPct = Math.min(100, goal > 0 ? (total / goal) * 100 : 0);
        const isCompleted = total >= goal ? 'completed' : '';
        const dayLabel = DAY_ABBR_VI[d.getDay()];
        const dayDate = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
        const isToday = Storage.getDateStr(d) === todayStr ? 'font-weight: 700; color: var(--accent-blue);' : '';

        chartRowsHTML += `
        <div class="horizontal-chart-row ${isCompleted}">
            <span class="chart-row-label" style="${isToday}">${dayLabel} ${dayDate}</span>
            <div class="chart-row-bar-container">
                <div class="chart-row-bar-fill" style="width: ${progressPct}%;"></div>
            </div>
            <span class="chart-row-value">${Math.round(total)} ml</span>
        </div>`;
    }

    // Streak badge HTML
    const streakMessage = streak > 0 
        ? `🔥 Bạn đang có chuỗi <strong>${streak} ngày</strong> liên tiếp đạt mục tiêu!` 
        : `🌱 Uống nước đều đặn mỗi ngày để bắt đầu chuỗi thành tích nhé!`;

    return `
    <div class="history-header">
        <h2 class="history-title">📊 Lịch sử uống nước</h2>
    </div>

    <!-- Streak Achievement Card -->
    <div class="glass-card" style="text-align: center; border-left: 4px solid var(--accent-blue); padding: 18px;">
        <span style="font-size: 32px; display: block; margin-bottom: 6px; animation: float 4s infinite ease-in-out;">🏆</span>
        <p style="font-size: 14px; color: var(--text-secondary); line-height: 1.5;">${streakMessage}</p>
    </div>

    <!-- Week Navigation -->
    <div class="history-nav" style="margin-top: 10px;">
        <button class="btn--icon" id="weekPrev" style="width: 36px; height: 36px;">‹</button>
        <span class="history-nav-label">${getFormattedWeekRange(currentDate)}</span>
        <button class="btn--icon" id="weekNext" style="width: 36px; height: 36px;">›</button>
    </div>

    <!-- Horizontal Bar Chart -->
    <div class="glass-card">
        <div style="font-size: 13px; font-weight: 700; color: var(--text-secondary); margin-bottom: 16px;">Biểu đồ tuần này</div>
        <div class="horizontal-chart-grid">
            ${chartRowsHTML}
        </div>
        <div style="display: flex; justify-content: space-between; font-size: 11px; color: var(--text-tertiary); border-top: 1px solid var(--bg-secondary); padding-top: 10px; margin-top: 10px;">
            <span>0 ml</span>
            <span>Mục tiêu: ${goal} ml</span>
        </div>
    </div>

    <!-- Weekly Summary stats -->
    <div class="section-title" style="margin-bottom: 12px; font-size: 15px;">Thống kê tuần</div>
    <div class="stats-cards">
        <div class="stat-card">
            <span class="stat-card-icon">💧</span>
            <span class="stat-card-value">${stats.average} ml</span>
            <span class="stat-card-label">Trung bình ngày</span>
        </div>
        <div class="stat-card">
            <span class="stat-card-icon">🏆</span>
            <span class="stat-card-value">${stats.maxDrank} ml</span>
            <span class="stat-card-label">Kỷ lục tuần</span>
        </div>
        <div class="stat-card" style="grid-column: span 2;">
            <span class="stat-card-icon">✅</span>
            <span class="stat-card-value">${stats.completedDays} / 7 ngày</span>
            <span class="stat-card-label">Ngày hoàn thành mục tiêu</span>
        </div>
    </div>
    `;
}

// ── Event binding ─────────────────────────────────────────────
function attachEvents(container) {
    const prevBtn = container.querySelector('#weekPrev');
    const nextBtn = container.querySelector('#weekNext');

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            currentDate = addDays(currentDate, -7);
            render();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            currentDate = addDays(currentDate, 7);
            render();
        });
    }
}

// ══════════════════════════════════════════════════════════════
// PUBLIC API
// ══════════════════════════════════════════════════════════════

export function init() {
    currentDate = new Date();
}

export function render() {
    const container = document.getElementById('tab-history');
    if (!container) return;

    container.innerHTML = buildHTML();
    attachEvents(container);
}
