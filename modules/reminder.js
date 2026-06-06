// ============================================================
// modules/reminder.js — Reminder & Notification System
// Vietnamese UI · ES Module
// ============================================================

import * as Storage from './storage.js';

// ── Module state ──────────────────────────────────────────────
let reminderIntervalId = null;
let lastReminderTime = null;   // "HH:MM" string of the last fired reminder
let audioCtx = null;
let snoozeUntil = null;

// ── Audio context management ──────────────────────────────────
function getAudioContext() {
    if (!audioCtx || audioCtx.state === 'closed') {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => { /* ignore */ });
    }
    return audioCtx;
}

// ── Sound generators ──────────────────────────────────────────

/**
 * Play a procedurally generated sound.
 * @param {'water-drop'|'bubble'|'chime'|'bell'} soundId
 */
export function playSound(soundId) {
    try {
        const ctx = getAudioContext();
        const now = ctx.currentTime;

        switch (soundId) {
            case 'water-drop':
                playSoundWaterDrop(ctx, now);
                break;
            case 'bubble':
                playSoundBubble(ctx, now);
                break;
            case 'chime':
                playSoundChime(ctx, now);
                break;
            case 'bell':
                playSoundBell(ctx, now);
                break;
            default:
                playSoundWaterDrop(ctx, now);
                break;
        }
    } catch (e) {
        console.warn('[Reminder] playSound error:', e);
    }
}

function playSoundWaterDrop(ctx, now) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(500, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.15);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.15);
}

function playSoundBubble(ctx, now) {
    for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        const freq = 200 + i * 200; // 200, 400, 600 Hz
        const startTime = now + i * 0.12;

        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.2, startTime);
        gain.gain.exponentialRampToValueAtTime(0.01, startTime + 0.1);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(startTime);
        osc.stop(startTime + 0.1);
    }
}

function playSoundChime(ctx, now) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(800, now);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.4);
}

function playSoundBell(ctx, now) {
    // Fundamental — 440 Hz
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(440, now);
    gain1.gain.setValueAtTime(0.2, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.5);

    // Harmonic — 880 Hz
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now);
    gain2.gain.setValueAtTime(0.1, now);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.5);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + 0.5);
}

// ── Time parsing helpers ──────────────────────────────────────

/**
 * Parse "HH:MM" into { hours, minutes }.
 */
function parseTime(timeStr) {
    if (!timeStr || typeof timeStr !== 'string') return null;
    const parts = timeStr.split(':');
    if (parts.length < 2) return null;
    const hours = parseInt(parts[0], 10);
    const minutes = parseInt(parts[1], 10);
    if (isNaN(hours) || isNaN(minutes)) return null;
    return { hours, minutes };
}

/**
 * Convert { hours, minutes } to total minutes since midnight.
 */
function toMinutes(t) {
    return t.hours * 60 + t.minutes;
}

/**
 * Format total minutes to "HH:MM".
 */
