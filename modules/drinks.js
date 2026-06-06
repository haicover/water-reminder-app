// =============================================================================
// modules/drinks.js — Drinks Management Tab (Organic Minimal Redesign)
// =============================================================================

import * as Storage from './storage.js';

const DRINK_EMOJIS = [
  '💧', '🍵', '☕', '🥛', '🧃', '🥤', '🫧', '🍺',
  '🧋', '🍷', '🥂', '🍹', '🍶', '🫗', '🥥', '🍸',
  '🧊', '🫖'
];

const DEFAULT_DRINK_IDS = ['water']; // Only protect water from deletion

let container = null;

export function init() {
  container = document.getElementById('tab-drinks');
}

export function render() {
  if (!container) init();
  const drinkTypes = Storage.getDrinkTypes();

  container.innerHTML = `
    <div class="drinks-page">
      <div class="drinks-header">
        <h2 class="drinks-title">Đồ uống của bạn</h2>
      </div>
      <div class="drinks-list">
        ${drinkTypes.map(d => _renderCard(d)).join('')}
        ${_renderAddCard()}
      </div>
    </div>
  `;

  _attachEvents();
}

function _renderCard(drink) {
  const isDefault = DEFAULT_DRINK_IDS.includes(drink.id);
  const pct = Math.round(drink.hydrationFactor * 100);

  return `
    <div class="drink-item" data-id="${drink.id}">
      <div class="drink-icon-wrap">${drink.icon}</div>
      <div class="drink-details">
        <span class="drink-name">${drink.name}</span>
        <div class="drink-factor">Hệ số hydrat hóa: ${pct}%</div>
        <div class="drink-factor-bar">
          <div class="drink-factor-fill" style="width:${pct}%"></div>
        </div>
      </div>
      <div class="drink-actions">
        <button class="btn--icon drink-edit-btn" data-id="${drink.id}" title="Chỉnh sửa" style="width: 32px; height: 32px; font-size: 13px;">✏️</button>
        ${isDefault ? '' : `
        <button class="btn--icon drink-delete-btn" data-id="${drink.id}" title="Xóa" style="width: 32px; height: 32px; font-size: 13px;">🗑️</button>`}
      </div>
    </div>`;
}

function _renderAddCard() {
  return `
    <div class="add-drink-btn" id="drinks-add-btn">
      <span>➕</span> Thêm đồ uống mới
    </div>`;
}

