<!DOCTYPE html>
<html lang="id" data-theme="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#09090B" />
  <title>DuckGPT — Local Series 1.0</title>
  <style>
    :root {
      --bg-app: #09090B;
      --bg-sidebar: #0D0D10;
      --bg-surface: #121216;
      --bg-surface-2: #18181D;
      --bg-surface-hover: #202027;
      --bg-input: #0E0E12;
      --text-primary: #FAFAFA;
      --text-secondary: #A1A1AA;
      --text-muted: #71717A;
      --btn-primary-bg: #FAFAFA;
      --btn-primary-text: #09090B;
      --btn-primary-hover: #E4E4E7;
      --border: #222228;
      --border-strong: #32323B;
      --danger: #EF4444;
      --danger-soft: rgba(239, 68, 68, 0.12);
      --radius-sm: 8px;
      --radius-md: 12px;
      --radius-lg: 16px;
      --radius-pill: 999px;
      --shadow-md: 0 16px 40px rgba(0, 0, 0, 0.65);
      --font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      --sidebar-width: 264px;
      --sidebar-collapsed-width: 68px;
      --topbar-height: 56px;
    }

    [data-theme="light"] {
      --bg-app: #FAFAFA;
      --bg-sidebar: #FFFFFF;
      --bg-surface: #FFFFFF;
      --bg-surface-2: #F4F4F5;
      --bg-surface-hover: #E4E4E7;
      --bg-input: #FFFFFF;
      --text-primary: #09090B;
      --text-secondary: #52525B;
      --text-muted: #71717A;
      --btn-primary-bg: #09090B;
      --btn-primary-text: #FAFAFA;
      --btn-primary-hover: #27272A;
      --border: #E4E4E7;
      --border-strong: #D4D4D8;
      --shadow-md: 0 16px 40px rgba(0, 0, 0, 0.12);
    }

    *, *::before, *::after { box-sizing: border-box; }
    html, body {
      margin: 0; padding: 0; height: 100%;
      background: var(--bg-app); color: var(--text-primary);
      font-family: var(--font-sans); font-size: 14px; line-height: 1.55;
      -webkit-font-smoothing: antialiased; overflow: hidden;
    }
    button, input, select, textarea { font-family: inherit; font-size: inherit; color: inherit; }
    button { cursor: pointer; background: none; border: none; padding: 0; }
    h1, h2, h3, h4, p, ul { margin: 0; }
    ul { padding: 0; list-style: none; }
    code { font-family: var(--font-mono); font-size: 12.5px; padding: 2px 6px; border-radius: 5px; background: var(--bg-surface-2); border: 1px solid var(--border); }
    .hidden { display: none !important; }
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-thumb { background: var(--border-strong); border-radius: 999px; }

    /* Auth Screen */
    .auth-screen {
      position: fixed; inset: 0; z-index: 80; background: var(--bg-app);
      display: flex; align-items: center; justify-content: center; padding: 20px; overflow-y: auto;
    }
    .auth-card {
      width: 100%; max-width: 420px; background: var(--bg-surface);
      border: 1px solid var(--border-strong); border-radius: var(--radius-lg);
      padding: 28px; display: flex; flex-direction: column; gap: 18px; box-shadow: var(--shadow-md);
    }
    .auth-header { display: flex; flex-direction: column; align-items: center; text-align: center; gap: 8px; }
    .auth-tabs {
      display: grid; grid-template-columns: repeat(2, 1fr); gap: 4px; padding: 4px;
      border-radius: var(--radius-sm); background: var(--bg-input); border: 1px solid var(--border);
    }
    .auth-tab-btn { padding: 8px 10px; border-radius: 6px; font-size: 13px; font-weight: 600; color: var(--text-secondary); }
    .auth-tab-btn.active { background: var(--btn-primary-bg); color: var(--btn-primary-text); }
    .auth-divider { display: flex; align-items: center; gap: 10px; color: var(--text-muted); font-size: 12px; }
    .auth-divider::before, .auth-divider::after { content: ""; flex: 1; height: 1px; background: var(--border); }
    .google-btn {
      width: 100%; padding: 10px 14px; border-radius: var(--radius-sm); background: var(--bg-surface-2);
      border: 1px solid var(--border-strong); color: var(--text-primary); font-weight: 600;
      display: flex; align-items: center; justify-content: center; gap: 10px;
    }
    .google-btn:hover { background: var(--bg-surface-hover); border-color: var(--text-primary); }

    /* App Shell */
    .app-shell { display: flex; height: 100vh; height: 100dvh; width: 100%; overflow: hidden; }
    .sidebar {
      width: var(--sidebar-width); flex-shrink: 0; background: var(--bg-sidebar);
      border-right: 1px solid var(--border); display: flex; flex-direction: column; height: 100%; z-index: 40;
    }
    .sidebar.collapsed { width: var(--sidebar-collapsed-width); }
    .sidebar.collapsed .brand-text, .sidebar.collapsed .nav-label, .sidebar.collapsed .sidebar-section,
    .sidebar.collapsed .status-copy, .sidebar.collapsed .user-meta, .sidebar.collapsed #sidebarLogoutBtn { display: none; }
    .sidebar.collapsed .sidebar-top { justify-content: center; padding: 0 8px; }
    .sidebar.collapsed .brand-lockup { display: none; }
    .sidebar.collapsed .nav-item { justify-content: center; padding: 10px; }
    .sidebar.collapsed .local-status-card, .sidebar.collapsed .user-profile-row { justify-content: center; }

    .sidebar-top {
      height: var(--topbar-height); padding: 0 16px; border-bottom: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; gap: 10px;
    }
    .brand-lockup { display: flex; align-items: center; gap: 11px; min-width: 0; }
    .brand-logo {
      width: 32px; height: 32px; border-radius: var(--radius-sm);
      background: var(--btn-primary-bg); color: var(--btn-primary-text);
      display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .brand-text { display: flex; flex-direction: column; min-width: 0; }
    .brand-title { font-size: 14.5px; font-weight: 700; line-height: 1.2; }
    .brand-series { font-size: 11px; color: var(--text-muted); font-weight: 500; }

    .sidebar-nav { padding: 14px 12px; display: flex; flex-direction: column; gap: 4px; }
    .nav-item {
      display: flex; align-items: center; gap: 11px; width: 100%; padding: 9px 12px;
      border-radius: var(--radius-sm); font-size: 13.5px; font-weight: 500; color: var(--text-secondary);
      text-align: left; border: 1px solid transparent;
    }
    .nav-item:hover { background: var(--bg-surface-2); color: var(--text-primary); }
    .nav-item.active { background: var(--bg-surface-2); color: var(--text-primary); border-color: var(--border-strong); font-weight: 600; }

    .sidebar-section { flex: 1; overflow-y: auto; padding: 12px; border-top: 1px solid var(--border); }
    .sidebar-section-header {
      display: flex; align-items: center; justify-content: space-between; padding: 0 6px 8px;
      font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--text-muted);
    }
    .shortcut-list { display: flex; flex-direction: column; gap: 3px; }
    .shortcut-item {
      display: flex; align-items: center; gap: 9px; width: 100%; padding: 8px 10px;
      border-radius: var(--radius-sm); font-size: 13px; color: var(--text-secondary); text-align: left; border: 1px solid transparent;
    }
    .shortcut-item:hover { background: var(--bg-surface-2); color: var(--text-primary); }
    .shortcut-item.active { background: var(--bg-surface-2); border-color: var(--border-strong); color: var(--text-primary); font-weight: 600; }
    .shortcut-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .shortcut-empty { padding: 8px 10px; font-size: 12px; color: var(--text-muted); border: 1px dashed var(--border); border-radius: var(--radius-sm); }

    .sidebar-footer { padding: 12px; border-top: 1px solid var(--border); display: flex; flex-direction: column; gap: 10px; }
    .local-status-card { display: flex; align-items: center; gap: 10px; padding: 9px 11px; border-radius: var(--radius-sm); background: var(--bg-surface); border: 1px solid var(--border); }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; background: var(--text-muted); }
    .status-dot.local { background: var(--text-primary); box-shadow: 0 0 0 3px rgba(255, 255, 255, 0.12); }
    .status-copy { display: flex; flex-direction: column; min-width: 0; }
    .status-title { font-size: 12px; font-weight: 600; }
    .status-sub { font-size: 11px; color: var(--text-muted); }

    .user-profile-row { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 4px 6px; }
    .user-profile-left { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .user-avatar {
      width: 32px; height: 32px; border-radius: var(--radius-pill); background: var(--bg-surface-2);
      border: 1px solid var(--border-strong); display: inline-flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 13px; flex-shrink: 0;
    }
    .user-meta { display: flex; flex-direction: column; min-width: 0; }
    .user-name { font-size: 13px; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .user-role { font-size: 11px; color: var(--text-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    /* Main Column & Topbar */
    .main-column { flex: 1; min-width: 0; display: flex; flex-direction: column; height: 100%; overflow: hidden; }
    .topbar {
      height: var(--topbar-height); flex-shrink: 0; padding: 0 24px; background: var(--bg-sidebar);
      border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 12px;
    }
    .topbar-left, .topbar-breadcrumb, .topbar-right { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .topbar-title { font-size: 15px; font-weight: 650; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .status-pill {
      display: inline-flex; align-items: center; gap: 7px; padding: 5px 11px; border-radius: var(--radius-pill);
      background: var(--bg-surface-2); border: 1px solid var(--border); font-size: 12px; font-weight: 500; white-space: nowrap;
    }
    .status-pill.muted { background: transparent; color: var(--text-muted); }

    .page-container { flex: 1; overflow-y: auto; padding: 28px 32px; }
    .page-container.no-padding { padding: 0; overflow: hidden; display: flex; flex-direction: column; }
    .page-inner { max-width: 1140px; margin: 0 auto; display: flex; flex-direction: column; gap: 24px; }

    /* Components */
    .icon-btn {
      width: 32px; height: 32px; border-radius: var(--radius-sm); display: inline-flex;
      align-items: center; justify-content: center; color: var(--text-secondary); border: 1px solid transparent;
    }
    .icon-btn:hover { background: var(--bg-surface-2); border-color: var(--border); color: var(--text-primary); }
    .icon-btn-xs { width: 24px; height: 24px; }

    .btn {
      display: inline-flex; align-items: center; justify-content: center; gap: 7px; padding: 8px 15px;
      border-radius: var(--radius-sm); font-size: 13px; font-weight: 600; border: 1px solid transparent; white-space: nowrap;
    }
    .btn:disabled { opacity: 0.35; cursor: not-allowed; }
    .btn-primary { background: var(--btn-primary-bg); color: var(--btn-primary-text); }
    .btn-primary:hover:not(:disabled) { background: var(--btn-primary-hover); }
    .btn-secondary { background: var(--bg-surface-2); border-color: var(--border-strong); color: var(--text-primary); font-weight: 500; }
    .btn-secondary:hover:not(:disabled) { background: var(--bg-surface-hover); }
    .btn-danger { background: var(--danger-soft); border-color: rgba(239, 68, 68, 0.3); color: var(--danger); }
    .btn-sm { padding: 5px 11px; font-size: 12.5px; }

    .card { background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 20px; }
    .card-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
    .card-title { font-size: 15.5px; font-weight: 650; }
    .card-subtitle { font-size: 13px; color: var(--text-secondary); }

    .badge {
      display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: var(--radius-pill);
      font-size: 11.5px; font-weight: 600; border: 1px solid var(--border-strong); background: var(--bg-surface-2); color: var(--text-secondary);
    }
    .badge-atomic { background: var(--btn-primary-bg); border-color: var(--btn-primary-bg); color: var(--btn-primary-text); }
    .badge-standard { background: transparent; border-color: var(--border-strong); color: var(--text-primary); }

    .form-group { display: flex; flex-direction: column; gap: 7px; }
    .form-label { font-size: 13px; font-weight: 600; }
    .form-hint { font-size: 12px; color: var(--text-secondary); }
    .input, .select, .textarea {
      width: 100%; padding: 9px 12px; border-radius: var(--radius-sm);
      background: var(--bg-input); border: 1px solid var(--border-strong); color: var(--text-primary); outline: none;
    }
    .input:focus, .select:focus, .textarea:focus { border-color: var(--text-primary); }
    .textarea { resize: vertical; min-height: 92px; }

    .segmented-control {
      display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 4px; padding: 4px;
      border-radius: var(--radius-sm); background: var(--bg-input); border: 1px solid var(--border-strong);
    }
    .seg-option { padding: 6px 8px; border-radius: 6px; font-size: 12.5px; font-weight: 500; color: var(--text-secondary); text-align: center; }
    .seg-option.active { background: var(--btn-primary-bg); color: var(--btn-primary-text); font-weight: 650; }

    .model-cards-grid, .mode-choice-grid, .two-col-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
    .stats-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }

    .hero-banner {
      padding: 28px; border-radius: var(--radius-lg); background: var(--bg-surface);
      border: 1px solid var(--border); display: flex; flex-direction: column; gap: 20px;
    }
    .hero-heading { font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }
    .mode-card {
      text-align: left; padding: 20px; border-radius: var(--radius-md); background: var(--bg-surface-2);
      border: 1px solid var(--border); display: flex; flex-direction: column; gap: 12px;
    }
    .mode-card:hover { border-color: var(--text-primary); background: var(--bg-surface-hover); }
    .mode-card-icon {
      width: 38px; height: 38px; border-radius: var(--radius-sm); background: var(--bg-surface);
      border: 1px solid var(--border-strong); display: inline-flex; align-items: center; justify-content: center;
    }
    .stat-card { background: var(--bg-surface); border: 1px solid var(--border); border-radius: var(--radius-md); padding: 16px 18px; }
    .stat-label { font-size: 12px; color: var(--text-secondary); }
    .stat-value { font-size: 22px; font-weight: 700; margin: 4px 0 2px; }

    .list-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 11px 0; border-bottom: 1px solid var(--border); }
    .list-row:last-child { border-bottom: none; padding-bottom: 0; }
    .list-row:first-child { padding-top: 0; }

    /* Chat */
    .chat-shell { display: flex; flex-direction: column; height: 100%; overflow: hidden; }
    .chat-config-bar {
      padding: 10px 24px; background: var(--bg-surface); border-bottom: 1px solid var(--border);
      display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
    }
    .chat-config-controls { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .chat-thread { flex: 1; overflow-y: auto; padding: 24px; display: flex; flex-direction: column; gap: 14px; }
    .chat-empty-state {
      margin: auto; max-width: 560px; text-align: center; display: flex; flex-direction: column;
      align-items: center; gap: 12px; padding: 28px; border-radius: var(--radius-lg);
      border: 1px solid var(--border); background: var(--bg-surface);
    }
    .msg-item { max-width: 800px; width: 100%; margin: 0 auto; padding: 14px 18px; border-radius: var(--radius-md); border: 1px solid var(--border); background: var(--bg-surface); }
    .msg-item.user { background: var(--bg-surface-2); border-color: var(--border-strong); }
    .msg-meta { display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11.5px; color: var(--text-muted); margin-bottom: 8px; }
    .msg-body { white-space: pre-wrap; word-break: break-word; font-size: 14px; }
    .chat-composer { padding: 14px 24px calc(16px + env(safe-area-inset-bottom)); background: var(--bg-sidebar); border-top: 1px solid var(--border); }
    .composer-inner {
      max-width: 800px; margin: 0 auto; display: flex; gap: 10px; align-items: flex-end; padding: 8px;
      border-radius: var(--radius-md); background: var(--bg-surface); border: 1px solid var(--border-strong);
    }
    .composer-inner:focus-within { border-color: var(--text-primary); }
    .composer-textarea { flex: 1; min-height: 38px; max-height: 140px; padding: 8px 10px; border: none; background: transparent; resize: none; outline: none; }

    /* Workspace */
    .workspace-layout { display: flex; flex-direction: column; height: 100%; overflow: hidden; }
    .ws-header { padding: 12px 24px; background: var(--bg-surface); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
    .ws-tabs { display: flex; align-items: center; gap: 6px; padding: 8px 24px; background: var(--bg-sidebar); border-bottom: 1px solid var(--border); overflow-x: auto; }
    .ws-tab-btn { padding: 6px 13px; border-radius: var(--radius-sm); font-size: 13px; font-weight: 500; color: var(--text-secondary); border: 1px solid transparent; white-space: nowrap; }
    .ws-tab-btn.active { background: var(--bg-surface-2); border-color: var(--border-strong); color: var(--text-primary); font-weight: 600; }
    .ws-body { flex: 1; overflow: hidden; display: flex; }
    .explorer-split { display: grid; grid-template-columns: 300px minmax(0, 1fr); width: 100%; height: 100%; overflow: hidden; }
    .explorer-sidebar { background: var(--bg-sidebar); border-right: 1px solid var(--border); display: flex; flex-direction: column; height: 100%; overflow: hidden; }
    .explorer-toolbar { padding: 12px; border-bottom: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; }
    .explorer-actions-row { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .explorer-tree { flex: 1; overflow-y: auto; padding: 8px; }
    .tree-node-row { display: flex; align-items: center; justify-content: space-between; gap: 6px; padding: 6px 8px; border-radius: 6px; font-size: 13px; color: var(--text-secondary); cursor: pointer; }
    .tree-node-row:hover, .tree-node-row.active { background: var(--bg-surface-2); color: var(--text-primary); }
    .tree-node-left { display: flex; align-items: center; gap: 6px; min-width: 0; flex: 1; }
    .tree-node-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .tree-node-actions { display: none; align-items: center; gap: 2px; }
    .tree-node-row:hover .tree-node-actions, .tree-node-row.active .tree-node-actions { display: inline-flex; }
    .explorer-editor-pane { display: flex; flex-direction: column; height: 100%; overflow: hidden; }
    .editor-header { padding: 10px 18px; background: var(--bg-surface); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
    .editor-textarea { flex: 1; width: 100%; padding: 18px; border: none; background: var(--bg-app); color: var(--text-primary); font-family: var(--font-mono); font-size: 13px; line-height: 1.65; resize: none; outline: none; }

    .agents-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }
    .model-select-card { text-align: left; padding: 16px; border-radius: var(--radius-md); background: var(--bg-input); border: 1px solid var(--border); display: flex; flex-direction: column; gap: 8px; }
    .model-select-card.selected { border-color: var(--text-primary); background: var(--bg-surface-2); box-shadow: inset 0 0 0 1px var(--text-primary); }

    /* Modal & Toast */
    .modal-overlay { position: fixed; inset: 0; z-index: 90; background: rgba(0, 0, 0, 0.72); display: flex; align-items: center; justify-content: center; padding: 16px; }
    .modal-card { width: 100%; max-width: 480px; background: var(--bg-surface); border: 1px solid var(--border-strong); border-radius: var(--radius-lg); box-shadow: var(--shadow-md); padding: 22px; display: flex; flex-direction: column; gap: 16px; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 8px; }
    .toast-banner { position: fixed; bottom: 20px; right: 20px; z-index: 100; padding: 10px 16px; border-radius: var(--radius-sm); background: var(--btn-primary-bg); color: var(--btn-primary-text); font-weight: 600; font-size: 13px; box-shadow: var(--shadow-md); }
    .mobile-only { display: none; }

    @media (max-width: 860px) {
      .mobile-only { display: inline-flex; }
      .page-container { padding: 18px 16px; }
      .sidebar-backdrop { position: fixed; inset: 0; background: rgba(0, 0, 0, 0.6); z-index: 35; }
      .sidebar { position: fixed; top: 0; bottom: 0; left: 0; transform: translateX(-100%); }
      .sidebar.mobile-open { transform: translateX(0); }
      .stats-grid, .mode-choice-grid, .two-col-grid, .model-cards-grid { grid-template-columns: 1fr; }
      .explorer-split { grid-template-columns: 1fr; grid-template-rows: 46% 54%; }
      .explorer-sidebar { border-right: none; border-bottom: 1px solid var(--border); }
    }
  </style>
</head>
<body>
  <!-- LOGIN & CREATE ACCOUNT SCREEN -->
  <section id="authScreen" class="auth-screen hidden" aria-label="Halaman Masuk DuckGPT">
    <div class="auth-card">
      <div class="auth-header">
        <div class="brand-logo" style="width:42px;height:42px;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path d="M14.5 4.5C12.3 4.5 10.6 6.1 10.6 8.2C10.6 9.1 10.9 9.9 11.4 10.5L6.2 11.4C4.7 11.7 3.8 13.1 4.1 14.6C4.6 17.4 7.1 19.5 10.2 19.5H15.2C18.1 19.5 20.2 17.3 20.2 14.5C20.2 12.6 19.1 11.1 17.5 10.4C18.1 9.8 18.4 9 18.4 8.2C18.4 6.1 16.7 4.5 14.5 4.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
            <path d="M18.3 8.1H21L19.4 9.7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <circle cx="15.3" cy="7.6" r="1.1" fill="currentColor"/>
          </svg>
        </div>
        <h1 class="card-title" style="font-size:20px;">DuckGPT — Local Series 1.0</h1>
        <p class="card-subtitle">Masuk dengan Google atau Email untuk mengakses workspace dan memori lokalmu.</p>
      </div>

      <button type="button" id="authGoogleBtn" class="google-btn">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path d="M21.35 11.1H12v2.9h5.35c-.25 1.4-1.65 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.95S8.78 6.2 12 6.2c1.83 0 3.06.78 3.76 1.45l2.56-2.47C16.68 3.65 14.55 2.7 12 2.7 6.86 2.7 2.7 6.86 2.7 12s4.16 9.3 9.3 9.3c5.37 0 8.93-3.77 8.93-9.08 0-.61-.07-1.08-.18-1.12z" fill="currentColor"/>
        </svg>
        <span>Lanjutkan dengan Google</span>
      </button>

      <div class="auth-divider">atau gunakan email</div>

      <div class="auth-tabs">
        <button type="button" class="auth-tab-btn active" id="tabLoginMode">Masuk</button>
        <button type="button" class="auth-tab-btn" id="tabRegisterMode">Buat Akun</button>
      </div>

      <form id="emailLoginForm" class="form-group" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="loginEmailInput">Email</label>
          <input id="loginEmailInput" class="input" type="email" placeholder="nama@email.com" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="loginPasswordInput">Kata Sandi</label>
          <input id="loginPasswordInput" class="input" type="password" placeholder="Masukkan kata sandi" required />
        </div>
        <div id="loginErrorText" class="form-hint" style="color:var(--danger);"></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">Masuk dengan Email</button>
      </form>

      <form id="emailRegisterForm" class="form-group hidden" style="gap:12px;">
        <div class="form-group">
          <label class="form-label" for="regNameInput">Nama Panggilan</label>
          <input id="regNameInput" class="input" type="text" placeholder="Contoh: Azka" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="regEmailInput">Email</label>
          <input id="regEmailInput" class="input" type="email" placeholder="nama@email.com" required />
        </div>
        <div class="form-group">
          <label class="form-label" for="regPasswordInput">Kata Sandi</label>
          <input id="regPasswordInput" class="input" type="password" placeholder="Minimal 4 karakter" required />
        </div>
        <div id="registerErrorText" class="form-hint" style="color:var(--danger);"></div>
        <button type="submit" class="btn btn-primary" style="width:100%;">Buat Akun & Masuk</button>
      </form>
    </div>
  </section>

  <!-- MAIN APP SHELL -->
  <div id="appShell" class="app-shell">
    <div id="sidebarBackdrop" class="sidebar-backdrop hidden" aria-hidden="true"></div>

    <aside id="mainSidebar" class="sidebar" aria-label="Main Navigation">
      <div class="sidebar-top">
        <div class="brand-lockup">
          <div class="brand-logo" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path d="M14.5 4.5C12.3 4.5 10.6 6.1 10.6 8.2C10.6 9.1 10.9 9.9 11.4 10.5L6.2 11.4C4.7 11.7 3.8 13.1 4.1 14.6C4.6 17.4 7.1 19.5 10.2 19.5H15.2C18.1 19.5 20.2 17.3 20.2 14.5C20.2 12.6 19.1 11.1 17.5 10.4C18.1 9.8 18.4 9 18.4 8.2C18.4 6.1 16.7 4.5 14.5 4.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
              <path d="M18.3 8.1H21L19.4 9.7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
              <circle cx="15.3" cy="7.6" r="1.1" fill="currentColor"/>
            </svg>
          </div>
          <div class="brand-text">
            <span class="brand-title">DuckGPT</span>
            <span class="brand-series">Local Series 1.0</span>
          </div>
        </div>

        <button id="sidebarCollapseBtn" class="icon-btn" type="button" title="Toggle compact sidebar">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M9 4v16"/>
          </svg>
        </button>
      </div>

      <nav class="sidebar-nav">
        <button class="nav-item active" type="button" data-route="home"><span class="nav-label">Home</span></button>
        <button class="nav-item" type="button" data-route="new-conversation"><span class="nav-label">New Conversation</span></button>
        <button class="nav-item" type="button" data-route="conversations"><span class="nav-label">Conversations</span></button>
        <button class="nav-item" type="button" data-route="workspaces"><span class="nav-label">Workspaces</span></button>
        <button class="nav-item" type="button" data-route="agents"><span class="nav-label">Agents</span></button>
        <button class="nav-item" type="button" data-route="settings"><span class="nav-label">Settings</span></button>
      </nav>

      <div class="sidebar-section">
        <div class="sidebar-section-header">
          <span>Workspaces</span>
          <button id="sidebarQuickCreateWsBtn" class="icon-btn icon-btn-xs" type="button" title="New Workspace">+</button>
        </div>
        <div id="sidebarWorkspaceShortcuts" class="shortcut-list"></div>
      </div>

      <div class="sidebar-footer">
        <div class="local-status-card">
          <span class="status-dot local"></span>
          <div class="status-copy">
            <span class="status-title">Local Series</span>
            <span class="status-sub">ModuleLocal 1.0 · Smart Builder</span>
          </div>
        </div>

        <div class="user-profile-row">
          <div class="user-profile-left">
            <div id="sidebarUserAvatar" class="user-avatar">A</div>
            <div class="user-meta">
              <span id="sidebarUserName" class="user-name">Local Operator</span>
              <span id="sidebarUserEmail" class="user-role">Offline Session</span>
            </div>
          </div>
          <button id="sidebarLogoutBtn" class="icon-btn" type="button" title="Keluar / Ganti Akun">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </button>
        </div>
      </div>
    </aside>

    <div class="main-column">
      <header class="topbar">
        <div class="topbar-left">
          <button id="mobileMenuBtn" class="icon-btn mobile-only" type="button">☰</button>
          <div class="topbar-breadcrumb">
            <span id="topbarPageTitle" class="topbar-title">Home</span>
            <span id="topbarContextBadge" class="badge hidden"></span>
          </div>
        </div>
        <div class="topbar-right">
          <span class="status-pill"><span class="status-dot local"></span><span>ModuleLocal 1.0 · Active</span></span>
        </div>
      </header>

      <main id="pageContainer" class="page-container"></main>
    </div>
  </div>

  <div id="modalOverlay" class="modal-overlay hidden" role="dialog" aria-modal="true">
    <div id="modalCard" class="modal-card"></div>
  </div>
  <div id="toastBanner" class="toast-banner hidden" role="status"></div>

  <!-- LIBRARIES & ENGINE -->
  <script src="engine/lib-kamus.js"></script>
  <script src="engine/lib-animals.js"></script>
  <script src="engine/lib-coding.js"></script>
  <script src="engine/ml-reader.js"></script>
  <script src="engine/ml-memory.js"></script>
  <script src="engine/ml-reasoner.js"></script>
  <script src="engine/modulelocal-1.0.js"></script>

  <script>
    const DuckGPTDB = (() => {
      'use strict';
      const DB_NAME = 'DuckGPT_LocalSeries_1_0';
      const DB_VERSION = 2;
      let dbInstance = null;

      function open() {
        if (dbInstance) return Promise.resolve(dbInstance);
        return new Promise((resolve, reject) => {
          const request = indexedDB.open(DB_NAME, DB_VERSION);
          request.onupgradeneeded = (e) => {
            const db = e.target.result;
            ['settings', 'workspaces', 'conversations', 'agents'].forEach((s) => {
              if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: s === 'settings' ? 'key' : 'id' });
            });
            if (!db.objectStoreNames.contains('directoryHandles')) db.createObjectStore('directoryHandles', { keyPath: 'workspaceId' });
            if (!db.objectStoreNames.contains('accounts')) db.createObjectStore('accounts', { keyPath: 'email' });
          };
          request.onsuccess = (e) => { dbInstance = e.target.result; resolve(dbInstance); };
          request.onerror = () => reject(request.error);
        });
      }

      async function getAll(storeName) {
        const db = await open();
        return new Promise((resolve, reject) => {
          const req = db.transaction(storeName, 'readonly').objectStore(storeName).getAll();
          req.onsuccess = () => resolve(req.result || []);
          req.onerror = () => reject(req.error);
        });
      }

      async function getByKey(storeName, key) {
        const db = await open();
        return new Promise((resolve, reject) => {
          const req = db.transaction(storeName, 'readonly').objectStore(storeName).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => reject(req.error);
        });
      }

      async function put(storeName, value) {
        const db = await open();
        return new Promise((resolve, reject) => {
          const req = db.transaction(storeName, 'readwrite').objectStore(storeName).put(value);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      }

      async function remove(storeName, key) {
        const db = await open();
        return new Promise((resolve, reject) => {
          const req = db.transaction(storeName, 'readwrite').objectStore(storeName).delete(key);
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        });
      }

      async function saveDirectoryHandle(workspaceId, handle) {
        if (handle) await put('directoryHandles', { workspaceId, handle, savedAt: Date.now() });
      }

      async function getDirectoryHandle(workspaceId) {
        const rec = await getByKey('directoryHandles', workspaceId);
        return rec ? rec.handle : null;
      }

      return { open, getAll, getByKey, put, remove, saveDirectoryHandle, getDirectoryHandle };
    })();

    const DuckGPTUI = (() => {
      'use strict';
      let toastTimer = null;

      function escapeHTML(str) {
        return String(str ?? '')
          .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      }

      function formatDate(ts) {
        if (!ts) return '';
        return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
      }

      function showToast(msg) {
        const el = document.getElementById('toastBanner');
        el.textContent = msg;
        el.classList.remove('hidden');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
      }

      function openModal(html) {
        document.getElementById('modalCard').innerHTML = html;
        document.getElementById('modalOverlay').classList.remove('hidden');
      }

      function closeModal() {
        document.getElementById('modalOverlay').classList.add('hidden');
        document.getElementById('modalCard').innerHTML = '';
      }

      function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = true }) {
        return new Promise((resolve) => {
          openModal(`
            <div><h3 class="card-title" style="margin-bottom:6px;">${escapeHTML(title)}</h3><p class="card-subtitle">${escapeHTML(message)}</p></div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" id="mCancel">Batal</button>
              <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" id="mConfirm">${escapeHTML(confirmLabel)}</button>
            </div>
          `);
          document.getElementById('mCancel').onclick = () => { closeModal(); resolve(false); };
          document.getElementById('mConfirm').onclick = () => { closeModal(); resolve(true); };
        });
      }

      function promptDialog({ title, label, placeholder = '', defaultValue = '', confirmLabel = 'Simpan' }) {
        return new Promise((resolve) => {
          openModal(`
            <div>
              <h3 class="card-title" style="margin-bottom:12px;">${escapeHTML(title)}</h3>
              <div class="form-group">
                <label class="form-label">${escapeHTML(label)}</label>
                <input id="mPromptInp" class="input" type="text" placeholder="${escapeHTML(placeholder)}" value="${escapeHTML(defaultValue)}" />
              </div>
            </div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" id="mPromptCancel">Batal</button>
              <button type="button" class="btn btn-primary" id="mPromptOk">${escapeHTML(confirmLabel)}</button>
            </div>
          `);
          const inp = document.getElementById('mPromptInp');
          inp.focus();
          const submit = () => { const v = inp.value.trim(); closeModal(); resolve(v || null); };
          inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); submit(); } };
          document.getElementById('mPromptCancel').onclick = () => { closeModal(); resolve(null); };
          document.getElementById('mPromptOk').onclick = submit;
        });
      }

      function renderThinkingSelector(selected, attr = 'data-thinking-level') {
        return `<div class="segmented-control">${['Low', 'Medium', 'Hard', 'Extra']
          .map((l) => `<button type="button" class="seg-option ${selected === l ? 'active' : ''}" ${attr}="${l}">${l}</button>`)
          .join('')}</div>`;
      }

      function renderMessageBubbleHTML(msg, opName = 'Local Operator') {
        const isUser = msg.role === 'user';
        return `
          <div class="msg-item ${isUser ? 'user' : 'assistant'}">
            <div class="msg-meta">
              <span>${escapeHTML(isUser ? opName : msg.model || 'ModuleLocal 1.0')}</span>
              <span>${formatDate(msg.timestamp)}</span>
            </div>
            <div class="msg-body">${escapeHTML(msg.content)}</div>
          </div>
        `;
      }

      return { escapeHTML, formatDate, showToast, openModal, closeModal, confirmDialog, promptDialog, renderThinkingSelector, renderMessageBubbleHTML };
    })();

    const DuckGPTExplorer = (() => {
      'use strict';
      const isSupported = () => typeof window.showDirectoryPicker === 'function';

      async function pickWorkspaceDirectory() {
        if (!isSupported()) throw new Error('Browser ini belum mendukung File System Access API.');
        return await window.showDirectoryPicker({ id: 'duckgpt_ws', mode: 'readwrite' });
      }

      async function verifyPermission(handle, write = false) {
        if (!handle) return false;
        const mode = write ? 'readwrite' : 'read';
        if ((await handle.queryPermission?.({ mode })) === 'granted') return true;
        return (await handle.requestPermission?.({ mode })) === 'granted';
      }

      async function readDirectoryTree(rootHandle, expandedSet, parentPath = '', depth = 0) {
        if (!rootHandle || depth > 4) return [];
        const entries = [];
        for await (const [name, handle] of rootHandle.entries()) {
          const path = parentPath ? `${parentPath}/${name}` : name;
          const node = { name, kind: handle.kind, path, handle, parentHandle: rootHandle, children: [] };
          if (handle.kind === 'directory' && expandedSet.has(path)) {
            node.children = await readDirectoryTree(handle, expandedSet, path, depth + 1);
          }
          entries.push(node);
        }
        return entries.sort((a, b) => (a.kind !== b.kind ? (a.kind === 'directory' ? -1 : 1) : a.name.localeCompare(b.name)));
      }

      async function readFileContent(handle) {
        const file = await handle.getFile();
        return { name: file.name, text: await file.text() };
      }

      async function writeFileContent(handle, text) {
        const w = await handle.createWritable();
        await w.write(text);
        await w.close();
      }

      return { isSupported, pickWorkspaceDirectory, verifyPermission, readDirectoryTree, readFileContent, writeFileContent };
    })();

    (() => {
      'use strict';
      const SESSION_KEY = 'duckgpt_active_session_v1';

      const state = {
        currentUser: null,
        route: 'home',
        activeChatId: null,
        activeWorkspaceId: null,
        activeWorkspaceTab: 'explorer',
        selectedAgentId: null,
        isGenerating: false,
        settings: { theme: 'dark', defaultModel: 'ModuleLocal 1.0', defaultThinking: 'Medium', persistConversations: true },
        conversations: [],
        workspaces: [],
        agents: [],
        explorer: { handle: null, permissionGranted: false, error: '', tree: [], expandedPaths: new Set(), selectedFile: null }
      };

      const genId = (p) => `${p}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

      async function completeSignIn(acc) {
        state.currentUser = { name: acc.name, email: acc.email, provider: acc.provider || 'Email' };
        localStorage.setItem(SESSION_KEY, JSON.stringify(state.currentUser));
        if (typeof MLMemory !== 'undefined' && acc.name) {
          await MLMemory.learnFact(`nama user adalah ${acc.name}`, 'global').catch(() => {});
        }
        document.getElementById('sidebarUserAvatar').textContent = (acc.name || 'U').charAt(0).toUpperCase();
        document.getElementById('sidebarUserName').textContent = acc.name;
        document.getElementById('sidebarUserEmail').textContent = `${state.currentUser.provider} · ${acc.email}`;
        document.getElementById('authScreen').classList.add('hidden');
        DuckGPTUI.showToast(`Selamat datang, ${acc.name}!`);
        navigate('home');
      }

      function setupAuth() {
        const tabLogin = document.getElementById('tabLoginMode');
        const tabReg = document.getElementById('tabRegisterMode');
        const loginForm = document.getElementById('emailLoginForm');
        const regForm = document.getElementById('emailRegisterForm');

        tabLogin.onclick = () => {
          tabLogin.classList.add('active'); tabReg.classList.remove('active');
          loginForm.classList.remove('hidden'); regForm.classList.add('hidden');
        };
        tabReg.onclick = () => {
          tabReg.classList.add('active'); tabLogin.classList.remove('active');
          regForm.classList.remove('hidden'); loginForm.classList.add('hidden');
        };

        loginForm.onsubmit = async (e) => {
          e.preventDefault();
          const err = document.getElementById('loginErrorText');
          err.textContent = '';
          const email = document.getElementById('loginEmailInput').value.trim().toLowerCase();
          const password = document.getElementById('loginPasswordInput').value;
          const acc = await DuckGPTDB.getByKey('accounts', email);
          if (!acc) { err.textContent = 'Akun belum terdaftar. Klik tab Buat Akun dulu.'; return; }
          if (acc.password !== password) { err.textContent = 'Kata sandi salah.'; return; }
          await completeSignIn(acc);
        };

        regForm.onsubmit = async (e) => {
          e.preventDefault();
          const err = document.getElementById('registerErrorText');
          err.textContent = '';
          const name = document.getElementById('regNameInput').value.trim();
          const email = document.getElementById('regEmailInput').value.trim().toLowerCase();
          const password = document.getElementById('regPasswordInput').value;
          if (name.length < 2) { err.textContent = 'Nama minimal 2 karakter.'; return; }
          if (password.length < 4) { err.textContent = 'Kata sandi minimal 4 karakter.'; return; }
          if (await DuckGPTDB.getByKey('accounts', email)) { err.textContent = 'Email sudah terdaftar.'; return; }
          const acc = { email, name, password, provider: 'Email', createdAt: Date.now() };
          await DuckGPTDB.put('accounts', acc);
          await completeSignIn(acc);
        };

        document.getElementById('authGoogleBtn').onclick = () => {
          DuckGPTUI.openModal(`
            <div><h3 class="card-title">Masuk dengan Google</h3><p class="card-subtitle" style="margin-top:4px;">Masukkan nama dan alamat Gmail akunmu.</p></div>
            <div class="form-group"><label class="form-label">Nama Tampilan</label><input id="gName" class="input" placeholder="Contoh: Azka" /></div>
            <div class="form-group"><label class="form-label">Alamat Gmail</label><input id="gEmail" class="input" type="email" placeholder="azka@gmail.com" /></div>
            <div id="gErr" class="form-hint" style="color:var(--danger);"></div>
            <div class="modal-actions">
              <button type="button" class="btn btn-secondary" id="gCancel">Batal</button>
              <button type="button" class="btn btn-primary" id="gOk">Lanjutkan</button>
            </div>
          `);
          document.getElementById('gCancel').onclick = () => DuckGPTUI.closeModal();
          document.getElementById('gOk').onclick = async () => {
            const name = document.getElementById('gName').value.trim();
            const email = document.getElementById('gEmail').value.trim().toLowerCase();
            if (!name || !email.includes('@')) { document.getElementById('gErr').textContent = 'Isi nama dan Gmail dengan benar.'; return; }
            const acc = { email, name, password: '', provider: 'Google', createdAt: Date.now() };
            await DuckGPTDB.put('accounts', acc);
            DuckGPTUI.closeModal();
            await completeSignIn(acc);
          };
        };

        document.getElementById('sidebarLogoutBtn').onclick = async () => {
          const ok = await DuckGPTUI.confirmDialog({ title: 'Keluar Akun', message: 'Kembali ke halaman login?', confirmLabel: 'Keluar', danger: false });
          if (!ok) return;
          localStorage.removeItem(SESSION_KEY);
          state.currentUser = null;
          document.getElementById('authScreen').classList.remove('hidden');
        };
      }

      async function init() {
        await DuckGPTDB.open();
        const savedSettings = await DuckGPTDB.getByKey('settings', 'app_settings');
        if (savedSettings?.value) state.settings = { ...state.settings, ...savedSettings.value };
        state.conversations = await DuckGPTDB.getAll('conversations');
        state.workspaces = await DuckGPTDB.getAll('workspaces');
        state.agents = await DuckGPTDB.getAll('agents');

        document.documentElement.setAttribute('data-theme', state.settings.theme);
        setupAuth();
        bindGlobalEvents();
        renderSidebarShortcuts();

        const rawSession = localStorage.getItem(SESSION_KEY);
        if (rawSession) {
          const parsed = JSON.parse(rawSession);
          if (parsed?.email) { await completeSignIn(parsed); return; }
        }
        document.getElementById('authScreen').classList.remove('hidden');
      }

      function renderSidebarShortcuts() {
        const el = document.getElementById('sidebarWorkspaceShortcuts');
        if (state.workspaces.length === 0) {
          el.innerHTML = `<div class="shortcut-empty">No workspaces created</div>`;
          return;
        }
        el.innerHTML = state.workspaces
          .map((w) => `<button type="button" class="shortcut-item ${state.activeWorkspaceId === w.id && state.route === 'workspace-view' ? 'active' : ''}" data-open-ws="${w.id}"><span class="shortcut-name">${DuckGPTUI.escapeHTML(w.name)}</span></button>`)
          .join('');
      }

      function navigate(route, params = {}) {
        state.route = route;
        if (params.chatId !== undefined) state.activeChatId = params.chatId;
        if (params.workspaceId !== undefined) state.activeWorkspaceId = params.workspaceId;

        document.getElementById('mainSidebar').classList.remove('mobile-open');
        document.getElementById('sidebarBackdrop').classList.add('hidden');
        document.querySelectorAll('.nav-item[data-route]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-route') === route));
        renderSidebarShortcuts();

        const container = document.getElementById('pageContainer');
        const titleEl = document.getElementById('topbarPageTitle');
        const badgeEl = document.getElementById('topbarContextBadge');
        container.classList.remove('no-padding');
        badgeEl.classList.add('hidden');

        if (route === 'home') { titleEl.textContent = 'Home'; renderHome(container); }
        else if (route === 'new-conversation') { titleEl.textContent = 'New Conversation'; renderNewConv(container); }
        else if (route === 'conversations') { titleEl.textContent = 'Conversations'; renderConvList(container); }
        else if (route === 'chat') {
          container.classList.add('no-padding');
          const c = state.conversations.find((x) => x.id === state.activeChatId);
          titleEl.textContent = c ? c.title : 'Chat Mode';
          badgeEl.textContent = 'Chat Mode'; badgeEl.classList.remove('hidden');
          renderChat(container);
        }
        else if (route === 'workspaces') { titleEl.textContent = 'Workspaces'; renderWorkspaces(container); }
        else if (route === 'workspace-view') {
          container.classList.add('no-padding');
          const ws = state.workspaces.find((w) => w.id === state.activeWorkspaceId);
          titleEl.textContent = ws ? ws.name : 'Workspace';
          badgeEl.textContent = 'Workspace Mode'; badgeEl.classList.remove('hidden');
          renderWorkspaceView(container);
        }
        else if (route === 'agents') { titleEl.textContent = 'Agents'; renderAgents(container); }
        else if (route === 'settings') { titleEl.textContent = 'Settings'; renderSettings(container); }
      }

      function renderHome(container) {
        const userName = state.currentUser ? state.currentUser.name : 'Operator';
        container.innerHTML = `
          <div class="page-inner">
            <section class="hero-banner">
              <div>
                <span class="badge badge-standard" style="margin-bottom:10px;">ModuleLocal 1.0 · Compositional App Synthesizer</span>
                <h1 class="hero-heading">Halo, ${DuckGPTUI.escapeHTML(userName)}.</h1>
                <p class="card-subtitle" style="margin-top:6px;">Minta buatkan web/alat apapun (generator angka, kalkulator, toko belanja, mini game), tanya ciri hewan punah seperti Trex, atau cek tag HTML.</p>
              </div>
              <div class="mode-choice-grid">
                <button type="button" class="mode-card" id="btnStartChat">
                  <div><h2 class="card-title">Chat Mode</h2><p class="card-subtitle" style="margin-top:4px;">Percakapan lokal cerdas dengan pembuatan kode instan & belajar mandiri.</p></div>
                </button>
                <button type="button" class="mode-card" id="btnStartWs">
                  <div><h2 class="card-title">Workspace Mode</h2><p class="card-subtitle" style="margin-top:4px;">Kelola folder lokal dan hubungkan project ke Firebase.</p></div>
                </button>
              </div>
            </section>
          </div>
        `;
        document.getElementById('btnStartChat').onclick = () => startNewChat();
        document.getElementById('btnStartWs').onclick = () => openCreateWorkspaceModal();
      }

      function renderNewConv(container) {
        container.innerHTML = `
          <div class="page-inner" style="max-width:820px;">
            <div class="mode-choice-grid">
              <button type="button" class="mode-card" id="ncChat"><h3 class="card-title">Chat Mode</h3><p class="card-subtitle">Mulai obrolan baru tanpa folder.</p></button>
              <button type="button" class="mode-card" id="ncWs"><h3 class="card-title">Workspace Mode</h3><p class="card-subtitle">Buat workspace folder & Firebase.</p></button>
            </div>
          </div>
        `;
        document.getElementById('ncChat').onclick = () => startNewChat();
        document.getElementById('ncWs').onclick = () => openCreateWorkspaceModal();
      }

      async function startNewChat() {
        const chat = {
          id: genId('chat'),
          title: 'New Conversation',
          model: 'ModuleLocal 1.0',
          thinkingLevel: state.settings.defaultThinking,
          messages: [],
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
        state.conversations.unshift(chat);
        await DuckGPTDB.put('conversations', chat);
        navigate('chat', { chatId: chat.id });
      }

      function renderConvList(container) {
        container.innerHTML = `
          <div class="page-inner">
            <div class="card">
              <div class="card-header"><h2 class="card-title">Conversations</h2><button type="button" class="btn btn-primary btn-sm" id="clNew">+ New Chat</button></div>
              ${state.conversations.length === 0 ? '<p class="form-hint">Belum ada percakapan.</p>' : state.conversations.map((c) => `
                <div class="list-row">
                  <div><strong>${DuckGPTUI.escapeHTML(c.title)}</strong><div class="form-hint">${c.messages.length} pesan</div></div>
                  <div class="row">
                    <button type="button" class="btn btn-secondary btn-sm" data-open-chat="${c.id}">Buka</button>
                    <button type="button" class="btn btn-danger btn-sm" data-del-chat="${c.id}">Hapus</button>
                  </div>
                </div>`).join('')}
            </div>
          </div>
        `;
        document.getElementById('clNew').onclick = () => startNewChat();
        container.querySelectorAll('[data-del-chat]').forEach((b) => {
          b.onclick = async () => {
            const id = b.getAttribute('data-del-chat');
            state.conversations = state.conversations.filter((x) => x.id !== id);
            await DuckGPTDB.remove('conversations', id);
            renderConvList(container);
          };
        });
      }

      function renderChat(container) {
        const chat = state.conversations.find((c) => c.id === state.activeChatId);
        if (!chat) { startNewChat(); return; }
        const opName = state.currentUser ? state.currentUser.name : 'Local Operator';

        container.innerHTML = `
          <div class="chat-shell">
            <div class="chat-config-bar">
              <div class="chat-config-controls">
                <span class="badge badge-standard">ModuleLocal 1.0</span>
                <div style="min-width:240px;">${DuckGPTUI.renderThinkingSelector(chat.thinkingLevel, 'data-chat-thinking')}</div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" id="chatNewBtn">+ New Chat</button>
            </div>
            <div id="chatThread" class="chat-thread">
              ${chat.messages.length === 0
                ? `<div class="chat-empty-state"><h3 class="card-title">ModuleLocal 1.0 Siap</h3><p class="card-subtitle">Coba ketik: "buatkan generator angka serandom mungkin", "apa ciri trex", atau "gunanya &lt;button&gt; apa".</p></div>`
                : chat.messages.map((m) => DuckGPTUI.renderMessageBubbleHTML(m, opName)).join('')}
            </div>
            <div class="chat-composer">
              <div class="composer-inner">
                <textarea id="chatInput" class="composer-textarea" rows="1" placeholder="Tulis perintah atau pertanyaan..."></textarea>
                <button type="button" id="chatSendBtn" class="btn btn-primary btn-sm">Kirim</button>
              </div>
            </div>
          </div>
        `;

        const thread = document.getElementById('chatThread');
        thread.scrollTop = thread.scrollHeight;

        container.querySelectorAll('[data-chat-thinking]').forEach((b) => {
          b.onclick = async () => {
            chat.thinkingLevel = b.getAttribute('data-chat-thinking');
            await DuckGPTDB.put('conversations', chat);
            renderChat(container);
          };
        });

        document.getElementById('chatNewBtn').onclick = () => startNewChat();
        const input = document.getElementById('chatInput');
        const sendBtn = document.getElementById('chatSendBtn');

        const handleSend = async () => {
          const text = input.value.trim();
          if (!text || state.isGenerating) return;
          state.isGenerating = true;
          sendBtn.disabled = true;
          input.value = '';

          if (chat.messages.length === 0) chat.title = text.slice(0, 42);
          chat.messages.push({ id: genId('m'), role: 'user', content: text, timestamp: Date.now() });

          const aiMsg = { id: genId('m'), role: 'assistant', model: 'ModuleLocal 1.0', content: '...', timestamp: Date.now() };
          chat.messages.push(aiMsg);
          thread.innerHTML = chat.messages.map((m) => DuckGPTUI.renderMessageBubbleHTML(m, opName)).join('');
          thread.scrollTop = thread.scrollHeight;

          const bodyNodes = thread.querySelectorAll('.msg-body');
          const liveNode = bodyNodes[bodyNodes.length - 1];

          await ModuleLocalEngine.streamGenerate(
            text,
            { thinkingLevel: chat.thinkingLevel, history: chat.messages.slice(0, -1) },
            {
              onToken: (partial) => {
                aiMsg.content = partial;
                if (liveNode) liveNode.textContent = partial;
                thread.scrollTop = thread.scrollHeight;
              },
              onComplete: async (res) => {
                aiMsg.content = res.answer;
                chat.updatedAt = Date.now();
                await DuckGPTDB.put('conversations', chat);
                state.isGenerating = false;
                sendBtn.disabled = false;
                input.focus();
              }
            }
          );
        };

        sendBtn.onclick = handleSend;
        input.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } };
      }

      /* Workspaces & Firebase */
      function openCreateWorkspaceModal() {
        DuckGPTUI.openModal(`
          <div><h3 class="card-title">Buat Workspace Baru</h3><p class="card-subtitle" style="margin-top:4px;">Lingkungan proyek lokal dengan folder dan integrasi Firebase.</p></div>
          <div class="form-group"><label class="form-label">Nama Workspace</label><input id="wsNameInp" class="input" placeholder="Contoh: Toko Online Saya" /></div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" id="wsCancel">Batal</button>
            <button type="button" class="btn btn-primary" id="wsCreate">Buat</button>
          </div>
        `);
        document.getElementById('wsCancel').onclick = () => DuckGPTUI.closeModal();
        document.getElementById('wsCreate').onclick = async () => {
          const name = document.getElementById('wsNameInp').value.trim();
          if (!name) return;
          const ws = { id: genId('ws'), name, messages: [], firebase: { apiKey: '', databaseURL: '' }, createdAt: Date.now(), updatedAt: Date.now() };
          state.workspaces.unshift(ws);
          await DuckGPTDB.put('workspaces', ws);
          DuckGPTUI.closeModal();
          navigate('workspace-view', { workspaceId: ws.id });
        };
      }

      function renderWorkspaces(container) {
        container.innerHTML = `
          <div class="page-inner">
            <div class="card">
              <div class="card-header"><h2 class="card-title">Workspaces</h2><button type="button" class="btn btn-primary btn-sm" id="wsNewBtn">+ Workspace Baru</button></div>
              ${state.workspaces.length === 0 ? '<p class="form-hint">Belum ada workspace.</p>' : state.workspaces.map((w) => `
                <div class="list-row">
                  <div><strong>${DuckGPTUI.escapeHTML(w.name)}</strong><div class="form-hint">${w.firebase?.apiKey ? 'Firebase Terhubung' : 'Belum terhubung Firebase'}</div></div>
                  <div class="row">
                    <button type="button" class="btn btn-secondary btn-sm" data-open-ws="${w.id}">Buka</button>
                    <button type="button" class="btn btn-danger btn-sm" data-del-ws="${w.id}">Hapus</button>
                  </div>
                </div>`).join('')}
            </div>
          </div>
        `;
        document.getElementById('wsNewBtn').onclick = () => openCreateWorkspaceModal();
        container.querySelectorAll('[data-del-ws]').forEach((b) => {
          b.onclick = async () => {
            const id = b.getAttribute('data-del-ws');
            state.workspaces = state.workspaces.filter((x) => x.id !== id);
            await DuckGPTDB.remove('workspaces', id);
            renderSidebarShortcuts();
            renderWorkspaces(container);
          };
        });
      }

      async function renderWorkspaceView(container) {
        const ws = state.workspaces.find((w) => w.id === state.activeWorkspaceId);
        if (!ws) { navigate('workspaces'); return; }
        if (!ws.firebase) ws.firebase = { apiKey: '', databaseURL: '' };

        container.innerHTML = `
          <div class="workspace-layout">
            <div class="ws-header">
              <div><strong>${DuckGPTUI.escapeHTML(ws.name)}</strong> <span class="badge">${ws.firebase.apiKey ? 'Firebase Connected' : 'Local Workspace'}</span></div>
              <button type="button" class="btn btn-secondary btn-sm" id="wsPickFolderBtn">Pilih Folder Lokal</button>
            </div>
            <div class="ws-tabs">
              <button type="button" class="ws-tab-btn ${state.activeWorkspaceTab === 'chat' ? 'active' : ''}" data-ws-tab="chat">Workspace Chat</button>
              <button type="button" class="ws-tab-btn ${state.activeWorkspaceTab === 'firebase' ? 'active' : ''}" data-ws-tab="firebase">Firebase</button>
              <button type="button" class="ws-tab-btn ${state.activeWorkspaceTab === 'explorer' ? 'active' : ''}" data-ws-tab="explorer">File Explorer</button>
            </div>
            <div id="wsBody" class="ws-body"></div>
          </div>
        `;

        container.querySelectorAll('[data-ws-tab]').forEach((b) => {
          b.onclick = () => { state.activeWorkspaceTab = b.getAttribute('data-ws-tab'); renderWorkspaceView(container); };
        });

        document.getElementById('wsPickFolderBtn').onclick = async () => {
          try {
            const h = await DuckGPTExplorer.pickWorkspaceDirectory();
            state.explorer.handle = h;
            state.explorer.permissionGranted = true;
            await DuckGPTDB.saveDirectoryHandle(ws.id, h);
            DuckGPTUI.showToast(`Folder "${h.name}" terhubung!`);
            renderWorkspaceView(container);
          } catch (e) { DuckGPTUI.showToast(e.message); }
        };

        const body = document.getElementById('wsBody');
        if (state.activeWorkspaceTab === 'firebase') {
          body.innerHTML = `
            <div class="page-container">
              <div class="page-inner" style="max-width:640px;">
                <div class="card">
                  <h3 class="card-title" style="margin-bottom:6px;">Hubungkan Project ke Firebase</h3>
                  <p class="card-subtitle" style="margin-bottom:16px;">Masukkan API Key dan Database URL proyek Firebase kamu.</p>
                  <div class="form-group" style="gap:12px;">
                    <div><label class="form-label">Firebase API Key</label><input id="fbApiKeyInp" class="input" value="${DuckGPTUI.escapeHTML(ws.firebase.apiKey)}" placeholder="AIzaSy..." /></div>
                    <div><label class="form-label">Database URL</label><input id="fbDbUrlInp" class="input" value="${DuckGPTUI.escapeHTML(ws.firebase.databaseURL)}" placeholder="https://nama-project-default-rtdb.firebaseio.com" /></div>
                    <div class="row">
                      <button type="button" class="btn btn-primary" id="fbSaveBtn">Hubungkan Firebase</button>
                      ${ws.firebase.apiKey ? '<button type="button" class="btn btn-danger" id="fbDisconnectBtn">Putuskan</button>' : ''}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          `;
          document.getElementById('fbSaveBtn').onclick = async () => {
            ws.firebase.apiKey = document.getElementById('fbApiKeyInp').value.trim();
            ws.firebase.databaseURL = document.getElementById('fbDbUrlInp').value.trim();
            await DuckGPTDB.put('workspaces', ws);
            DuckGPTUI.showToast('Konfigurasi Firebase disimpan ke workspace!');
            renderWorkspaceView(container);
          };
          const discBtn = document.getElementById('fbDisconnectBtn');
          if (discBtn) discBtn.onclick = async () => {
            ws.firebase = { apiKey: '', databaseURL: '' };
            await DuckGPTDB.put('workspaces', ws);
            renderWorkspaceView(container);
          };
        } else if (state.activeWorkspaceTab === 'explorer') {
          const handle = state.explorer.handle || (await DuckGPTDB.getDirectoryHandle(ws.id));
          if (!handle) {
            body.innerHTML = `<div class="page-container"><div class="card"><p class="card-subtitle">Klik tombol <strong>Pilih Folder Lokal</strong> di kanan atas untuk membuka file proyek dari perangkatmu.</p></div></div>`;
          } else {
            const tree = await DuckGPTExplorer.readDirectoryTree(handle, state.explorer.expandedPaths);
            body.innerHTML = `
              <div class="explorer-split">
                <div class="explorer-sidebar"><div class="explorer-tree">${tree.map((n) => `<div class="tree-node-row" data-file-path="${DuckGPTUI.escapeHTML(n.name)}"><span class="tree-node-name">${n.kind === 'directory' ? '[Folder] ' : ''}${DuckGPTUI.escapeHTML(n.name)}</span></div>`).join('') || '<div class="form-hint" style="padding:8px;">Folder kosong</div>'}</div></div>
                <div class="explorer-editor-pane"><textarea id="wsFileEditor" class="editor-textarea" placeholder="Pilih file di sebelah kiri untuk melihat atau mengedit isinya..."></textarea></div>
              </div>
            `;
            body.querySelectorAll('[data-file-path]').forEach((row) => {
              row.onclick = async () => {
                const target = tree.find((x) => x.name === row.getAttribute('data-file-path'));
                if (target && target.kind === 'file') {
                  const data = await DuckGPTExplorer.readFileContent(target.handle);
                  document.getElementById('wsFileEditor').value = data.text;
                }
              };
            });
          }
        } else {
          // Workspace Chat
          const opName = state.currentUser ? state.currentUser.name : 'Local Operator';
          body.innerHTML = `
            <div class="chat-shell" style="width:100%;">
              <div id="wsThread" class="chat-thread">
                ${ws.messages.length === 0 ? `<div class="chat-empty-state"><h3 class="card-title">Workspace Chat: ${DuckGPTUI.escapeHTML(ws.name)}</h3><p class="card-subtitle">Tanya soal kode Firebase workspace ini atau minta buatkan komponen web baru.</p></div>` : ws.messages.map((m) => DuckGPTUI.renderMessageBubbleHTML(m, opName)).join('')}
              </div>
              <div class="chat-composer">
                <div class="composer-inner">
                  <textarea id="wsChatInp" class="composer-textarea" rows="1" placeholder="Ketik pesan di workspace..."></textarea>
                  <button type="button" id="wsChatSend" class="btn btn-primary btn-sm">Kirim</button>
                </div>
              </div>
            </div>
          `;
          const wsThread = document.getElementById('wsThread');
          wsThread.scrollTop = wsThread.scrollHeight;
          const wsInp = document.getElementById('wsChatInp');
          const sendWs = async () => {
            const txt = wsInp.value.trim();
            if (!txt) return;
            wsInp.value = '';
            ws.messages.push({ id: genId('m'), role: 'user', content: txt, timestamp: Date.now() });
            const aiMsg = { id: genId('m'), role: 'assistant', model: 'ModuleLocal 1.0', content: '...', timestamp: Date.now() };
            ws.messages.push(aiMsg);
            wsThread.innerHTML = ws.messages.map((m) => DuckGPTUI.renderMessageBubbleHTML(m, opName)).join('');
            const nodes = wsThread.querySelectorAll('.msg-body');
            const live = nodes[nodes.length - 1];

            await ModuleLocalEngine.streamGenerate(
              txt,
              { workspaceInfo: { id: ws.id, name: ws.name, firebase: ws.firebase }, history: ws.messages.slice(0, -1) },
              {
                onToken: (p) => { aiMsg.content = p; if (live) live.textContent = p; wsThread.scrollTop = wsThread.scrollHeight; },
                onComplete: async (r) => { aiMsg.content = r.answer; await DuckGPTDB.put('workspaces', ws); }
              }
            );
          };
          document.getElementById('wsChatSend').onclick = sendWs;
          wsInp.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendWs(); } };
        }
      }

      function renderAgents(container) {
        container.innerHTML = `
          <div class="page-inner">
            <div class="card">
              <h2 class="card-title" style="margin-bottom:6px;">Local Agents</h2>
              <p class="card-subtitle">Semua agent berjalan di atas ModuleLocal 1.0 dan Library terintegrasi.</p>
            </div>
          </div>
        `;
      }

      function renderSettings(container) {
        container.innerHTML = `
          <div class="page-inner" style="max-width:720px;">
            <div class="card">
              <h2 class="card-title" style="margin-bottom:14px;">Pengaturan Aplikasi</h2>
              <div class="form-group" style="gap:14px;">
                <div>
                  <label class="form-label">Tema Tampilan</label>
                  <div class="row" style="margin-top:6px;">
                    <button type="button" class="btn ${state.settings.theme === 'dark' ? 'btn-primary' : 'btn-secondary'} btn-sm" id="setDark">Dark Mode</button>
                    <button type="button" class="btn ${state.settings.theme === 'light' ? 'btn-primary' : 'btn-secondary'} btn-sm" id="setLight">Light Mode</button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        `;
        document.getElementById('setDark').onclick = async () => {
          state.settings.theme = 'dark';
          document.documentElement.setAttribute('data-theme', 'dark');
          await DuckGPTDB.put('settings', { key: 'app_settings', value: state.settings });
          renderSettings(container);
        };
        document.getElementById('setLight').onclick = async () => {
          state.settings.theme = 'light';
          document.documentElement.setAttribute('data-theme', 'light');
          await DuckGPTDB.put('settings', { key: 'app_settings', value: state.settings });
          renderSettings(container);
        };
      }

      function bindGlobalEvents() {
        document.getElementById('sidebarCollapseBtn').onclick = () => document.getElementById('mainSidebar').classList.toggle('collapsed');
        document.getElementById('mobileMenuBtn').onclick = () => {
          document.getElementById('mainSidebar').classList.add('mobile-open');
          document.getElementById('sidebarBackdrop').classList.remove('hidden');
        };
        document.getElementById('sidebarBackdrop').onclick = () => {
          document.getElementById('mainSidebar').classList.remove('mobile-open');
          document.getElementById('sidebarBackdrop').classList.add('hidden');
        };
        document.getElementById('sidebarQuickCreateWsBtn').onclick = () => openCreateWorkspaceModal();

        document.addEventListener('click', (e) => {
          const rBtn = e.target.closest('[data-route]');
          if (rBtn) { navigate(rBtn.getAttribute('data-route')); return; }
          const cBtn = e.target.closest('[data-open-chat]');
          if (cBtn) { navigate('chat', { chatId: cBtn.getAttribute('data-open-chat') }); return; }
          const wBtn = e.target.closest('[data-open-ws]');
          if (wBtn) { state.activeWorkspaceTab = 'chat'; navigate('workspace-view', { workspaceId: wBtn.getAttribute('data-open-ws') }); return; }
        });
      }

      init();
    })();
  </script>
</body>
</html>
