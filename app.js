// ============================================
// app.js - Main Entry Point
// ============================================

import * as Storage from './modules/storage.js';

// Module references (loaded dynamically)
let Tracker, History, Drinks, Plant, Settings, Reminder;

const MODULE_IMPORTS = [
  import('./modules/tracker.js').then(m => Tracker = m).catch(() => {}),
  import('./modules/history.js').then(m => History = m).catch(() => {}),
  import('./modules/drinks.js').then(m => Drinks = m).catch(() => {}),
  import('./modules/plant.js').then(m => Plant = m).catch(() => {}),
  import('./modules/settings.js').then(m => Settings = m).catch(() => {}),
  import('./modules/reminder.js').then(m => Reminder = m).catch(() => {})
];

// ---- Tab Switching ----

let currentTab = 'home';

function switchTab(tabName) {
  if (tabName === currentTab) return;

  const tabs = document.querySelectorAll('.tab-content');
  const navBtns = document.querySelectorAll('.nav-btn');

  // Remove active from all
  tabs.forEach(t => {
    t.classList.remove('active');
    t.style.animation = 'none';
  });
  navBtns.forEach(b => b.classList.remove('active'));

  // Set new active tab
  const targetTab = document.getElementById(`tab-${tabName}`);
  const targetBtn = document.querySelector(`.nav-btn[data-tab="${tabName}"]`);

  if (targetTab) {
    targetTab.classList.add('active');
    targetTab.style.animation = 'fadeIn 0.3s ease';
  }
  if (targetBtn) targetBtn.classList.add('active');

  currentTab = tabName;

  // Scroll the tabs-container back to top on tab switch
  const container = document.querySelector('.tabs-container');
  if (container) container.scrollTop = 0;

  // Render the target module
  renderTab(tabName);
}

function renderTab(tabName) {
  switch (tabName) {
    case 'home':
      if (Tracker?.render) Tracker.render();
      break;
    case 'history':
      if (History?.render) History.render();
      break;
    case 'drinks':
      if (Drinks?.render) Drinks.render();
      break;
    case 'plant':
      if (Plant?.render) Plant.render();
      break;
    case 'settings':
      if (Settings?.render) Settings.render();
      break;
  }
}

// ---- Modal ----

function openModal(html) {
  const overlay = document.getElementById('modal-overlay');
  const content = document.getElementById('modal-content');
  if (!overlay || !content) return;

  content.innerHTML = html;
  overlay.classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay) return;

  overlay.classList.remove('show');
  document.body.style.overflow = '';
}

// ---- Toast Notification ----

let toastTimeout = null;

function showToast(icon, message, actionText = null, actionCallback = null) {
  const toast = document.getElementById('notification-toast');
  if (!toast) return;

  let html = `
    <div class="toast-row">
      <span class="toast-icon">${icon}</span>
      <span class="toast-message">${message}</span>
    </div>
  `;

  if (Array.isArray(actionText)) {
    html += `<div class="toast-actions-row">`;
    actionText.forEach((act, idx) => {
      html += `<button class="toast-btn ${act.primary ? 'toast-btn--primary' : ''}" id="toast-btn-${idx}">${act.text}</button>`;
    });
    html += `</div>`;
  } else if (actionText && actionCallback) {
    html += `
      <div class="toast-actions-row">
        <button class="toast-btn toast-btn--primary" id="toast-action-btn">${actionText}</button>
      </div>
    `;
  }

  toast.innerHTML = html;
  toast.classList.add('show');

  // Bind actions
  if (Array.isArray(actionText)) {
    actionText.forEach((act, idx) => {
      const btn = document.getElementById(`toast-btn-${idx}`);
      if (btn) {
        btn.addEventListener('click', () => {
          act.callback();
          hideToast();
        });
      }
    });
  } else if (actionText && actionCallback) {
    const actionBtn = document.getElementById('toast-action-btn');
    if (actionBtn) {
      actionBtn.addEventListener('click', () => {
        actionCallback();
        hideToast();
      });
    }
  }

  // Clear previous timeout
  if (toastTimeout) clearTimeout(toastTimeout);
  toastTimeout = setTimeout(hideToast, Array.isArray(actionText) ? 12000 : 5000);
}

function hideToast() {
  const toast = document.getElementById('notification-toast');
  if (toast) toast.classList.remove('show');
  if (toastTimeout) {
    clearTimeout(toastTimeout);
    toastTimeout = null;
  }
}

// ---- Expose globals for cross-module use ----

window.openModal = openModal;
window.closeModal = closeModal;
window.showToast = showToast;
window.hideToast = hideToast;
window.switchTab = switchTab;
window.Storage = Storage;

// ---- Event Listeners ----

