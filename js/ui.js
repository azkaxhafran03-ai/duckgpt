/**
 * DuckGPT Local Series 1.0 — Reusable UI Components, SVG Icons & Modals
 * Zero emoji policy: all icons are crisp inline SVGs.
 */

const DuckGPTUI = (() => {
  'use strict';

  const ICONS = {
    folder: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z" stroke-linejoin="round"/></svg>`,
    file: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>`,
    chevronRight: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="9 18 15 12 9 6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    chevronDown: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="6 9 12 15 18 9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    chat: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" stroke-linejoin="round"/></svg>`,
    agent: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="4" y="7" width="16" height="12" rx="3"/><path d="M12 3v4M9 12h.01M15 12h.01M9 16h6" stroke-linecap="round"/></svg>`,
    cpu: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M1 9h3M1 15h3M20 9h3M20 15h3" stroke-linecap="round"/></svg>`,
    plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14" stroke-linecap="round"/></svg>`,
    refresh: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m3 0V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/></svg>`,
    lock: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
    shield: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>`,
    send: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" stroke-linejoin="round"/></svg>`
  };

  let toastTimeout = null;

  function escapeHTML(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(timestamp) {
    if (!timestamp) return '';
    return new Date(timestamp).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function showToast(message) {
    const el = document.getElementById('toastBanner');
    if (!el) return;
    el.textContent = message;
    el.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.classList.add('hidden');
    }, 2600);
  }

  function openModal(htmlContent) {
    const overlay = document.getElementById('modalOverlay');
    const card = document.getElementById('modalCard');
    card.innerHTML = htmlContent;
    overlay.classList.remove('hidden');
  }

  function closeModal() {
    const overlay = document.getElementById('modalOverlay');
    const card = document.getElementById('modalCard');
    overlay.classList.add('hidden');
    card.innerHTML = '';
  }

  function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = true }) {
    return new Promise((resolve) => {
      openModal(`
        <div>
          <h3 class="card-title" style="margin-bottom:6px;">${escapeHTML(title)}</h3>
          <p class="card-subtitle">${escapeHTML(message)}</p>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="modalCancelBtn">Cancel</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="modalConfirmBtn">${escapeHTML(confirmLabel)}</button>
        </div>
      `);

      document.getElementById('modalCancelBtn').onclick = () => {
        closeModal();
        resolve(false);
      };
      document.getElementById('modalConfirmBtn').onclick = () => {
        closeModal();
        resolve(true);
      };
    });
  }

  function promptDialog({ title, label, placeholder = '', defaultValue = '', confirmLabel = 'Save' }) {
    return new Promise((resolve) => {
      openModal(`
        <div>
          <h3 class="card-title" style="margin-bottom:12px;">${escapeHTML(title)}</h3>
          <div class="form-group">
            <label class="form-label" for="modalPromptInput">${escapeHTML(label)}</label>
            <input id="modalPromptInput" class="input" type="text" placeholder="${escapeHTML(placeholder)}" value="${escapeHTML(defaultValue)}" />
          </div>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="modalPromptCancel">Cancel</button>
          <button type="button" class="btn btn-primary" id="modalPromptSubmit">${escapeHTML(confirmLabel)}</button>
        </div>
      `);

      const input = document.getElementById('modalPromptInput');
      input.focus();
      input.select();

      const submit = () => {
        const val = input.value.trim();
        closeModal();
        resolve(val || null);
      };

      input.onkeydown = (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          submit();
        }
      };

      document.getElementById('modalPromptCancel').onclick = () => {
        closeModal();
        resolve(null);
      };
      document.getElementById('modalPromptSubmit').onclick = submit;
    });
  }

  function renderThinkingSelector(selectedLevel, attrName = 'data-thinking-level') {
    const levels = ['Low', 'Medium', 'Hard', 'Extra'];
    return `
      <div class="segmented-control" role="radiogroup" aria-label="Thinking Level">
        ${levels
          .map(
            (lvl) => `
            <button
              type="button"
              class="seg-option ${selectedLevel === lvl ? 'active' : ''}"
              ${attrName}="${lvl}"
              aria-checked="${selectedLevel === lvl}"
            >${lvl}</button>
          `
          )
          .join('')}
      </div>
    `;
  }

  return {
    ICONS,
    escapeHTML,
    formatDate,
    showToast,
    openModal,
    closeModal,
    confirmDialog,
    promptDialog,
    renderThinkingSelector
  };
})();