function minutesToStr(totalMins) {
    const h = Math.floor(totalMins / 60) % 24;
    const m = totalMins % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/**
 * Get current time as "HH:MM".
 */
function currentTimeStr() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

// ── Reminder logic ────────────────────────────────────────────

function snooze(minutes) {
    snoozeUntil = new Date(Date.now() + minutes * 60 * 1000);
    if (typeof window.showToast === 'function') {
        window.showToast('🕒', `Đã tạm hoãn nhắc nhở trong ${minutes} phút.`);
    }
    window.renderTracker?.();
}

function checkReminder() {
    try {
        const settings = Storage.getSettings();
        if (!settings) return;

        // Skip if reminders are disabled
        if (settings.remindersEnabled === false) return;

        // Skip if currently snoozed
        if (snoozeUntil && new Date() < snoozeUntil) return;

        const wakeTime = parseTime(settings.wakeTime || '07:00');
        const sleepTime = parseTime(settings.sleepTime || '22:00');
        const interval = settings.reminderInterval || 60; // minutes
        const dailyGoal = settings.dailyGoal || 2000;

        if (!wakeTime || !sleepTime) return;

        const now = new Date();
        const nowMins = now.getHours() * 60 + now.getMinutes();
        const wakeMins = toMinutes(wakeTime);
        const sleepMins = toMinutes(sleepTime);

        // Check if current time is within wake-sleep window
        if (sleepMins > wakeMins) {
            // Normal case: wake < sleep (e.g., 07:00 – 22:00)
            if (nowMins < wakeMins || nowMins > sleepMins) return;
        } else {
            // Overnight case: wake > sleep (e.g., 22:00 – 06:00)
            if (nowMins < wakeMins && nowMins > sleepMins) return;
        }

        // Already met daily goal? Don't nag.
        const todayTotal = Storage.getTodayTotal();
        if (todayTotal >= dailyGoal) return;

        // Calculate all reminder time slots
        const reminderTimes = [];
        for (let t = wakeMins; t <= sleepMins; t += interval) {
            reminderTimes.push(minutesToStr(t));
        }

        // Current time string (HH:MM)
        const currentHM = currentTimeStr();

        // Check if current time matches any reminder time (exact minute match)
        const matchedTime = reminderTimes.find(rt => rt === currentHM);

        if (matchedTime && matchedTime !== lastReminderTime) {
            lastReminderTime = matchedTime;
            triggerReminder();
        }
    } catch (e) {
        console.warn('[Reminder] checkReminder error:', e);
    }
}

function triggerReminder() {
    const settings = Storage.getSettings();
    const dailyGoal = settings.dailyGoal || 2000;
    const todayTotal = Storage.getTodayTotal();
    const remaining = Math.max(0, dailyGoal - todayTotal);
    const glassSize = settings.glassSize || 250;

    // Play notification sound
    const soundId = settings.soundId || 'water-drop';
    playSound(soundId);

    // In-app toast with Snooze & Drink Actions
    if (typeof window.showToast === 'function') {
        const snoozeActions = [
            {
                text: 'Uống ngay',
                primary: true,
                callback: () => {
                    const drinkTypes = Storage.getDrinkTypes();
                    const defaultType = (drinkTypes && drinkTypes.length > 0) ? drinkTypes[0].id : 'water';
                    Storage.addLog(glassSize, defaultType);
                    window.renderTracker?.();
                    window.renderPlant?.();
                }
            },
            {
                text: 'Hoãn 5p',
                callback: () => {
                    snooze(5);
                }
            },
            {
                text: 'Hoãn 15p',
                callback: () => {
                    snooze(15);
                }
            },
            {
                text: 'Hoãn 30p',
                callback: () => {
                    snooze(30);
                }
            }
        ];
        
        window.showToast(
            '💧',
            `Đến giờ uống nước rồi! Bạn còn thiếu ${remaining}ml nữa.`,
            snoozeActions
        );
    }

    // Browser notification
    showBrowserNotification(remaining);
}

// ── Browser Notifications ─────────────────────────────────────

function requestNotificationPermission() {
    if (!('Notification' in window)) return;
    if (Notification.permission === 'default') {
        Notification.requestPermission().catch(() => { /* user denied or error */ });
    }
}

function showBrowserNotification(remaining) {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    try {
        const notification = new Notification('💧 Nhắc uống nước', {
            body: `Bạn còn cần uống ${remaining}ml nước nữa!`,
            tag: 'water-reminder',
            requireInteraction: false,
            silent: true, // we already play our own sound
        });

        // Auto-close after 5 seconds
        setTimeout(() => {
            notification.close();
        }, 5000);
    } catch (e) {
        console.warn('[Reminder] showBrowserNotification error:', e);
    }
}

// ── Start / Stop ──────────────────────────────────────────────

/**
 * Start the reminder check loop (every 30 seconds).
 */
export function startReminders() {
    stopReminders(); // clear any existing interval first
    // Run an initial check
    checkReminder();
    // Then check every 30 seconds
    reminderIntervalId = setInterval(checkReminder, 30000);
}

/**
 * Stop the reminder check loop.
 */
export function stopReminders() {
    if (reminderIntervalId !== null) {
        clearInterval(reminderIntervalId);
        reminderIntervalId = null;
    }
}

// ══════════════════════════════════════════════════════════════
// PUBLIC API
// ══════════════════════════════════════════════════════════════

/**
 * Initialize the reminder system:
 * - Request notification permission
 * - Start the periodic reminder checks
 */
export function init() {
    requestNotificationPermission();
    startReminders();
}

/**
 * This module has no dedicated tab — render() is a no-op.
 */
export function render() {
    // Background-only module, nothing to render
}