function _openFormModal(existing = null) {
  const isEdit  = !!existing;
  const title   = isEdit ? 'Chỉnh sửa đồ uống' : 'Thêm đồ uống mới';
  const name    = existing ? existing.name : '';
  const icon    = existing ? existing.icon : '💧';
  const factor  = existing ? existing.hydrationFactor : 1.0;
  const pct     = Math.round(factor * 100);

  const emojiGrid = DRINK_EMOJIS.map(e => {
    const sel = e === icon ? 'selected' : '';
    return `<div class="emoji-option ${sel}" data-emoji="${e}">${e}</div>`;
  }).join('');

  const html = `
    <div style="padding: 6px 0;">
      <h3 style="margin-bottom: var(--space-md); text-align: center;">${title}</h3>
      
      <div class="form-group">
        <label class="form-label">Tên đồ uống</label>
        <input type="text" id="drink-name-input" class="form-input" placeholder="Ví dụ: Trà hoa cúc" value="${name}" maxlength="20" />
      </div>

      <div class="form-group">
        <label class="form-label">Chọn biểu tượng</label>
        <div class="emoji-picker" id="drink-emoji-grid">
          ${emojiGrid}
        </div>
        <input type="hidden" id="drink-icon-input" value="${icon}" />
      </div>

      <div class="form-group" style="margin-top: 12px;">
        <div style="display: flex; justify-content: space-between; width: 100%;">
          <label class="form-label">Hệ số hydrat hóa</label>
          <span class="setting-value" id="drink-factor-display">${pct}%</span>
        </div>
        <input type="range" id="drink-factor-slider" min="50" max="100" step="5" value="${pct}" style="width: 100%;" />
      </div>

      <div style="display: flex; gap: 8px; justify-content: flex-end; margin-top: 24px;">
        <button class="btn btn--secondary btn--sm" id="drink-form-cancel">Hủy</button>
        <button class="btn btn--primary btn--sm" id="drink-form-save">Lưu</button>
      </div>
    </div>`;

  window.openModal(html);

  const slider  = document.getElementById('drink-factor-slider');
  const display = document.getElementById('drink-factor-display');
  slider.addEventListener('input', () => { display.textContent = slider.value + '%'; });

  const grid    = document.getElementById('drink-emoji-grid');
  const hidden  = document.getElementById('drink-icon-input');
  grid.addEventListener('click', (e) => {
    const opt = e.target.closest('.emoji-option');
    if (!opt) return;
    grid.querySelectorAll('.emoji-option').forEach(o => o.classList.remove('selected'));
    opt.classList.add('selected');
    hidden.value = opt.dataset.emoji;
  });

  document.getElementById('drink-form-cancel').addEventListener('click', window.closeModal);

  document.getElementById('drink-form-save').addEventListener('click', () => {
    const newName   = document.getElementById('drink-name-input').value.trim();
    const newIcon   = document.getElementById('drink-icon-input').value;
    const newFactor = parseInt(document.getElementById('drink-factor-slider').value, 10) / 100;

    if (!newName) {
      window.showToast('⚠️', 'Vui lòng điền tên loại nước.');
      return;
    }

    if (isEdit) {
      const types = Storage.getDrinkTypes().map(d => {
        if (d.id === existing.id) {
          return { ...d, name: newName, icon: newIcon, hydrationFactor: newFactor };
        }
        return d;
      });
      Storage.saveDrinkTypes(types);
      window.showToast('✅', `Đã cập nhật ${newName}!`);
    } else {
      const newType = {
        id: 'custom_' + Date.now(),
        name: newName,
        icon: newIcon,
        hydrationFactor: newFactor
      };
      Storage.addDrinkType(newType);
      window.showToast('✅', `Đã thêm ${newName}!`);
    }

    window.closeModal();
    render();
  });
}

function _openDeleteModal(drink) {
  if (drink.id === 'water') {
    window.showToast('⚠️', 'Không thể xóa loại nước lọc này.');
    return;
  }

  const html = `
    <div style="text-align: center; padding: 12px 0;">
      <span style="font-size: 48px; display: block; margin-bottom: 12px;">🗑️</span>
      <h3>Xóa loại đồ uống?</h3>
      <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 24px;">Bạn có chắc muốn xóa <strong>${drink.name}</strong>?</p>
      <div style="display: flex; gap: 8px; justify-content: center;">
        <button class="btn btn--secondary btn--sm" id="del-drink-cancel">Hủy</button>
        <button class="btn btn--danger btn--sm" id="del-drink-confirm">Xóa</button>
      </div>
    </div>`;

  window.openModal(html);

  document.getElementById('del-drink-cancel').addEventListener('click', window.closeModal);
  document.getElementById('del-drink-confirm').addEventListener('click', () => {
    Storage.deleteDrinkType(drink.id);
    window.showToast('🗑️', `Đã xóa ${drink.name}`);
    window.closeModal();
    render();
  });
}

function _attachEvents() {
  container.addEventListener('click', (e) => {
    if (e.target.closest('#drinks-add-btn')) {
      _openFormModal(null);
      return;
    }

    const editBtn = e.target.closest('.drink-edit-btn');
    if (editBtn) {
      const id = editBtn.dataset.id;
      const drink = Storage.getDrinkTypes().find(d => d.id === id);
      if (drink) _openFormModal(drink);
      return;
    }

    const delBtn = e.target.closest('.drink-delete-btn');
    if (delBtn) {
      const id = delBtn.dataset.id;
      const drink = Storage.getDrinkTypes().find(d => d.id === id);
      if (drink) _openDeleteModal(drink);
      return;
    }
  });
}
