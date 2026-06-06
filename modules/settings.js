// =============================================================================
// modules/settings.js — Settings Tab (Organic Minimal Redesign)
// =============================================================================

import * as Storage from './storage.js';

let container = null;
let _debounceId = null;

const SOUND_OPTIONS = [
  { id: 'water-drop', icon: '💧', label: 'Giọt nước' },
  { id: 'bubble',     icon: '🫧', label: 'Bong bóng' },
  { id: 'chime',      icon: '🔔', label: 'Chuông' },
  { id: 'bell',       icon: '🎵', label: 'Tiếng chuông' }
];

export function init() {
  container = document.getElementById('tab-settings');
}

export function render() {
  if (!container) init();
  const s = Storage.getSettings();
  
  // Make sure default state is set
  if (s.remindersEnabled === undefined) {
    s.remindersEnabled = true;
  }

  container.innerHTML = `
    <div class="settings-page">
      <div class="settings-header">
        <h2 class="settings-title">Cài đặt</h2>
      </div>

      <!-- 1. Toggle Nhắc Nhở Ngay Đầu Trang -->
      <div class="settings-toggle-header">
        <div class="settings-toggle-label">
          <h3>🔔 Nhắc nhở uống nước</h3>
          <p>Nhận thông báo và âm thanh định kỳ</p>
        </div>
        <label class="switch">
          <input type="checkbox" id="set-reminders-toggle" ${s.remindersEnabled ? 'checked' : ''}>
          <span class="slider-round"></span>
        </label>
      </div>

      <!-- 2. Giờ Sinh Hoạt & Nhắc Nhở -->
      <div class="glass-card" id="reminders-config-card" style="display: ${s.remindersEnabled ? 'block' : 'none'};">
        <div class="settings-section-title">Thời gian nhắc nhở</div>
        
        <div class="setting-horizontal">
          <div class="setting-label-col">
            <span class="setting-label">Giờ thức dậy</span>
            <p class="setting-sublabel">Bắt đầu nhắc từ giờ này</p>
          </div>
          <input type="time" id="set-wake" value="${s.wakeTime || '07:00'}" />
        </div>

        <div class="setting-horizontal">
          <div class="setting-label-col">
            <span class="setting-label">Giờ đi ngủ</span>
            <p class="setting-sublabel">Kết thúc nhắc sau giờ này</p>
          </div>
          <input type="time" id="set-sleep" value="${s.sleepTime || '23:00'}" />
        </div>

        <div class="setting-horizontal" style="flex-direction: column; align-items: flex-start; gap: 8px;">
          <div style="display: flex; justify-content: space-between; width: 100%;">
            <span class="setting-label">Khoảng thời gian nhắc</span>
            <span class="setting-value" id="set-interval-label">${s.reminderInterval || 60} phút</span>
          </div>
          <input type="range" id="set-interval-slider" min="15" max="120" step="15" value="${s.reminderInterval || 60}" style="width: 100%;" />
        </div>
      </div>

      <!-- 3. Sức Khỏe & Mục Tiêu -->
      <div class="glass-card">
        <div class="settings-section-title">Sức khỏe & Mục tiêu</div>

        <div class="setting-horizontal" style="flex-direction: column; align-items: flex-start; gap: 8px;">
          <div style="display: flex; justify-content: space-between; width: 100%;">
            <span class="setting-label">Mục tiêu hàng ngày</span>
            <span class="setting-value" id="set-goal-label">${s.dailyGoal || 2000} ml</span>
          </div>
          <input type="range" id="set-goal-slider" min="500" max="5000" step="100" value="${s.dailyGoal || 2000}" style="width: 100%;" />
        </div>

        <div class="setting-horizontal" style="flex-direction: column; align-items: flex-start; gap: 8px;">
          <div style="display: flex; justify-content: space-between; width: 100%;">
            <span class="setting-label">Cân nặng của bạn</span>
            <span class="setting-value">${s.weight || 60} kg</span>
          </div>
          <input type="range" id="set-weight-slider" min="30" max="150" step="1" value="${s.weight || 60}" style="width: 100%;" />
        </div>

        <div class="setting-horizontal" style="flex-direction: column; align-items: flex-start; gap: 8px;">
          <span class="setting-label">Mức độ vận động</span>
          <div class="gender-options" id="set-activity-group" style="width: 100%;">
            <div class="gender-option ${s.activityLevel === 'low' ? 'active' : ''}" data-activity="low">🛋️ Ít</div>
            <div class="gender-option ${s.activityLevel === 'medium' ? 'active' : ''}" data-activity="medium">🚶 Vừa</div>
            <div class="gender-option ${s.activityLevel === 'high' ? 'active' : ''}" data-activity="high">🏃 Nhiều</div>
          </div>
        </div>

        <button type="button" class="btn btn--secondary" id="set-calc-btn" style="width: 100%; margin-top: 12px; padding: 10px;">
          🧮 Tính lượng nước tự động
        </button>
        <div id="calc-result" class="auto-calc-result" style="display: none;"></div>
      </div>

      <!-- 4. Âm Thanh -->
      <div class="glass-card">
        <div class="settings-section-title">Âm thanh thông báo</div>
        <div class="sound-options">
          ${SOUND_OPTIONS.map(opt => {
            const activeClass = s.soundId === opt.id ? 'active' : '';
            return `
            <div class="sound-option ${activeClass}" data-sound-id="${opt.id}">
              <span class="sound-name">${opt.icon} ${opt.label}</span>
              <button class="sound-preview" data-sound-id="${opt.id}">▶</button>
            </div>`;
          }).join('')}
        </div>
      </div>

      <!-- 5. Dữ Liệu -->
      <div class="glass-card" style="border-color: rgba(239, 68, 68, 0.15); background: rgba(239, 68, 68, 0.01);">
        <div class="settings-section-title" style="color: var(--danger); border-left-color: var(--danger);">Quản lý dữ liệu</div>
        <button type="button" class="btn btn--danger" id="set-reset-btn" style="width: 100%;">
          🗑️ Xóa toàn bộ dữ liệu
        </button>
      </div>

      <div class="app-version">
        <span>Phiên bản v1.0.0</span><br>
        <span>Made with 💧</span>
      </div>
    </div>
  `;

  _attachEvents();
}