function initEventListeners() {
  // Bottom nav tab switching
  const nav = document.getElementById('bottom-nav');
  if (nav) {
    nav.addEventListener('click', (e) => {
      const btn = e.target.closest('.nav-btn');
      if (!btn) return;
      const tab = btn.dataset.tab;
      if (tab) switchTab(tab);
    });
  }

  // Modal overlay click to close
  const overlay = document.getElementById('modal-overlay');
  if (overlay) {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
  }

  // Global escape key to close modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });
}

// ---- Onboarding Flow ----

let onboardingData = {
  gender: 'male',
  weight: 60,
  activityLevel: 'medium',
  dailyGoal: 2000
};

function setupOnboarding() {
  const overlay = document.getElementById('onboarding-overlay');
  if (!overlay) return;

  const settings = Storage.getSettings();
  if (settings.onboardingCompleted) {
    overlay.style.display = 'none';
    return;
  }

  overlay.style.display = 'flex';

  const steps = document.querySelectorAll('.onboarding-step');
  const dots = document.querySelectorAll('.progress-dot');
  let currentStep = 1;

  function goToStep(stepNum) {
    steps.forEach(s => s.classList.remove('active'));
    dots.forEach(d => d.classList.remove('active'));

    document.getElementById(`onboarding-step-${stepNum}`).classList.add('active');
    document.querySelector(`.progress-dot[data-step="${stepNum}"]`).classList.add('active');
    currentStep = stepNum;
  }

  // Step 1: Gender selection
  const genderBtns = document.querySelectorAll('.gender-selector-onboarding .onb-btn');
  genderBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      genderBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onboardingData.gender = btn.dataset.gender;
    });
  });

  // Step 2: Weight & Activity level
  const activityBtns = document.querySelectorAll('.activity-selector-onboarding .onb-btn');
  activityBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activityBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      onboardingData.activityLevel = btn.dataset.activity;
    });
  });

  // Next Buttons
  const nextBtns = document.querySelectorAll('.onb-next-btn');
  nextBtns.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      if (currentStep === 1) {
        goToStep(2);
      } else if (currentStep === 2) {
        // Calculate goal
        const weightInput = document.getElementById('onb-weight');
        onboardingData.weight = Number(weightInput.value) || 60;

        let base = onboardingData.weight * 33;
        if (onboardingData.activityLevel === 'low') base *= 0.9;
        if (onboardingData.activityLevel === 'high') base *= 1.2;
        if (onboardingData.gender === 'female') base *= 0.95;

        let calculatedGoal = Math.round(base / 100) * 100;
        calculatedGoal = Math.max(1000, Math.min(5000, calculatedGoal));
        onboardingData.dailyGoal = calculatedGoal;

        document.getElementById('onb-calculated-val').textContent = calculatedGoal;
        goToStep(3);
      }
    });
  });

  // Finish Button
  const finishBtn = document.querySelector('.onb-finish-btn');
  if (finishBtn) {
    finishBtn.addEventListener('click', () => {
      const currentSettings = Storage.getSettings();
      const updatedSettings = {
        ...currentSettings,
        gender: onboardingData.gender,
        weight: onboardingData.weight,
        activityLevel: onboardingData.activityLevel,
        dailyGoal: onboardingData.dailyGoal,
        onboardingCompleted: true
      };
      Storage.saveSettings(updatedSettings);
      
      overlay.style.animation = 'fadeIn 0.3s ease reverse forwards';
      setTimeout(() => {
        overlay.style.display = 'none';
      }, 300);

      // Render home screen
      renderTab('home');

      // Trigger reminder reload if reminder module is loaded
      if (Reminder && typeof Reminder.startReminders === 'function') {
        Reminder.startReminders();
      }
    });
  }
}

// ---- Initialization ----

async function init() {
  // Wait for all modules to attempt loading
  await Promise.all(MODULE_IMPORTS);

  // Expose module render functions globally for cross-module calls
  if (Tracker?.render) window.renderTracker = Tracker.render;
  if (History?.render) window.renderHistory = History.render;
  if (Drinks?.render) window.renderDrinks = Drinks.render;
  if (Plant?.render) window.renderPlant = Plant.render;
  if (Settings?.render) window.renderSettings = Settings.render;

  // Initialize event listeners
  initEventListeners();

  // Setup Onboarding Flow
  setupOnboarding();

  // Initialize modules that have init functions
  if (Tracker?.init) Tracker.init();
  if (History?.init) History.init();
  if (Drinks?.init) Drinks.init();
  if (Plant?.init) Plant.init();
  if (Settings?.init) Settings.init();
  if (Reminder?.init) Reminder.init();

  // Render the default tab
  renderTab('home');

  console.log('💧 Nhắc Uống Nước - Initialized');
}

// Start on DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