function _saveDebounced() {
  clearTimeout(_debounceId);
  _debounceId = setTimeout(() => {
    _saveNow();
  }, 300);
}

function _saveNow() {
  const s = Storage.getSettings();

  // Reminders Enable toggle
  const toggleEl = document.getElementById('set-reminders-toggle');
  if (toggleEl) s.remindersEnabled = toggleEl.checked;

  // Wake / Sleep times
  const wakeEl = document.getElementById('set-wake');
  const sleepEl = document.getElementById('set-sleep');
  if (wakeEl) s.wakeTime = wakeEl.value;
  if (sleepEl) s.sleepTime = sleepEl.value;

  // Sliders
  const intervalEl = document.getElementById('set-interval-slider');
  const goalEl = document.getElementById('set-goal-slider');
  const weightEl = document.getElementById('set-weight-slider');

  if (intervalEl) s.reminderInterval = parseInt(intervalEl.value, 10);
  if (goalEl) s.dailyGoal = parseInt(goalEl.value, 10);
  if (weightEl) s.weight = parseInt(weightEl.value, 10);

  // Activity level
  const activeAct = container.querySelector('#set-activity-group .gender-option.active');
  if (activeAct) s.activityLevel = activeAct.dataset.activity;

  // Sound select
  const activeSound = container.querySelector('.sound-option.active');
  if (activeSound) s.soundId = activeSound.dataset.soundId;

  Storage.saveSettings(s);
  window.showToast('✅', 'Đã tự động lưu cài đặt!');

  // Restart Background scheduler
  import('./reminder.js').then(mod => {
    if (mod.startReminders) mod.startReminders();
  });
}

function _attachEvents() {
  // Toggle reminders UI card collapse
  const toggleEl = document.getElementById('set-reminders-toggle');
  const configCard = document.getElementById('reminders-config-card');
  if (toggleEl && configCard) {
    toggleEl.addEventListener('change', () => {
      configCard.style.display = toggleEl.checked ? 'block' : 'none';
      _saveNow();
    });
  }

  // Sliders label updates
  const intervalSlider = document.getElementById('set-interval-slider');
  if (intervalSlider) {
    intervalSlider.addEventListener('input', () => {
      document.getElementById('set-interval-label').textContent = intervalSlider.value + ' phút';
      _saveDebounced();
    });
  }

  const goalSlider = document.getElementById('set-goal-slider');
  if (goalSlider) {
    goalSlider.addEventListener('input', () => {
      document.getElementById('set-goal-label').textContent = goalSlider.value + ' ml';
      _saveDebounced();
    });
  }

  const weightSlider = document.getElementById('set-weight-slider');
  if (weightSlider) {
    weightSlider.addEventListener('input', () => {
      weightSlider.previousElementSibling.querySelector('.setting-value').textContent = weightSlider.value + ' kg';
      _saveDebounced();
    });
  }

  // Wake & Sleep time pickers
  ['set-wake', 'set-sleep'].forEach(id => {
    const picker = document.getElementById(id);
    if (picker) {
      picker.addEventListener('change', _saveNow);
    }
  });

  // Activity level selector
  const actGroup = document.getElementById('set-activity-group');
  if (actGroup) {
    actGroup.addEventListener('click', (e) => {
      const opt = e.target.closest('.gender-option');
      if (!opt) return;
      actGroup.querySelectorAll('.gender-option').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
      _saveNow();
    });
  }

  // Sound selectors & previews
  container.querySelectorAll('.sound-option').forEach(opt => {
    opt.addEventListener('click', (e) => {
      const previewBtn = e.target.closest('.sound-preview');
      const soundId = opt.dataset.soundId;

      if (previewBtn) {
        e.stopPropagation();
        import('./reminder.js').then(mod => {
          mod.playSound(soundId);
        });
      } else {
        container.querySelectorAll('.sound-option').forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        _saveNow();
      }
    });
  });

  // Calculator
  const calcBtn = document.getElementById('set-calc-btn');
  if (calcBtn) {
    calcBtn.addEventListener('click', () => {
      const s = Storage.getSettings();
      const weight = parseInt(document.getElementById('set-weight-slider')?.value, 10) || s.weight || 60;
      
      let base = weight * 33;
      
      // Activity adjust
      const activeAct = container.querySelector('#set-activity-group .gender-option.active');
      const act = activeAct ? activeAct.dataset.activity : s.activityLevel || 'medium';
      
      if (act === 'low') base *= 0.9;
      if (act === 'high') base *= 1.2;

      // Gender adjust
      if (s.gender === 'female') base *= 0.95;

      let recommended = Math.round(base / 100) * 100;
      recommended = Math.max(1000, Math.min(5000, recommended));

      const calcResult = document.getElementById('calc-result');
      if (calcResult) {
        calcResult.style.display = 'block';
        calcResult.innerHTML = `
          <p class="auto-calc-label">Lượng nước khuyến nghị hàng ngày:</p>
          <p class="auto-calc-value">${recommended} ml</p>
          <button class="btn btn--primary btn--sm" id="btn-apply-calculated" style="margin-top: 8px;">Áp dụng mục tiêu</button>
        `;

        document.getElementById('btn-apply-calculated')?.addEventListener('click', () => {
          // Set goal slider
          const slider = document.getElementById('set-goal-slider');
          if (slider) {
            slider.value = recommended;
            document.getElementById('set-goal-label').textContent = recommended + ' ml';
          }
          calcResult.style.display = 'none';
          _saveNow();
        });
      }
    });
  }

  // Reset Data button
  const resetBtn = document.getElementById('set-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      const html = `
        <div style="text-align: center; padding: 12px 0;">
          <span style="font-size: 48px; display: block; margin-bottom: 12px;">⚠️</span>
          <h3 style="margin-bottom: 8px;">Xóa toàn bộ dữ liệu?</h3>
          <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.5; margin-bottom: 24px;">Hành động này sẽ thiết lập lại mọi cài đặt và xóa toàn bộ lịch sử uống nước của bạn.</p>
          <div style="display: flex; gap: 8px; justify-content: center;">
            <button class="btn btn--secondary btn--sm" id="btn-reset-cancel">Hủy</button>
            <button class="btn btn--danger btn--sm" id="btn-reset-confirm">Xóa tất cả</button>
          </div>
        </div>
      `;
      window.openModal(html);

      document.getElementById('btn-reset-cancel')?.addEventListener('click', window.closeModal);
      document.getElementById('btn-reset-confirm')?.addEventListener('click', () => {
        Storage.clearAllData();
        window.closeModal();
        window.showToast('🗑️', 'Đã xóa toàn bộ dữ liệu!');
        setTimeout(() => {
          location.reload();
        }, 1000);
      });
    });
  }
}
