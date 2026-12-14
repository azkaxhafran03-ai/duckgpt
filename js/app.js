/**
 * DuckGPT Local Series 1.0 — Main Application Controller
 * Coordinates Navigation, Home Dashboard, Chat Mode, Workspace Mode,
 * Agent System (with independent per-agent thinking levels), and Settings.
 */

(() => {
  'use strict';

  /* ========================================================================
     1. SYSTEM DEFINITIONS & CONSTANTS
     ======================================================================== */

  const MODELS = {
    'ModuleLocal 1.0': {
      name: 'ModuleLocal 1.0',
      category: 'Standard Local Model',
      availability: 'Local Series',
      badgeClass: 'badge-standard',
      summary: 'Balanced local model for everyday structured tasks, navigation, and standard reasoning.'
    },
    'AtomicLocal 1.0': {
      name: 'AtomicLocal 1.0',
      category: 'Advanced Local Model',
      availability: 'Local Series',
      badgeClass: 'badge-atomic',
      summary: 'Higher-capability local model designed for complex code analysis, deeper multi-step evaluation, and demanding workspace tasks.'
    }
  };

  const THINKING_DESCRIPTIONS = {
    Low: 'Faster processing · Simpler analysis · Lower intended resource usage',
    Medium: 'Normal analysis · Context understanding · General problem solving',
    Hard: 'Deeper analysis · Breaks complex problems into smaller parts · More extensive evaluation',
    Extra: 'Highest reasoning budget · Deep analysis · More extensive checking and evaluation'
  };

  const AGENT_ROLES = [
    'Coding & Programming',
    'Research & Analysis',
    'File Manager',
    'Creative Assistant',
    'General Assistant',
    'Custom Role'
  ];

  const FUTURE_LEARNING_MODULES = [
    { name: 'Message Reader', desc: 'Parses incoming user prompts and workspace context.' },
    { name: 'Problem Analyzer', desc: 'Decomposes task structure and selects reasoning depth.' },
    { name: 'Memory Processor', desc: 'Formats structured facts for project-scoped memory.' },
    { name: 'Learning Engine', desc: 'Future adaptive rule refinement (not active in v1.0).' },
    { name: 'Response Engine', desc: 'Generates local model output once inference is integrated.' },
    { name: 'Conversation Storage', desc: 'Persists local chat sessions and metadata.' },
    { name: 'Memory Retrieval', desc: 'Queries relevant prior conversations and workspace context.' },
    { name: 'Correction Engine', desc: 'Identifies user corrections across follow-up turns.' }
  ];

  /* ========================================================================
     2. APPLICATION STATE
     ======================================================================== */

  const state = {
    route: 'home',
    activeChatId: null,
    activeWorkspaceId: null,
    activeWorkspaceTab: 'explorer', // 'explorer' | 'chat' | 'agents' | 'settings'
    selectedAgentId: null,
    agentFilterWorkspaceId: 'all',

    settings: {
      theme: 'dark',
      defaultModel: 'ModuleLocal 1.0',
      defaultThinking: 'Medium',
      persistConversations: true
    },

    conversations: [],
    workspaces: [],
    agents: [],

    // Runtime Explorer State (not serialized to JSON)
    explorer: {
      handle: null,
      permissionGranted: false,
      error: '',
      tree: [],
      expandedPaths: new Set(),
      selectedFile: null, // { name, path, handle, parentHandle, content, dirty }
      searchQuery: ''
    }
  };

  /* ========================================================================
     3. INITIALIZATION & SEEDING
     ======================================================================== */

  function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  async function init() {
    try {
      await DuckGPTDB.open();

      const savedSettings = await DuckGPTDB.getByKey('settings', 'app_settings');
      if (savedSettings && savedSettings.value) {
        state.settings = { ...state.settings, ...savedSettings.value };
      }

      state.conversations = await DuckGPTDB.getAll('conversations');
      state.workspaces = await DuckGPTDB.getAll('workspaces');
      state.agents = await DuckGPTDB.getAll('agents');

      // Seed default demonstration agents if none exist yet so independent thinking levels are immediately visible
      if (state.agents.length === 0) {
        const starterAgents = [
          {
            id: generateId('agent'),
            name: 'Coding Agent',
            model: 'AtomicLocal 1.0',
            thinkingLevel: 'Extra',
            role: 'Coding & Programming',
            instructions: 'Focus on clean modular architecture, debugging, and strict file safety.',
            workspaceId: null,
            activity: [{ text: 'Agent profile initialized (UI prototype)', timestamp: Date.now() }]
          },
          {
            id: generateId('agent'),
            name: 'Research Agent',
            model: 'ModuleLocal 1.0',
            thinkingLevel: 'Medium',
            role: 'Research & Analysis',
            instructions: 'Synthesize technical documentation and organize structured project notes.',
            workspaceId: null,
            activity: [{ text: 'Agent profile initialized (UI prototype)', timestamp: Date.now() }]
          },
          {
            id: generateId('agent'),
            name: 'File Manager Agent',
            model: 'AtomicLocal 1.0',
            thinkingLevel: 'Hard',
            role: 'File Manager',
            instructions: 'Assist with directory structure inspection inside authorized workspaces only.',
            workspaceId: null,
            activity: [{ text: 'Agent profile initialized (UI prototype)', timestamp: Date.now() }]
          }
        ];

        for (const ag of starterAgents) {
          state.agents.push(ag);
          await DuckGPTDB.put('agents', ag);
        }
      }
    } catch (err) {
      DuckGPTUI.showToast(`Storage notice: ${err.message}`);
    }

    applyTheme(state.settings.theme);
    bindGlobalEvents();
    renderSidebarShortcuts();
    navigate('home');
  }

  async function persistSettings() {
    await DuckGPTDB.put('settings', { key: 'app_settings', value: state.settings });
  }

  function applyTheme(theme) {
    state.settings.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', state.settings.theme === 'dark' ? '#0E0F12' : '#FFFFFF');
    }
  }

  /* ========================================================================
     4. NAVIGATION & SIDEBAR
     ======================================================================== */

  function navigate(route, params = {}) {
    state.route = route;
    if (params.chatId !== undefined) state.activeChatId = params.chatId;
    if (params.workspaceId !== undefined) state.activeWorkspaceId = params.workspaceId;
    if (params.agentId !== undefined) state.selectedAgentId = params.agentId;

    // Close mobile sidebar drawer
    document.getElementById('mainSidebar').classList.remove('mobile-open');
    document.getElementById('sidebarBackdrop').classList.add('hidden');

    // Update active nav item
    const routeHighlightMap = {
      home: 'home',
      'new-conversation': 'new-conversation',
      chat: 'conversations',
      conversations: 'conversations',
      workspaces: 'workspaces',
      'workspace-view': 'workspaces',
      agents: 'agents',
      'create-agent': 'agents',
      'agent-details': 'agents',
      settings: 'settings'
    };

    const activeNavKey = routeHighlightMap[route] || route;
    document.querySelectorAll('.nav-item[data-route]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-route') === activeNavKey);
    });

    renderSidebarShortcuts();

    const container = document.getElementById('pageContainer');
    const titleEl = document.getElementById('topbarPageTitle');
    const badgeEl = document.getElementById('topbarContextBadge');

    container.classList.remove('no-padding');
    badgeEl.classList.add('hidden');

    switch (route) {
      case 'home':
        titleEl.textContent = 'Home';
        renderHomePage(container);
        break;
      case 'new-conversation':
        titleEl.textContent = 'New Conversation';
        renderNewConversationPage(container);
        break;
      case 'conversations':
        titleEl.textContent = 'Conversations';
        renderConversationsPage(container);
        break;
      case 'chat': {
        container.classList.add('no-padding');
        const chat = state.conversations.find((c) => c.id === state.activeChatId);
        titleEl.textContent = chat ? chat.title : 'Chat Mode';
        badgeEl.textContent = 'Chat Mode';
        badgeEl.classList.remove('hidden');
        renderChatPage(container);
        break;
      }
      case 'workspaces':
        titleEl.textContent = 'Workspaces';
        renderWorkspacesPage(container);
        break;
      case 'workspace-view': {
        container.classList.add('no-padding');
        const ws = state.workspaces.find((w) => w.id === state.activeWorkspaceId);
        titleEl.textContent = ws ? ws.name : 'Workspace';
        badgeEl.textContent = 'Workspace Mode';
        badgeEl.classList.remove('hidden');
        renderWorkspaceView(container);
        break;
      }
      case 'agents':
        titleEl.textContent = 'Agent Manager';
        renderAgentsPage(container);
        break;
      case 'create-agent':
        titleEl.textContent = 'Create New Agent';
        renderCreateAgentPage(container);
        break;
      case 'agent-details':
        titleEl.textContent = 'Agent Details';
        renderAgentDetailsPage(container);
        break;
      case 'settings':
        titleEl.textContent = 'Settings';
        renderSettingsPage(container);
        break;
      default:
        navigate('home');
    }
  }

  function renderSidebarShortcuts() {
    const listEl = document.getElementById('sidebarWorkspaceShortcuts');
    if (!listEl) return;

    if (state.workspaces.length === 0) {
      listEl.innerHTML = `<div class="shortcut-empty">No workspaces created</div>`;
      return;
    }

    listEl.innerHTML = state.workspaces
      .map((ws) => {
        const isCurrent = state.route === 'workspace-view' && state.activeWorkspaceId === ws.id;
        return `
          <button type="button" class="shortcut-item ${isCurrent ? 'active' : ''}" data-open-ws="${ws.id}">
            ${DuckGPTUI.ICONS.folder}
            <span class="shortcut-name">${DuckGPTUI.escapeHTML(ws.name)}</span>
          </button>
        `;
      })
      .join('');
  }

  /* ========================================================================
     5. HOME PAGE
     ======================================================================== */

  function renderHomePage(container) {
    const recentChats = [...state.conversations]
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
      .slice(0, 4);

    const recentWorkspaces = [...state.workspaces]
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt))
      .slice(0, 4);

    container.innerHTML = `
      <div class="page-inner">
        <section class="hero-banner">
          <div>
            <span class="badge badge-standard" style="margin-bottom:10px;">Local Series 1.0 · UI Foundation</span>
            <h1 class="hero-heading">Your local AI workspace.</h1>
            <p class="hero-sub" style="margin-top:6px;">
              Modular desktop environment for local conversations, permission-scoped project workspaces, and independently configured AI agents.
            </p>
          </div>

          <div class="mode-choice-grid">
            <button type="button" class="mode-card" id="homeStartChatBtn">
              <div class="mode-card-icon">${DuckGPTUI.ICONS.chat}</div>
              <div>
                <h2 class="card-title">Chat Mode</h2>
                <p class="card-subtitle" style="margin-top:4px;">
                  Start a standard conversation with DuckGPT without requiring a project folder.
                </p>
              </div>
            </button>

            <button type="button" class="mode-card" id="homeStartWorkspaceBtn">
              <div class="mode-card-icon">${DuckGPTUI.ICONS.folder}</div>
              <div>
                <h2 class="card-title">Workspace Mode</h2>
                <p class="card-subtitle" style="margin-top:4px;">
                  Create or open a dedicated project workspace with local File Explorer and scoped agents.
                </p>
              </div>
            </button>
          </div>
        </section>

        <!-- Platform Metrics -->
        <section class="stats-grid">
          <div class="stat-card">
            <div class="stat-label">Available Local Models</div>
            <div class="stat-value">2 Models</div>
            <div class="form-hint">ModuleLocal 1.0 · AtomicLocal 1.0</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Workspaces</div>
            <div class="stat-value">${state.workspaces.length}</div>
            <div class="form-hint">Isolated project environments</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Configured Agents</div>
            <div class="stat-value">${state.agents.length}</div>
            <div class="form-hint">Independent thinking budgets</div>
          </div>
          <div class="stat-card">
            <div class="stat-label">Conversations</div>
            <div class="stat-value">${state.conversations.length}</div>
            <div class="form-hint">Local UI storage</div>
          </div>
        </section>

        <!-- Available Local Models -->
        <section class="card">
          <div class="card-header">
            <div>
              <h2 class="card-title">Local Series Models</h2>
              <p class="card-subtitle">Inference engines are scheduled for Phase 7 after UI approval.</p>
            </div>
            <span class="badge badge-warning">UI Prototype · Engines Not Loaded</span>
          </div>
          <div class="model-cards-grid">
            ${Object.values(MODELS)
              .map(
                (m) => `
              <div class="module-box">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <strong>${DuckGPTUI.escapeHTML(m.name)}</strong>
                  <span class="badge ${m.badgeClass}">${DuckGPTUI.escapeHTML(m.category)}</span>
                </div>
                <p class="form-hint" style="margin-top:4px;">${DuckGPTUI.escapeHTML(m.summary)}</p>
                <div class="form-hint" style="margin-top:4px;">Availability: ${DuckGPTUI.escapeHTML(m.availability)}</div>
              </div>
            `
              )
              .join('')}
          </div>
        </section>

        <!-- Recent Conversations & Recent Workspaces -->
        <section class="two-col-grid">
          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Recent Conversations</h2>
              <button type="button" class="btn btn-secondary btn-sm" data-route="conversations">View all</button>
            </div>
            ${
              recentChats.length === 0
                ? `<p class="form-hint">No conversations yet. Start a session in Chat Mode.</p>`
                : recentChats
                    .map(
                      (c) => `
                  <div class="list-row">
                    <div style="min-width:0;">
                      <div style="font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${DuckGPTUI.escapeHTML(c.title)}</div>
                      <div class="form-hint">${DuckGPTUI.escapeHTML(c.model)} · Thinking: ${DuckGPTUI.escapeHTML(c.thinkingLevel)}</div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" data-open-chat="${c.id}">Open</button>
                  </div>
                `
                    )
                    .join('')
            }
          </div>

          <div class="card">
            <div class="card-header">
              <h2 class="card-title">Recent Workspaces</h2>
              <button type="button" class="btn btn-secondary btn-sm" data-route="workspaces">Manage</button>
            </div>
            ${
              recentWorkspaces.length === 0
                ? `<p class="form-hint">No workspaces created yet. Create a workspace and select a local folder.</p>`
                : recentWorkspaces
                    .map(
                      (w) => `
                  <div class="list-row">
                    <div style="min-width:0;">
                      <div style="font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${DuckGPTUI.escapeHTML(w.name)}</div>
                      <div class="form-hint">Folder: ${DuckGPTUI.escapeHTML(w.folderName || 'Not bound')}</div>
                    </div>
                    <button type="button" class="btn btn-secondary btn-sm" data-open-ws="${w.id}">Open</button>
                  </div>
                `
                    )
                    .join('')
            }
          </div>
        </section>
      </div>
    `;

    document.getElementById('homeStartChatBtn').onclick = () => startNewChatSession();
    document.getElementById('homeStartWorkspaceBtn').onclick = () => openCreateWorkspaceModal();
  }

  /* ========================================================================
     6. NEW CONVERSATION SELECTION SCREEN
     ======================================================================== */

  function renderNewConversationPage(container) {
    container.innerHTML = `
      <div class="page-inner" style="max-width:860px;">
        <div>
          <h2 class="hero-heading" style="font-size:22px;">Choose Environment Mode</h2>
          <p class="card-subtitle" style="margin-top:4px;">
            Select whether you want a standard standalone conversation or a folder-backed project workspace.
          </p>
        </div>

        <div class="mode-choice-grid">
          <div class="card" style="display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div class="mode-card-icon">${DuckGPTUI.ICONS.chat}</div>
              <span class="badge">No Folder Required</span>
            </div>
            <div>
              <h3 class="card-title">CHAT MODE</h3>
              <p class="card-subtitle" style="margin-top:4px;">
                Normal conversation with DuckGPT. Includes model selector, independent thinking level selector, and local conversation history.
              </p>
            </div>
            <div style="margin-top:auto;">
              <button type="button" class="btn btn-primary" id="selectChatModeBtn" style="width:100%;">
                Start Chat Conversation
              </button>
            </div>
          </div>

          <div class="card" style="display:flex;flex-direction:column;gap:14px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div class="mode-card-icon">${DuckGPTUI.ICONS.folder}</div>
              <span class="badge badge-standard">Project Environment</span>
            </div>
            <div>
              <h3 class="card-title">WORKSPACE MODE</h3>
              <p class="card-subtitle" style="margin-top:4px;">
                Dedicated project environment with local folder access, tree File Explorer, scoped Workspace Chat, and isolated project agents.
              </p>
            </div>
            <div style="margin-top:auto;display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-primary" id="selectCreateWsBtn" style="flex:1;">
                Create Workspace
              </button>
              <button type="button" class="btn btn-secondary" id="selectExistingWsBtn" style="flex:1;">
                Open Existing (${state.workspaces.length})
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('selectChatModeBtn').onclick = () => startNewChatSession();
    document.getElementById('selectCreateWsBtn').onclick = () => openCreateWorkspaceModal();
    document.getElementById('selectExistingWsBtn').onclick = () => navigate('workspaces');
  }

  /* ========================================================================
     7. CHAT MODE & CONVERSATIONS LIST
     ======================================================================== */

  async function startNewChatSession() {
    const newChat = {
      id: generateId('chat'),
      title: `Conversation ${state.conversations.length + 1}`,
      model: state.settings.defaultModel,
      thinkingLevel: state.settings.defaultThinking,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: []
    };

    state.conversations.unshift(newChat);
    if (state.settings.persistConversations) {
      await DuckGPTDB.put('conversations', newChat);
    }
    navigate('chat', { chatId: newChat.id });
  }

  function renderConversationsPage(container) {
    const sorted = [...state.conversations].sort(
      (a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt)
    );

    container.innerHTML = `
      <div class="page-inner">
        <div class="card-header">
          <div>
            <h2 class="card-title">Conversation History</h2>
            <p class="card-subtitle">Local conversation storage UI. Storing conversations does not perform model training.</p>
          </div>
          <button type="button" class="btn btn-primary" id="convNewChatBtn">
            ${DuckGPTUI.ICONS.plus}
            <span>New Chat</span>
          </button>
        </div>

        <div class="card">
          ${
            sorted.length === 0
              ? `<p class="card-subtitle">No saved conversations yet. Click "New Chat" to create one.</p>`
              : sorted
                  .map(
                    (c) => `
                <div class="list-row">
                  <div style="min-width:0;flex:1;">
                    <div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${DuckGPTUI.escapeHTML(c.title)}</div>
                    <div class="form-hint">
                      Created ${DuckGPTUI.formatDate(c.createdAt)} · ${c.messages.length} messages · ${DuckGPTUI.escapeHTML(c.model)} (${DuckGPTUI.escapeHTML(c.thinkingLevel)})
                    </div>
                  </div>
                  <div style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button type="button" class="btn btn-secondary btn-sm" data-open-chat="${c.id}">Open</button>
                    <button type="button" class="btn btn-secondary btn-sm" data-rename-chat="${c.id}">Rename</button>
                    <button type="button" class="btn btn-danger btn-sm" data-delete-chat="${c.id}">Delete</button>
                  </div>
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    document.getElementById('convNewChatBtn').onclick = () => startNewChatSession();
  }

  function renderChatPage(container) {
    const chat = state.conversations.find((c) => c.id === state.activeChatId);
    if (!chat) {
      navigate('conversations');
      return;
    }

    container.innerHTML = `
      <div class="chat-shell">
        <div class="chat-config-bar">
          <div class="chat-config-controls">
            <label class="form-hint" for="chatModelSelect">Model:</label>
            <select id="chatModelSelect" class="select" style="width:auto;padding:5px 10px;font-size:13px;">
              ${Object.keys(MODELS)
                .map(
                  (mName) =>
                    `<option value="${DuckGPTUI.escapeHTML(mName)}" ${chat.model === mName ? 'selected' : ''}>${DuckGPTUI.escapeHTML(mName)}</option>`
                )
                .join('')}
            </select>

            <span class="form-hint" style="margin-left:6px;">Thinking:</span>
            <div style="width:240px;">
              ${DuckGPTUI.renderThinkingSelector(chat.thinkingLevel, 'data-chat-thinking')}
            </div>
          </div>

          <div style="display:flex;gap:6px;">
            <button type="button" class="btn btn-secondary btn-sm" id="chatRenameBtn">Rename</button>
            <button type="button" class="btn btn-danger btn-sm" id="chatDeleteBtn">Delete</button>
          </div>
        </div>

        <div id="chatThread" class="chat-thread">
          ${
            chat.messages.length === 0
              ? `
            <div class="chat-empty-state">
              <div class="brand-logo" style="width:44px;height:44px;">${DuckGPTUI.ICONS.chat}</div>
              <h3 class="card-title">${DuckGPTUI.escapeHTML(chat.title)}</h3>
              <p class="form-hint">
                Selected Model: <strong>${DuckGPTUI.escapeHTML(chat.model)}</strong> · Thinking Level: <strong>${DuckGPTUI.escapeHTML(chat.thinkingLevel)}</strong>
              </p>
              <p class="form-hint">
                UI Prototype Phase: Messages sent below are stored in your local conversation thread. No AI inference engine is active yet.
              </p>
            </div>
          `
              : chat.messages
                  .map(
                    (msg) => `
                <div class="msg-item ${msg.role === 'user' ? 'user' : 'system-notice'}">
                  <div class="msg-meta">
                    <span>${msg.role === 'user' ? 'Local Operator' : `System Notice · ${DuckGPTUI.escapeHTML(msg.model)} (${DuckGPTUI.escapeHTML(msg.thinkingLevel)})`}</span>
                    <span>${DuckGPTUI.formatDate(msg.timestamp)}</span>
                  </div>
                  <div class="msg-body">${DuckGPTUI.escapeHTML(msg.content)}</div>
                </div>
              `
                  )
                  .join('')
          }
        </div>

        <div class="chat-composer">
          <div class="composer-inner">
            <textarea id="chatPromptInput" class="composer-textarea" rows="1" placeholder="Enter message to test conversation UI..."></textarea>
            <button type="button" class="btn btn-primary" id="chatSendBtn">
              ${DuckGPTUI.ICONS.send}
              <span>Send</span>
            </button>
          </div>
        </div>
      </div>
    `;

    const modelSel = document.getElementById('chatModelSelect');
    modelSel.onchange = async () => {
      chat.model = modelSel.value;
      chat.updatedAt = Date.now();
      if (state.settings.persistConversations) await DuckGPTDB.put('conversations', chat);
      DuckGPTUI.showToast(`Conversation model set to ${chat.model}`);
    };

    container.querySelectorAll('[data-chat-thinking]').forEach((btn) => {
      btn.onclick = async () => {
        chat.thinkingLevel = btn.getAttribute('data-chat-thinking');
        chat.updatedAt = Date.now();
        if (state.settings.persistConversations) await DuckGPTDB.put('conversations', chat);
        renderChatPage(container);
      };
    });

    document.getElementById('chatRenameBtn').onclick = () => renameConversationFlow(chat.id);
    document.getElementById('chatDeleteBtn').onclick = () => deleteConversationFlow(chat.id);

    const inputEl = document.getElementById('chatPromptInput');
    const sendMessage = async () => {
      const text = inputEl.value.trim();
      if (!text) return;

      if (chat.messages.length === 0 && chat.title.startsWith('Conversation ')) {
        chat.title = text.length > 36 ? `${text.slice(0, 36)}...` : text;
        document.getElementById('topbarPageTitle').textContent = chat.title;
      }

      chat.messages.push({
        id: generateId('msg'),
        role: 'user',
        content: text,
        timestamp: Date.now()
      });

      // Honest UI prototype notice — no fake AI inference
      chat.messages.push({
        id: generateId('msg'),
        role: 'system',
        model: chat.model,
        thinkingLevel: chat.thinkingLevel,
        content: `Message recorded in local conversation storage.\nEngine (${chat.model}, Thinking: ${chat.thinkingLevel}) is not connected in this UI-first prototype phase.`,
        timestamp: Date.now()
      });

      chat.updatedAt = Date.now();
      if (state.settings.persistConversations) await DuckGPTDB.put('conversations', chat);
      renderChatPage(container);
    };

    document.getElementById('chatSendBtn').onclick = sendMessage;
    inputEl.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    };

    const thread = document.getElementById('chatThread');
    thread.scrollTop = thread.scrollHeight;
  }

  async function renameConversationFlow(chatId) {
    const chat = state.conversations.find((c) => c.id === chatId);
    if (!chat) return;
    const nextTitle = await DuckGPTUI.promptDialog({
      title: 'Rename Conversation',
      label: 'Conversation Title',
      defaultValue: chat.title,
      confirmLabel: 'Rename'
    });
    if (!nextTitle) return;
    chat.title = nextTitle;
    chat.updatedAt = Date.now();
    if (state.settings.persistConversations) await DuckGPTDB.put('conversations', chat);
    navigate(state.route, { chatId: chat.id });
  }

  async function deleteConversationFlow(chatId) {
    const ok = await DuckGPTUI.confirmDialog({
      title: 'Delete Conversation',
      message: 'Remove this conversation from local storage? This action cannot be undone.',
      confirmLabel: 'Delete'
    });
    if (!ok) return;
    state.conversations = state.conversations.filter((c) => c.id !== chatId);
    await DuckGPTDB.remove('conversations', chatId);
    if (state.activeChatId === chatId) state.activeChatId = null;
    DuckGPTUI.showToast('Conversation deleted');
    navigate('conversations');
  }

  /* ========================================================================
     8. WORKSPACE SYSTEM & FILE EXPLORER
     ======================================================================== */

  function renderWorkspacesPage(container) {
    container.innerHTML = `
      <div class="page-inner">
        <div class="card-header">
          <div>
            <h2 class="card-title">Project Workspaces</h2>
            <p class="card-subtitle">Each workspace isolates its local project folder, chat history, agents, and memory schema.</p>
          </div>
          <button type="button" class="btn btn-primary" id="wsCreateNewBtn">
            ${DuckGPTUI.ICONS.plus}
            <span>Create Workspace</span>
          </button>
        </div>

        ${
          !DuckGPTExplorer.isSupported()
            ? `
          <div class="card" style="border-color:var(--warning);background-color:var(--warning-soft);">
            <strong>Browser Notice:</strong> The File System Access API (<code>showDirectoryPicker</code>) is unavailable in this browser environment. You can still create workspace containers, though live local directory mounting requires a supported desktop or mobile Chromium browser.
          </div>
        `
            : ''
        }

        <div class="agents-grid">
          ${
            state.workspaces.length === 0
              ? `
            <div class="card" style="grid-column:1/-1;">
              <h3 class="card-title">No Workspaces Created Yet</h3>
              <p class="card-subtitle" style="margin-top:4px;">
                Create a workspace (e.g., Duck Engine Project, SEKONAMIA, Duck Animators, or Personal Projects) and explicitly assign a local folder.
              </p>
            </div>
          `
              : state.workspaces
                  .map((ws) => {
                    const scopedAgents = state.agents.filter((a) => a.workspaceId === ws.id);
                    return `
                  <div class="card" style="display:flex;flex-direction:column;gap:12px;">
                    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                      <div>
                        <h3 class="card-title">${DuckGPTUI.escapeHTML(ws.name)}</h3>
                        <div class="form-hint" style="margin-top:3px;">Folder: ${DuckGPTUI.escapeHTML(ws.folderName || 'No folder selected')}</div>
                      </div>
                      <span class="badge ${ws.accessMode === 'assisted' ? 'badge-warning' : 'badge-success'}">
                        ${ws.accessMode === 'assisted' ? 'Assisted' : 'Read Only'}
                      </span>
                    </div>

                    <div class="form-hint">
                      ${ws.messages ? ws.messages.length : 0} workspace messages · ${scopedAgents.length} assigned agents
                    </div>

                    <div style="margin-top:auto;display:flex;gap:8px;">
                      <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-open-ws="${ws.id}">Open Workspace</button>
                      <button type="button" class="btn btn-danger btn-sm" data-delete-ws="${ws.id}">Delete</button>
                    </div>
                  </div>
                `;
                  })
                  .join('')
          }
        </div>
      </div>
    `;

    document.getElementById('wsCreateNewBtn').onclick = () => openCreateWorkspaceModal();
  }

  function openCreateWorkspaceModal() {
    let pickedHandle = null;

    DuckGPTUI.openModal(`
      <div>
        <h3 class="card-title">Create New Workspace</h3>
        <p class="card-subtitle" style="margin-top:4px;">Assign a workspace name and explicitly select a local project folder.</p>
      </div>

      <div class="form-group">
        <label class="form-label" for="newWsNameInput">1. Workspace Name</label>
        <input id="newWsNameInput" class="input" type="text" placeholder="e.g., Duck Engine Project" />
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
          <button type="button" class="btn btn-secondary btn-sm" data-preset-ws="Duck Engine Project">Duck Engine Project</button>
          <button type="button" class="btn btn-secondary btn-sm" data-preset-ws="SEKONAMIA">SEKONAMIA</button>
          <button type="button" class="btn btn-secondary btn-sm" data-preset-ws="Duck Animators">Duck Animators</button>
          <button type="button" class="btn btn-secondary btn-sm" data-preset-ws="Personal Projects">Personal Projects</button>
        </div>
      </div>

      <div class="form-group">
        <label class="form-label">2. Project Folder (Explicit Permission)</label>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" id="pickWsFolderBtn">
            ${DuckGPTUI.ICONS.folder}
            <span>Select Local Folder</span>
          </button>
          <span id="pickedFolderLabel" class="form-hint">No folder selected</span>
        </div>
        <div id="pickedFolderError" class="form-hint" style="color:var(--danger);"></div>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" id="cancelCreateWsBtn">Cancel</button>
        <button type="button" class="btn btn-primary" id="confirmCreateWsBtn">Create Workspace</button>
      </div>
    `);

    const nameInput = document.getElementById('newWsNameInput');
    document.querySelectorAll('[data-preset-ws]').forEach((btn) => {
      btn.onclick = () => {
        nameInput.value = btn.getAttribute('data-preset-ws');
      };
    });

    document.getElementById('pickWsFolderBtn').onclick = async () => {
      const errEl = document.getElementById('pickedFolderError');
      const labelEl = document.getElementById('pickedFolderLabel');
      errEl.textContent = '';

      try {
        pickedHandle = await DuckGPTExplorer.pickWorkspaceDirectory();
        labelEl.textContent = `Selected: ${pickedHandle.name}`;
        if (!nameInput.value.trim()) {
          nameInput.value = pickedHandle.name;
        }
      } catch (err) {
        errEl.textContent = err.message;
      }
    };

    document.getElementById('cancelCreateWsBtn').onclick = () => DuckGPTUI.closeModal();

    document.getElementById('confirmCreateWsBtn').onclick = async () => {
      const wsName = nameInput.value.trim();
      if (!wsName) {
        document.getElementById('pickedFolderError').textContent = 'Please enter a workspace name.';
        return;
      }

      const ws = {
        id: generateId('ws'),
        name: wsName,
        folderName: pickedHandle ? pickedHandle.name : null,
        accessMode: 'readonly', // Default safety behavior: Read Only
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
        memorySchema: {
          projectContextNotes: [],
          indexedPathsCount: 0,
          status: 'UI Structure Prepared (Inactive)'
        }
      };

      state.workspaces.unshift(ws);
      await DuckGPTDB.put('workspaces', ws);

      if (pickedHandle) {
        await DuckGPTDB.saveDirectoryHandle(ws.id, pickedHandle);
      }

      DuckGPTUI.closeModal();
      renderSidebarShortcuts();
      openWorkspace(ws.id);
    };
  }

  async function openWorkspace(workspaceId) {
    const ws = state.workspaces.find((w) => w.id === workspaceId);
    if (!ws) return;

    state.activeWorkspaceId = workspaceId;
    state.activeWorkspaceTab = 'explorer';
    state.explorer = {
      handle: null,
      permissionGranted: false,
      error: '',
      tree: [],
      expandedPaths: new Set(),
      selectedFile: null,
      searchQuery: ''
    };

    try {
      const storedHandle = await DuckGPTDB.getDirectoryHandle(workspaceId);
      if (storedHandle) {
        state.explorer.handle = storedHandle;
        const hasRead = await DuckGPTExplorer.verifyPermission(storedHandle, false);
        state.explorer.permissionGranted = hasRead;
        if (hasRead) {
          state.explorer.tree = await DuckGPTExplorer.readDirectoryTree(
            storedHandle,
            state.explorer.expandedPaths
          );
        } else {
          state.explorer.error = 'Folder permission requires reauthorization. Click "Authorize Folder" below.';
        }
      } else {
        state.explorer.error = 'No local directory handle is bound to this workspace yet.';
      }
    } catch (err) {
      state.explorer.error = err.message;
    }

    navigate('workspace-view', { workspaceId });
  }

  async function deleteWorkspaceFlow(workspaceId) {
    const ws = state.workspaces.find((w) => w.id === workspaceId);
    if (!ws) return;

    const ok = await DuckGPTUI.confirmDialog({
      title: 'Delete Workspace',
      message: `Remove workspace "${ws.name}" and its isolated workspace chat from DuckGPT? (Your actual files on disk will NOT be deleted.)`,
      confirmLabel: 'Delete Workspace'
    });
    if (!ok) return;

    state.workspaces = state.workspaces.filter((w) => w.id !== workspaceId);
    await DuckGPTDB.remove('workspaces', workspaceId);
    await DuckGPTDB.deleteDirectoryHandle(workspaceId);

    if (state.activeWorkspaceId === workspaceId) state.activeWorkspaceId = null;
    renderSidebarShortcuts();
    DuckGPTUI.showToast('Workspace deleted');
    navigate('workspaces');
  }

  function renderWorkspaceView(container) {
    const ws = state.workspaces.find((w) => w.id === state.activeWorkspaceId);
    if (!ws) {
      navigate('workspaces');
      return;
    }

    const isAssisted = ws.accessMode === 'assisted';

    container.innerHTML = `
      <div class="workspace-layout">
        <!-- Workspace Header -->
        <div class="ws-header">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <strong>${DuckGPTUI.escapeHTML(ws.name)}</strong>
            <span class="badge">${DuckGPTUI.ICONS.folder} ${DuckGPTUI.escapeHTML(ws.folderName || 'No folder')}</span>
            <span class="badge ${state.explorer.permissionGranted ? 'badge-success' : 'badge-warning'}">
              ${state.explorer.permissionGranted ? 'Folder Authorized' : 'Permission Required'}
            </span>
          </div>

          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-secondary btn-sm" id="wsToggleAccessModeBtn" title="Switch between Read Only and Assisted file access">
              ${DuckGPTUI.ICONS.shield}
              <span>Access: ${isAssisted ? 'Assisted (Read/Write)' : 'Read Only'}</span>
            </button>
            <button type="button" class="btn btn-secondary btn-sm" id="wsRebindFolderBtn">
              ${state.explorer.handle && !state.explorer.permissionGranted ? 'Authorize Folder' : 'Bind Folder'}
            </button>
          </div>
        </div>

        <!-- Workspace Sub-Navigation Tabs -->
        <div class="ws-tabs" role="tablist">
          <button type="button" class="ws-tab-btn ${state.activeWorkspaceTab === 'explorer' ? 'active' : ''}" data-ws-subtab="explorer">File Explorer</button>
          <button type="button" class="ws-tab-btn ${state.activeWorkspaceTab === 'chat' ? 'active' : ''}" data-ws-subtab="chat">Workspace Chat</button>
          <button type="button" class="ws-tab-btn ${state.activeWorkspaceTab === 'agents' ? 'active' : ''}" data-ws-subtab="agents">Agents</button>
          <button type="button" class="ws-tab-btn ${state.activeWorkspaceTab === 'settings' ? 'active' : ''}" data-ws-subtab="settings">Workspace Settings</button>
        </div>

        <!-- Workspace Body -->
        <div id="wsBody" class="ws-body"></div>
      </div>
    `;

    document.getElementById('wsToggleAccessModeBtn').onclick = async () => {
      ws.accessMode = ws.accessMode === 'assisted' ? 'readonly' : 'assisted';
      ws.updatedAt = Date.now();
      await DuckGPTDB.put('workspaces', ws);
      DuckGPTUI.showToast(`Workspace access mode: ${ws.accessMode === 'assisted' ? 'Assisted' : 'Read Only'}`);
      renderWorkspaceView(container);
    };

    document.getElementById('wsRebindFolderBtn').onclick = async () => {
      try {
        if (state.explorer.handle && !state.explorer.permissionGranted) {
          const ok = await DuckGPTExplorer.verifyPermission(state.explorer.handle, false);
          if (ok) {
            state.explorer.permissionGranted = true;
            state.explorer.error = '';
            state.explorer.tree = await DuckGPTExplorer.readDirectoryTree(
              state.explorer.handle,
              state.explorer.expandedPaths
            );
            renderWorkspaceView(container);
            return;
          }
        }

        const dirHandle = await DuckGPTExplorer.pickWorkspaceDirectory();
        ws.folderName = dirHandle.name;
        ws.updatedAt = Date.now();
        await DuckGPTDB.put('workspaces', ws);
        await DuckGPTDB.saveDirectoryHandle(ws.id, dirHandle);

        state.explorer.handle = dirHandle;
        state.explorer.permissionGranted = true;
        state.explorer.error = '';
        state.explorer.selectedFile = null;
        state.explorer.tree = await DuckGPTExplorer.readDirectoryTree(dirHandle, state.explorer.expandedPaths);
        renderWorkspaceView(container);
      } catch (err) {
        DuckGPTUI.showToast(err.message);
      }
    };

    container.querySelectorAll('[data-ws-subtab]').forEach((btn) => {
      btn.onclick = () => {
        state.activeWorkspaceTab = btn.getAttribute('data-ws-subtab');
        renderWorkspaceView(container);
      };
    });

    const wsBody = document.getElementById('wsBody');
    if (state.activeWorkspaceTab === 'explorer') renderWorkspaceExplorerTab(wsBody, ws);
    else if (state.activeWorkspaceTab === 'chat') renderWorkspaceChatTab(wsBody, ws);
    else if (state.activeWorkspaceTab === 'agents') renderWorkspaceAgentsTab(wsBody, ws);
    else if (state.activeWorkspaceTab === 'settings') renderWorkspaceSettingsTab(wsBody, ws);
  }

  function renderWorkspaceExplorerTab(wsBody, ws) {
    const isAssisted = ws.accessMode === 'assisted';
    const selFile = state.explorer.selectedFile;

    wsBody.innerHTML = `
      <div class="explorer-split">
        <!-- Left Tree Navigation -->
        <div class="explorer-sidebar">
          <div class="explorer-toolbar">
            <div class="explorer-actions-row">
              <button type="button" class="btn btn-secondary btn-sm" id="expNewFileBtn" ${!state.explorer.permissionGranted || !isAssisted ? 'disabled' : ''} title="Create file (requires Assisted mode)">
                ${DuckGPTUI.ICONS.plus}
                <span>File</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" id="expNewFolderBtn" ${!state.explorer.permissionGranted || !isAssisted ? 'disabled' : ''} title="Create folder (requires Assisted mode)">
                ${DuckGPTUI.ICONS.plus}
                <span>Folder</span>
              </button>
              <button type="button" class="btn btn-secondary btn-sm" id="expRefreshBtn" ${!state.explorer.permissionGranted ? 'disabled' : ''} title="Refresh directory">
                ${DuckGPTUI.ICONS.refresh}
              </button>
            </div>
            <input id="expSearchInput" class="input" type="search" placeholder="Search files..." value="${DuckGPTUI.escapeHTML(state.explorer.searchQuery)}" style="padding:6px 10px;font-size:13px;" />
          </div>

          <div id="expTreeContainer" class="explorer-tree"></div>
        </div>

        <!-- Right File Viewer / Editor -->
        <div class="explorer-editor-pane">
          ${
            !state.explorer.permissionGranted
              ? `
            <div style="margin:auto;max-width:440px;padding:24px;text-align:center;">
              <h3 class="card-title">Folder Access Required</h3>
              <p class="card-subtitle" style="margin-top:6px;">
                ${DuckGPTUI.escapeHTML(state.explorer.error || 'Select or authorize a local folder to browse files.')}
              </p>
            </div>
          `
              : !selFile
              ? `
            <div style="margin:auto;max-width:420px;padding:24px;text-align:center;">
              <h3 class="card-title">Select a File</h3>
              <p class="card-subtitle" style="margin-top:6px;">
                Browse the workspace directory tree on the left to inspect or edit files. Current safety mode: <strong>${isAssisted ? 'Assisted' : 'Read Only'}</strong>.
              </p>
            </div>
          `
              : `
            <div class="editor-header">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                ${DuckGPTUI.ICONS.file}
                <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${DuckGPTUI.escapeHTML(selFile.path)}</strong>
                ${selFile.dirty ? `<span class="badge badge-warning">Unsaved</span>` : ''}
              </div>
              <div style="display:flex;gap:6px;">
                <button type="button" class="btn btn-primary btn-sm" id="expSaveFileBtn" ${!isAssisted ? 'disabled' : ''}>
                  Save Changes
                </button>
              </div>
            </div>
            <textarea id="expEditorTextarea" class="editor-textarea" ${!isAssisted ? 'readonly' : ''}>${DuckGPTUI.escapeHTML(selFile.content)}</textarea>
          `
          }
        </div>
      </div>
    `;

    renderExplorerTreeNodes(ws);

    const searchInput = document.getElementById('expSearchInput');
    searchInput.oninput = () => {
      state.explorer.searchQuery = searchInput.value;
      renderExplorerTreeNodes(ws);
    };

    document.getElementById('expRefreshBtn').onclick = async () => {
      if (!state.explorer.handle) return;
      state.explorer.tree = await DuckGPTExplorer.readDirectoryTree(
        state.explorer.handle,
        state.explorer.expandedPaths
      );
      renderExplorerTreeNodes(ws);
      DuckGPTUI.showToast('Directory refreshed');
    };

    document.getElementById('expNewFileBtn').onclick = async () => {
      if (!(await ensureAssistedWrite(ws))) return;
      const name = await DuckGPTUI.promptDialog({
        title: 'Create New File',
        label: 'File Name (inside workspace root)',
        placeholder: 'e.g., notes.md',
        confirmLabel: 'Create File'
      });
      if (!name) return;
      try {
        await DuckGPTExplorer.createFile(state.explorer.handle, name);
        state.explorer.tree = await DuckGPTExplorer.readDirectoryTree(
          state.explorer.handle,
          state.explorer.expandedPaths
        );
        renderExplorerTreeNodes(ws);
        DuckGPTUI.showToast(`Created ${name}`);
      } catch (err) {
        DuckGPTUI.showToast(err.message);
      }
    };

    document.getElementById('expNewFolderBtn').onclick = async () => {
      if (!(await ensureAssistedWrite(ws))) return;
      const name = await DuckGPTUI.promptDialog({
        title: 'Create New Folder',
        label: 'Folder Name (inside workspace root)',
        placeholder: 'e.g., scripts',
        confirmLabel: 'Create Folder'
      });
      if (!name) return;
      try {
        await DuckGPTExplorer.createFolder(state.explorer.handle, name);
        state.explorer.tree = await DuckGPTExplorer.readDirectoryTree(
          state.explorer.handle,
          state.explorer.expandedPaths
        );
        renderExplorerTreeNodes(ws);
        DuckGPTUI.showToast(`Created folder ${name}`);
      } catch (err) {
        DuckGPTUI.showToast(err.message);
      }
    };

    const editorArea = document.getElementById('expEditorTextarea');
    if (editorArea && selFile) {
      editorArea.oninput = () => {
        selFile.content = editorArea.value;
        selFile.dirty = true;
      };

      document.getElementById('expSaveFileBtn').onclick = async () => {
        if (!(await ensureAssistedWrite(ws))) return;
        const ok = await DuckGPTUI.confirmDialog({
          title: 'Save File Changes',
          message: `Write updated contents to "${selFile.name}" on your local disk?`,
          confirmLabel: 'Save File',
          danger: false
        });
        if (!ok) return;

        try {
          await DuckGPTExplorer.writeFileContent(selFile.handle, selFile.content);
          selFile.dirty = false;
          DuckGPTUI.showToast(`Saved ${selFile.name}`);
          renderWorkspaceExplorerTab(wsBody, ws);
        } catch (err) {
          DuckGPTUI.showToast(err.message);
        }
      };
    }
  }

  async function ensureAssistedWrite(ws) {
    if (ws.accessMode !== 'assisted') {
      DuckGPTUI.showToast('Switch workspace access from Read Only to Assisted first.');
      return false;
    }
    const granted = await DuckGPTExplorer.verifyPermission(state.explorer.handle, true);
    if (!granted) {
      DuckGPTUI.showToast('Write permission was not granted by the browser.');
      return false;
    }
    return true;
  }

  function renderExplorerTreeNodes(ws) {
    const treeEl = document.getElementById('expTreeContainer');
    if (!treeEl) return;

    if (!state.explorer.permissionGranted) {
      treeEl.innerHTML = `<div class="form-hint" style="padding:8px;">Directory not authorized.</div>`;
      return;
    }

    const q = state.explorer.searchQuery.trim().toLowerCase();
    const isAssisted = ws.accessMode === 'assisted';
    const nodeRegistry = new Map();

    function buildRows(nodes, depth) {
      return nodes
        .map((node) => {
          nodeRegistry.set(node.path, node);
          const isDir = node.kind === 'directory';
          const isExpanded = state.explorer.expandedPaths.has(node.path);
          const isSelected = state.explorer.selectedFile && state.explorer.selectedFile.path === node.path;

          const childHTML = isDir && isExpanded ? buildRows(node.children, depth + 1) : '';
          const matchesSelf = !q || node.name.toLowerCase().includes(q);
          if (!matchesSelf && !childHTML) return '';

          const padLeft = 8 + depth * 14;
          return `
            <div>
              <div class="tree-node-row ${isSelected ? 'active' : ''}" style="padding-left:${padLeft}px;" data-node-path="${DuckGPTUI.escapeHTML(node.path)}">
                <div class="tree-node-left">
                  ${isDir ? (isExpanded ? DuckGPTUI.ICONS.chevronDown : DuckGPTUI.ICONS.chevronRight) : '<span style="width:13px;display:inline-block;"></span>'}
                  ${isDir ? DuckGPTUI.ICONS.folder : DuckGPTUI.ICONS.file}
                  <span class="tree-node-name">${DuckGPTUI.escapeHTML(node.name)}</span>
                </div>
                ${
                  isAssisted
                    ? `
                  <div class="tree-node-actions">
                    <button type="button" class="icon-btn icon-btn-xs" data-rename-node="${DuckGPTUI.escapeHTML(node.path)}" title="Rename">${DuckGPTUI.ICONS.edit}</button>
                    <button type="button" class="icon-btn icon-btn-xs" data-delete-node="${DuckGPTUI.escapeHTML(node.path)}" title="Delete">${DuckGPTUI.ICONS.trash}</button>
                  </div>
                `
                    : ''
                }
              </div>
              ${childHTML}
            </div>
          `;
        })
        .join('');
    }

    const html = buildRows(state.explorer.tree, 0);
    treeEl.innerHTML = html || `<div class="form-hint" style="padding:8px;">No matching files in loaded directory.</div>`;

    treeEl.onclick = async (e) => {
      const renameBtn = e.target.closest('[data-rename-node]');
      if (renameBtn) {
        e.stopPropagation();
        const node = nodeRegistry.get(renameBtn.getAttribute('data-rename-node'));
        if (!node || !(await ensureAssistedWrite(ws))) return;
        const newName = await DuckGPTUI.promptDialog({
          title: 'Rename Entry',
          label: 'New Name',
          defaultValue: node.name,
          confirmLabel: 'Rename'
        });
        if (!newName) return;
        try {
          await DuckGPTExplorer.renameEntry(node.parentHandle, node.handle, node.name, newName);
          state.explorer.tree = await DuckGPTExplorer.readDirectoryTree(
            state.explorer.handle,
            state.explorer.expandedPaths
          );
          renderExplorerTreeNodes(ws);
          DuckGPTUI.showToast(`Renamed to ${newName}`);
        } catch (err) {
          DuckGPTUI.showToast(err.message);
        }
        return;
      }

      const deleteBtn = e.target.closest('[data-delete-node]');
      if (deleteBtn) {
        e.stopPropagation();
        const node = nodeRegistry.get(deleteBtn.getAttribute('data-delete-node'));
        if (!node || !(await ensureAssistedWrite(ws))) return;
        const ok = await DuckGPTUI.confirmDialog({
          title: `Delete ${node.kind === 'directory' ? 'Folder' : 'File'}`,
          message: `Permanently delete "${node.name}" from your local disk? This destructive action cannot be undone.`,
          confirmLabel: 'Delete Permanently'
        });
        if (!ok) return;
        try {
          await DuckGPTExplorer.deleteEntry(node.parentHandle, node.name, node.kind === 'directory');
          if (state.explorer.selectedFile && state.explorer.selectedFile.path === node.path) {
            state.explorer.selectedFile = null;
          }
          state.explorer.tree = await DuckGPTExplorer.readDirectoryTree(
            state.explorer.handle,
            state.explorer.expandedPaths
          );
          renderWorkspaceExplorerTab(document.getElementById('wsBody'), ws);
          DuckGPTUI.showToast(`Deleted ${node.name}`);
        } catch (err) {
          DuckGPTUI.showToast(err.message);
        }
        return;
      }

      const row = e.target.closest('[data-node-path]');
      if (!row) return;
      const node = nodeRegistry.get(row.getAttribute('data-node-path'));
      if (!node) return;

      if (node.kind === 'directory') {
        if (state.explorer.expandedPaths.has(node.path)) {
          state.explorer.expandedPaths.delete(node.path);
        } else {
          state.explorer.expandedPaths.add(node.path);
        }
        state.explorer.tree = await DuckGPTExplorer.readDirectoryTree(
          state.explorer.handle,
          state.explorer.expandedPaths
        );
        renderExplorerTreeNodes(ws);
      } else {
        try {
          const data = await DuckGPTExplorer.readFileContent(node.handle);
          state.explorer.selectedFile = {
            name: node.name,
            path: node.path,
            handle: node.handle,
            parentHandle: node.parentHandle,
            content: data.text,
            dirty: false
          };
          renderWorkspaceExplorerTab(document.getElementById('wsBody'), ws);
        } catch (err) {
          DuckGPTUI.showToast(err.message);
        }
      }
    };
  }

  function renderWorkspaceChatTab(wsBody, ws) {
    const messages = ws.messages || [];

    wsBody.innerHTML = `
      <div class="chat-shell" style="width:100%;">
        <div class="chat-config-bar">
          <div class="form-hint">
            Workspace-scoped conversation · Logically separated from other workspaces and global chats.
          </div>
          <span class="badge badge-standard">${DuckGPTUI.escapeHTML(ws.name)}</span>
        </div>

        <div id="wsChatThread" class="chat-thread">
          ${
            messages.length === 0
              ? `
            <div class="chat-empty-state">
              <div class="brand-logo" style="width:42px;height:42px;">${DuckGPTUI.ICONS.chat}</div>
              <h3 class="card-title">${DuckGPTUI.escapeHTML(ws.name)} — Workspace Chat</h3>
              <p class="form-hint">Messages sent here belong exclusively to this workspace.</p>
            </div>
          `
              : messages
                  .map(
                    (m) => `
                <div class="msg-item ${m.role === 'user' ? 'user' : 'system-notice'}">
                  <div class="msg-meta">
                    <span>${m.role === 'user' ? 'Local Operator' : 'Workspace Prototype Notice'}</span>
                    <span>${DuckGPTUI.formatDate(m.timestamp)}</span>
                  </div>
                  <div class="msg-body">${DuckGPTUI.escapeHTML(m.content)}</div>
                </div>
              `
                  )
                  .join('')
          }
        </div>

        <div class="chat-composer">
          <div class="composer-inner">
            <textarea id="wsChatInput" class="composer-textarea" rows="1" placeholder="Send message in ${DuckGPTUI.escapeHTML(ws.name)}..."></textarea>
            <button type="button" class="btn btn-primary" id="wsChatSendBtn">
              ${DuckGPTUI.ICONS.send}
              <span>Send</span>
            </button>
          </div>
        </div>
      </div>
    `;

    const inputEl = document.getElementById('wsChatInput');
    const sendWsMsg = async () => {
      const text = inputEl.value.trim();
      if (!text) return;
      if (!ws.messages) ws.messages = [];

      ws.messages.push({
        id: generateId('wmsg'),
        role: 'user',
        content: text,
        timestamp: Date.now()
      });
      ws.messages.push({
        id: generateId('wmsg'),
        role: 'system',
        content: `Stored in "${ws.name}" workspace log. Local inference engine is not active in the UI-first phase.`,
        timestamp: Date.now()
      });

      ws.updatedAt = Date.now();
      await DuckGPTDB.put('workspaces', ws);
      renderWorkspaceChatTab(wsBody, ws);
    };

    document.getElementById('wsChatSendBtn').onclick = sendWsMsg;
    inputEl.onkeydown = (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendWsMsg();
      }
    };
  }

  function renderWorkspaceAgentsTab(wsBody, ws) {
    const wsAgents = state.agents.filter((a) => a.workspaceId === ws.id);

    wsBody.innerHTML = `
      <div style="flex:1;overflow-y:auto;padding:24px;">
        <div class="page-inner">
          <div class="card-header">
            <div>
              <h2 class="card-title">Agents in ${DuckGPTUI.escapeHTML(ws.name)}</h2>
              <p class="card-subtitle">Managed independently from agents in other workspaces. Each agent maintains its own Thinking Level.</p>
            </div>
            <button type="button" class="btn btn-primary" id="wsAddAgentBtn">
              ${DuckGPTUI.ICONS.plus}
              <span>Add Workspace Agent</span>
            </button>
          </div>

          <div class="agents-grid">
            ${
              wsAgents.length === 0
                ? `<div class="card" style="grid-column:1/-1;"><p class="card-subtitle">No agents assigned to this workspace yet.</p></div>`
                : wsAgents.map((ag) => renderAgentCardHTML(ag)).join('')
            }
          </div>
        </div>
      </div>
    `;

    document.getElementById('wsAddAgentBtn').onclick = () => {
      navigate('create-agent', { workspaceId: ws.id });
    };
  }

  function renderWorkspaceSettingsTab(wsBody, ws) {
    wsBody.innerHTML = `
      <div style="flex:1;overflow-y:auto;padding:24px;">
        <div class="page-inner" style="max-width:760px;">
          <div class="card" style="display:flex;flex-direction:column;gap:14px;">
            <h3 class="card-title">Project Identity & Access</h3>
            <div class="form-group">
              <label class="form-label" for="wsSettingsNameInput">Workspace Name</label>
              <div style="display:flex;gap:8px;">
                <input id="wsSettingsNameInput" class="input" type="text" value="${DuckGPTUI.escapeHTML(ws.name)}" />
                <button type="button" class="btn btn-primary" id="wsSaveNameBtn">Save</button>
              </div>
            </div>

            <div class="form-group">
              <span class="form-label">Bound Project Folder</span>
              <div class="form-hint">${DuckGPTUI.escapeHTML(ws.folderName || 'None')}</div>
            </div>
          </div>

          <div class="card" style="display:flex;flex-direction:column;gap:10px;">
            <div class="card-header" style="margin-bottom:0;">
              <h3 class="card-title">Project-Specific Memory Structure</h3>
              <span class="badge">UI Schema Only</span>
            </div>
            <p class="card-subtitle">
              Isolated memory namespace reserved for "${DuckGPTUI.escapeHTML(ws.name)}". No automatic background learning is active in v1.0.
            </p>
            <div class="module-box">
              <div class="form-hint">Namespace ID: <code>mem_${DuckGPTUI.escapeHTML(ws.id)}</code></div>
              <div class="form-hint">Isolation Scope: Strict per-workspace partition</div>
            </div>
          </div>

          <div class="card" style="border-color:rgba(239,68,68,0.35);">
            <div class="card-header" style="margin-bottom:0;">
              <div>
                <h3 class="card-title">Remove Workspace</h3>
                <p class="card-subtitle">Deletes workspace metadata from DuckGPT without touching local files on disk.</p>
              </div>
              <button type="button" class="btn btn-danger" id="wsSettingsDeleteBtn">Delete Workspace</button>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('wsSaveNameBtn').onclick = async () => {
      const nextName = document.getElementById('wsSettingsNameInput').value.trim();
      if (!nextName) return;
      ws.name = nextName;
      ws.updatedAt = Date.now();
      await DuckGPTDB.put('workspaces', ws);
      renderSidebarShortcuts();
      DuckGPTUI.showToast('Workspace updated');
      renderWorkspaceView(document.getElementById('pageContainer'));
    };

    document.getElementById('wsSettingsDeleteBtn').onclick = () => deleteWorkspaceFlow(ws.id);
  }

  /* ========================================================================
     9. AGENT MANAGER, CREATE NEW AGENT & AGENT DETAILS
     ======================================================================== */

  function renderAgentCardHTML(ag) {
    const modelMeta = MODELS[ag.model] || MODELS['ModuleLocal 1.0'];
    const ws = state.workspaces.find((w) => w.id === ag.workspaceId);

    return `
      <div class="card" style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
          <div style="display:flex;align-items:center;gap:10px;">
            <div class="mode-card-icon">${DuckGPTUI.ICONS.agent}</div>
            <div>
              <h3 class="card-title">${DuckGPTUI.escapeHTML(ag.name)}</h3>
              <div class="form-hint">${DuckGPTUI.escapeHTML(ag.role)}</div>
            </div>
          </div>
          <span class="badge badge-success">Configured</span>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="badge ${modelMeta.badgeClass}">${DuckGPTUI.escapeHTML(ag.model)}</span>
          <span class="badge">Thinking: ${DuckGPTUI.escapeHTML(ag.thinkingLevel)}</span>
          <span class="badge">${ws ? `WS: ${DuckGPTUI.escapeHTML(ws.name)}` : 'Global Agent'}</span>
        </div>

        <p class="card-subtitle" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">
          ${DuckGPTUI.escapeHTML(ag.instructions || 'No custom instructions provided.')}
        </p>

        <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;padding-top:4px;">
          <span class="form-hint">ID: ${DuckGPTUI.escapeHTML(ag.id.slice(0, 12))}</span>
          <button type="button" class="btn btn-secondary btn-sm" data-open-agent="${ag.id}">Configure Agent</button>
        </div>
      </div>
    `;
  }

  function renderAgentsPage(container) {
    const filtered = state.agents.filter((ag) => {
      if (state.agentFilterWorkspaceId === 'all') return true;
      if (state.agentFilterWorkspaceId === 'global') return !ag.workspaceId;
      return ag.workspaceId === state.agentFilterWorkspaceId;
    });

    container.innerHTML = `
      <div class="page-inner">
        <div class="card-header">
          <div>
            <h2 class="card-title">AI Agent Manager</h2>
            <p class="card-subtitle">Each agent stores its own independent Model and Thinking Level configuration.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <select id="agentWorkspaceFilter" class="select" style="width:auto;">
              <option value="all" ${state.agentFilterWorkspaceId === 'all' ? 'selected' : ''}>All Agents (${state.agents.length})</option>
              <option value="global" ${state.agentFilterWorkspaceId === 'global' ? 'selected' : ''}>Global / Unassigned</option>
              ${state.workspaces
                .map(
                  (w) =>
                    `<option value="${w.id}" ${state.agentFilterWorkspaceId === w.id ? 'selected' : ''}>Workspace: ${DuckGPTUI.escapeHTML(w.name)}</option>`
                )
                .join('')}
            </select>

            <button type="button" class="btn btn-primary" id="addNewAgentBtn">
              ${DuckGPTUI.ICONS.plus}
              <span>Add New Agent</span>
            </button>
          </div>
        </div>

        <div class="agents-grid">
          ${
            filtered.length === 0
              ? `<div class="card" style="grid-column:1/-1;"><p class="card-subtitle">No agents match the selected filter.</p></div>`
              : filtered.map((ag) => renderAgentCardHTML(ag)).join('')
          }
        </div>
      </div>
    `;

    document.getElementById('agentWorkspaceFilter').onchange = (e) => {
      state.agentFilterWorkspaceId = e.target.value;
      renderAgentsPage(container);
    };

    document.getElementById('addNewAgentBtn').onclick = () => {
      navigate('create-agent', { workspaceId: null });
    };
  }

  function renderCreateAgentPage(container) {
    let selectedModel = 'ModuleLocal 1.0';
    let selectedThinking = 'Medium';
    const preselectedWsId = state.activeWorkspaceId || '';

    container.innerHTML = `
      <div class="page-inner" style="max-width:780px;">
        <div class="card" style="display:flex;flex-direction:column;gap:18px;">
          <div class="card-header" style="margin-bottom:0;">
            <div>
              <h2 class="card-title">Create New Agent</h2>
              <p class="card-subtitle">Configure an independent local agent profile.</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-route="agents">Cancel</button>
          </div>

          <!-- Agent Name -->
          <div class="form-group">
            <label class="form-label" for="createAgentNameInput">Agent Name</label>
            <input id="createAgentNameInput" class="input" type="text" placeholder="e.g., Coding Agent" />
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
              <button type="button" class="btn btn-secondary btn-sm" data-agent-preset="Coding Agent">Coding Agent</button>
              <button type="button" class="btn btn-secondary btn-sm" data-agent-preset="Research Agent">Research Agent</button>
              <button type="button" class="btn btn-secondary btn-sm" data-agent-preset="File Manager">File Manager</button>
              <button type="button" class="btn btn-secondary btn-sm" data-agent-preset="Creative Agent">Creative Agent</button>
            </div>
          </div>

          <!-- Workspace Association -->
          <div class="form-group">
            <label class="form-label" for="createAgentWsSelect">Workspace Association</label>
            <select id="createAgentWsSelect" class="select">
              <option value="">Global (Not tied to a specific workspace)</option>
              ${state.workspaces
                .map(
                  (w) =>
                    `<option value="${w.id}" ${preselectedWsId === w.id ? 'selected' : ''}>${DuckGPTUI.escapeHTML(w.name)}</option>`
                )
                .join('')}
            </select>
          </div>

          <!-- Model Selection Cards -->
          <div class="form-group">
            <span class="form-label">Model Selection</span>
            <div class="model-cards-grid">
              ${Object.values(MODELS)
                .map(
                  (m) => `
                <button type="button" class="model-select-card ${selectedModel === m.name ? 'selected' : ''}" data-model-choice="${DuckGPTUI.escapeHTML(m.name)}">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <strong>${DuckGPTUI.escapeHTML(m.name)}</strong>
                    <span class="badge ${m.badgeClass}">${DuckGPTUI.escapeHTML(m.category)}</span>
                  </div>
                  <span class="form-hint">${DuckGPTUI.escapeHTML(m.summary)}</span>
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <!-- Agent Role -->
          <div class="form-group">
            <label class="form-label" for="createAgentRoleSelect">Agent Role</label>
            <select id="createAgentRoleSelect" class="select">
              ${AGENT_ROLES.map((r) => `<option value="${DuckGPTUI.escapeHTML(r)}">${DuckGPTUI.escapeHTML(r)}</option>`).join('')}
            </select>
            <input id="createAgentCustomRoleInput" class="input hidden" type="text" placeholder="Enter custom role title..." style="margin-top:6px;" />
          </div>

          <!-- Independent Thinking Level -->
          <div class="form-group">
            <span class="form-label">Thinking Level (Independent for this agent)</span>
            <div id="createAgentThinkingWrap">
              ${DuckGPTUI.renderThinkingSelector(selectedThinking, 'data-create-thinking')}
            </div>
            <div id="createAgentThinkingDesc" class="form-hint">${THINKING_DESCRIPTIONS[selectedThinking]}</div>
          </div>

          <!-- Agent Instructions -->
          <div class="form-group">
            <label class="form-label" for="createAgentInstructions">Agent Instructions</label>
            <textarea id="createAgentInstructions" class="textarea" placeholder="Enter role instructions, constraints, and preferred output structure..."></textarea>
          </div>

          <div style="display:flex;justify-content:flex-end;gap:8px;">
            <button type="button" class="btn btn-secondary" data-route="agents">Cancel</button>
            <button type="button" class="btn btn-primary" id="submitCreateAgentBtn">Create Agent</button>
          </div>
        </div>
      </div>
    `;

    const nameInput = document.getElementById('createAgentNameInput');
    document.querySelectorAll('[data-agent-preset]').forEach((btn) => {
      btn.onclick = () => {
        nameInput.value = btn.getAttribute('data-agent-preset');
      };
    });

    container.querySelectorAll('[data-model-choice]').forEach((card) => {
      card.onclick = () => {
        selectedModel = card.getAttribute('data-model-choice');
        container.querySelectorAll('[data-model-choice]').forEach((c) => {
          c.classList.toggle('selected', c.getAttribute('data-model-choice') === selectedModel);
        });
      };
    });

    const roleSelect = document.getElementById('createAgentRoleSelect');
    const customRoleInput = document.getElementById('createAgentCustomRoleInput');
    roleSelect.onchange = () => {
      customRoleInput.classList.toggle('hidden', roleSelect.value !== 'Custom Role');
    };

    const bindThinkingButtons = () => {
      container.querySelectorAll('[data-create-thinking]').forEach((btn) => {
        btn.onclick = () => {
          selectedThinking = btn.getAttribute('data-create-thinking');
          document.getElementById('createAgentThinkingWrap').innerHTML = DuckGPTUI.renderThinkingSelector(
            selectedThinking,
            'data-create-thinking'
          );
          document.getElementById('createAgentThinkingDesc').textContent =
            THINKING_DESCRIPTIONS[selectedThinking];
          bindThinkingButtons();
        };
      });
    };
    bindThinkingButtons();

    document.getElementById('submitCreateAgentBtn').onclick = async () => {
      const name = nameInput.value.trim();
      if (!name) {
        DuckGPTUI.showToast('Please enter an Agent Name.');
        return;
      }

      const role =
        roleSelect.value === 'Custom Role'
          ? customRoleInput.value.trim() || 'Custom Role'
          : roleSelect.value;

      const wsId = document.getElementById('createAgentWsSelect').value || null;

      const newAgent = {
        id: generateId('agent'),
        name,
        model: selectedModel,
        thinkingLevel: selectedThinking,
        role,
        instructions: document.getElementById('createAgentInstructions').value.trim(),
        workspaceId: wsId,
        activity: [
          {
            text: `Agent created with ${selectedModel} and Thinking Level: ${selectedThinking}`,
            timestamp: Date.now()
          }
        ]
      };

      state.agents.unshift(newAgent);
      await DuckGPTDB.put('agents', newAgent);
      DuckGPTUI.showToast(`Created agent "${newAgent.name}"`);
      navigate('agents');
    };
  }

  function renderAgentDetailsPage(container) {
    const agent = state.agents.find((a) => a.id === state.selectedAgentId);
    if (!agent) {
      navigate('agents');
      return;
    }

    // Local draft variables so edits are isolated to this agent
    let draftModel = agent.model;
    let draftThinking = agent.thinkingLevel;

    const isPresetRole = AGENT_ROLES.includes(agent.role) && agent.role !== 'Custom Role';

    container.innerHTML = `
      <div class="page-inner" style="max-width:820px;">
        <div class="card" style="display:flex;flex-direction:column;gap:18px;">
          <div class="card-header" style="margin-bottom:0;">
            <div>
              <span class="badge" style="margin-bottom:6px;">Agent ID: ${DuckGPTUI.escapeHTML(agent.id)}</span>
              <h2 class="card-title">${DuckGPTUI.escapeHTML(agent.name)}</h2>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-route="agents">Back to Agents</button>
          </div>

          <div class="form-group">
            <label class="form-label" for="editAgentNameInput">Agent Name</label>
            <input id="editAgentNameInput" class="input" type="text" value="${DuckGPTUI.escapeHTML(agent.name)}" />
          </div>

          <div class="form-group">
            <label class="form-label" for="editAgentWsSelect">Workspace Association</label>
            <select id="editAgentWsSelect" class="select">
              <option value="">Global (Independent of any workspace)</option>
              ${state.workspaces
                .map(
                  (w) =>
                    `<option value="${w.id}" ${agent.workspaceId === w.id ? 'selected' : ''}>${DuckGPTUI.escapeHTML(w.name)}</option>`
                )
                .join('')}
            </select>
          </div>

          <div class="form-group">
            <span class="form-label">Selected Model</span>
            <div class="model-cards-grid">
              ${Object.values(MODELS)
                .map(
                  (m) => `
                <button type="button" class="model-select-card ${draftModel === m.name ? 'selected' : ''}" data-model-choice="${DuckGPTUI.escapeHTML(m.name)}">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <strong>${DuckGPTUI.escapeHTML(m.name)}</strong>
                    <span class="badge ${m.badgeClass}">${DuckGPTUI.escapeHTML(m.category)}</span>
                  </div>
                  <span class="form-hint">${DuckGPTUI.escapeHTML(m.summary)}</span>
                </button>
              `
                )
                .join('')}
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="editAgentRoleSelect">Agent Role</label>
            <select id="editAgentRoleSelect" class="select">
              ${AGENT_ROLES.map(
                (r) =>
                  `<option value="${DuckGPTUI.escapeHTML(r)}" ${(isPresetRole && agent.role === r) || (!isPresetRole && r === 'Custom Role') ? 'selected' : ''}>${DuckGPTUI.escapeHTML(r)}</option>`
              ).join('')}
            </select>
            <input id="editAgentCustomRoleInput" class="input ${isPresetRole ? 'hidden' : ''}" type="text" value="${!isPresetRole ? DuckGPTUI.escapeHTML(agent.role) : ''}" placeholder="Custom role title..." style="margin-top:6px;" />
          </div>

          <div class="form-group">
            <span class="form-label">Thinking Level (Applies ONLY to ${DuckGPTUI.escapeHTML(agent.name)})</span>
            <div id="editAgentThinkingWrap">
              ${DuckGPTUI.renderThinkingSelector(draftThinking, 'data-edit-thinking')}
            </div>
            <div id="editAgentThinkingDesc" class="form-hint">${THINKING_DESCRIPTIONS[draftThinking]}</div>
          </div>

          <div class="form-group">
            <label class="form-label" for="editAgentInstructions">Custom Instructions</label>
            <textarea id="editAgentInstructions" class="textarea">${DuckGPTUI.escapeHTML(agent.instructions || '')}</textarea>
          </div>

          <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-danger" id="deleteAgentBtn">Delete Agent</button>
            <button type="button" class="btn btn-primary" id="saveAgentChangesBtn">Save Changes</button>
          </div>
        </div>

        <!-- Agent Activity Log -->
        <div class="card">
          <h3 class="card-title" style="margin-bottom:10px;">Agent Activity</h3>
          ${
            !agent.activity || agent.activity.length === 0
              ? `<p class="form-hint">No recorded configuration events yet.</p>`
              : agent.activity
                  .map(
                    (item) => `
                <div class="list-row">
                  <span>${DuckGPTUI.escapeHTML(item.text)}</span>
                  <span class="form-hint">${DuckGPTUI.formatDate(item.timestamp)}</span>
                </div>
              `
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    container.querySelectorAll('[data-model-choice]').forEach((card) => {
      card.onclick = () => {
        draftModel = card.getAttribute('data-model-choice');
        container.querySelectorAll('[data-model-choice]').forEach((c) => {
          c.classList.toggle('selected', c.getAttribute('data-model-choice') === draftModel);
        });
      };
    });

    const roleSelect = document.getElementById('editAgentRoleSelect');
    const customRoleInput = document.getElementById('editAgentCustomRoleInput');
    roleSelect.onchange = () => {
      customRoleInput.classList.toggle('hidden', roleSelect.value !== 'Custom Role');
    };

    const bindEditThinking = () => {
      container.querySelectorAll('[data-edit-thinking]').forEach((btn) => {
        btn.onclick = () => {
          draftThinking = btn.getAttribute('data-edit-thinking');
          document.getElementById('editAgentThinkingWrap').innerHTML = DuckGPTUI.renderThinkingSelector(
            draftThinking,
            'data-edit-thinking'
          );
          document.getElementById('editAgentThinkingDesc').textContent =
            THINKING_DESCRIPTIONS[draftThinking];
          bindEditThinking();
        };
      });
    };
    bindEditThinking();

    document.getElementById('saveAgentChangesBtn').onclick = async () => {
      const nextName = document.getElementById('editAgentNameInput').value.trim();
      if (!nextName) {
        DuckGPTUI.showToast('Agent Name cannot be empty.');
        return;
      }

      agent.name = nextName;
      agent.model = draftModel;
      agent.thinkingLevel = draftThinking;
      agent.role =
        roleSelect.value === 'Custom Role'
          ? customRoleInput.value.trim() || 'Custom Role'
          : roleSelect.value;
      agent.workspaceId = document.getElementById('editAgentWsSelect').value || null;
      agent.instructions = document.getElementById('editAgentInstructions').value.trim();

      if (!agent.activity) agent.activity = [];
      agent.activity.unshift({
        text: `Updated configuration: ${agent.model} · Thinking Level: ${agent.thinkingLevel}`,
        timestamp: Date.now()
      });

      await DuckGPTDB.put('agents', agent);
      DuckGPTUI.showToast(`Saved settings for ${agent.name}`);
      renderAgentDetailsPage(container);
    };

    document.getElementById('deleteAgentBtn').onclick = async () => {
      const ok = await DuckGPTUI.confirmDialog({
        title: 'Delete Agent',
        message: `Remove agent "${agent.name}"? Other agents and workspaces will not be affected.`,
        confirmLabel: 'Delete Agent'
      });
      if (!ok) return;

      state.agents = state.agents.filter((a) => a.id !== agent.id);
      await DuckGPTDB.remove('agents', agent.id);
      DuckGPTUI.showToast('Agent deleted');
      navigate('agents');
    };
  }

  /* ========================================================================
     10. SETTINGS & FUTURE LEARNING ARCHITECTURE PAGE
     ======================================================================== */

  function renderSettingsPage(container) {
    container.innerHTML = `
      <div class="page-inner" style="max-width:860px;">
        <!-- General -->
        <section class="card" style="display:flex;flex-direction:column;gap:14px;">
          <h2 class="card-title">General</h2>
          <div class="list-row">
            <div>
              <div style="font-weight:500;">Application Appearance</div>
              <div class="form-hint">Dark theme is enabled by default for desktop AI workspace ergonomics.</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-sm ${state.settings.theme === 'dark' ? 'btn-primary' : 'btn-secondary'}" data-set-theme="dark">Dark</button>
              <button type="button" class="btn btn-sm ${state.settings.theme === 'light' ? 'btn-primary' : 'btn-secondary'}" data-set-theme="light">Light</button>
            </div>
          </div>
        </section>

        <!-- Models -->
        <section class="card" style="display:flex;flex-direction:column;gap:14px;">
          <div>
            <h2 class="card-title">Models (Local Series)</h2>
            <p class="card-subtitle">Default model applies to new standard conversations. Existing agents keep their own model selections.</p>
          </div>

          <div class="model-cards-grid">
            ${Object.values(MODELS)
              .map(
                (m) => `
              <button type="button" class="model-select-card ${state.settings.defaultModel === m.name ? 'selected' : ''}" data-default-model="${DuckGPTUI.escapeHTML(m.name)}">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                  <strong>${DuckGPTUI.escapeHTML(m.name)}</strong>
                  <span class="badge ${m.badgeClass}">${DuckGPTUI.escapeHTML(m.category)}</span>
                </div>
                <span class="form-hint">${DuckGPTUI.escapeHTML(m.summary)}</span>
                <span class="form-hint">${state.settings.defaultModel === m.name ? 'Default for New Chats' : 'Click to set as default'}</span>
              </button>
            `
              )
              .join('')}
          </div>
        </section>

        <!-- Thinking -->
        <section class="card" style="display:flex;flex-direction:column;gap:12px;">
          <div>
            <h2 class="card-title">Default Thinking Level</h2>
            <p class="card-subtitle">Sets the default reasoning budget for normal conversations only. Does NOT override individual agent thinking levels.</p>
          </div>

          <div id="settingsDefaultThinkingWrap">
            ${DuckGPTUI.renderThinkingSelector(state.settings.defaultThinking, 'data-default-thinking')}
          </div>
          <div class="form-hint">${THINKING_DESCRIPTIONS[state.settings.defaultThinking]}</div>
        </section>

        <!-- Storage -->
        <section class="card" style="display:flex;flex-direction:column;gap:12px;">
          <h2 class="card-title">Local Storage</h2>
          <div class="list-row">
            <div>
              <div style="font-weight:500;">Persist Normal Conversations in IndexedDB</div>
              <div class="form-hint">Stores conversation metadata locally. Conversation storage is not neural-network training.</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="togglePersistConvBtn">
              ${state.settings.persistConversations ? 'Enabled' : 'Disabled'}
            </button>
          </div>

          <div class="list-row">
            <div>
              <div style="font-weight:500;">IndexedDB Records</div>
              <div class="form-hint">${state.workspaces.length} workspaces · ${state.agents.length} agents · ${state.conversations.length} conversations</div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" id="resetPrototypeDataBtn">Reset Local Data</button>
          </div>
        </section>

        <!-- Cloud -->
        <section class="card" style="display:flex;flex-direction:column;gap:8px;">
          <div class="card-header" style="margin-bottom:0;">
            <h2 class="card-title">Cloud Series</h2>
            <span class="badge badge-danger">Not Available</span>
          </div>
          <p class="card-subtitle">
            Cloud AI models and remote sync are unavailable in DuckGPT Local Series 1.0. All configured workspaces and agents operate strictly on local browser storage.
          </p>
        </section>

        <!-- Future Learning System Architecture (Preparation Only) -->
        <section class="card" style="display:flex;flex-direction:column;gap:12px;">
          <div class="card-header" style="margin-bottom:0;">
            <div>
              <h2 class="card-title">Learning System Architecture (Future Preparation)</h2>
              <p class="card-subtitle">Planned modular pipeline for Phase 7+. Inactive in current UI prototype.</p>
            </div>
            <span class="badge">Architecture Blueprint</span>
          </div>

          <div class="modules-grid">
            ${FUTURE_LEARNING_MODULES.map(
              (mod) => `
              <div class="module-box">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
                  <strong style="font-size:13px;">${DuckGPTUI.escapeHTML(mod.name)}</strong>
                  <span class="badge">Planned</span>
                </div>
                <span class="form-hint">${DuckGPTUI.escapeHTML(mod.desc)}</span>
              </div>
            `
            ).join('')}
          </div>
        </section>
      </div>
    `;

    container.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.onclick = async () => {
        applyTheme(btn.getAttribute('data-set-theme'));
        await persistSettings();
        renderSettingsPage(container);
      };
    });

    container.querySelectorAll('[data-default-model]').forEach((card) => {
      card.onclick = async () => {
        state.settings.defaultModel = card.getAttribute('data-default-model');
        await persistSettings();
        DuckGPTUI.showToast(`Default chat model: ${state.settings.defaultModel}`);
        renderSettingsPage(container);
      };
    });

    container.querySelectorAll('[data-default-thinking]').forEach((btn) => {
      btn.onclick = async () => {
        state.settings.defaultThinking = btn.getAttribute('data-default-thinking');
        await persistSettings();
        renderSettingsPage(container);
      };
    });

    document.getElementById('togglePersistConvBtn').onclick = async () => {
      state.settings.persistConversations = !state.settings.persistConversations;
      await persistSettings();
      renderSettingsPage(container);
    };

    document.getElementById('resetPrototypeDataBtn').onclick = async () => {
      const ok = await DuckGPTUI.confirmDialog({
        title: 'Reset All Local Prototype Data',
        message: 'Clear all workspaces, directory handle references, conversations, and custom agents from IndexedDB?',
        confirmLabel: 'Reset Everything'
      });
      if (!ok) return;

      await DuckGPTDB.clearAllStores();
      state.conversations = [];
      state.workspaces = [];
      state.agents = [];
      state.activeChatId = null;
      state.activeWorkspaceId = null;
      await init();
      DuckGPTUI.showToast('Local data reset');
    };
  }

  /* ========================================================================
     11. GLOBAL DELEGATED EVENTS
     ======================================================================== */

  function bindGlobalEvents() {
    document.getElementById('sidebarCollapseBtn').onclick = () => {
      document.getElementById('mainSidebar').classList.toggle('collapsed');
    };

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
      const routeBtn = e.target.closest('[data-route]');
      if (routeBtn) {
        navigate(routeBtn.getAttribute('data-route'));
        return;
      }

      const openChatBtn = e.target.closest('[data-open-chat]');
      if (openChatBtn) {
        navigate('chat', { chatId: openChatBtn.getAttribute('data-open-chat') });
        return;
      }

      const renameChatBtn = e.target.closest('[data-rename-chat]');
      if (renameChatBtn) {
        renameConversationFlow(renameChatBtn.getAttribute('data-rename-chat'));
        return;
      }

      const deleteChatBtn = e.target.closest('[data-delete-chat]');
      if (deleteChatBtn) {
        deleteConversationFlow(deleteChatBtn.getAttribute('data-delete-chat'));
        return;
      }

      const openWsBtn = e.target.closest('[data-open-ws]');
      if (openWsBtn) {
        openWorkspace(openWsBtn.getAttribute('data-open-ws'));
        return;
      }

      const deleteWsBtn = e.target.closest('[data-delete-ws]');
      if (deleteWsBtn) {
        deleteWorkspaceFlow(deleteWsBtn.getAttribute('data-delete-ws'));
        return;
      }

      const openAgentBtn = e.target.closest('[data-open-agent]');
      if (openAgentBtn) {
        navigate('agent-details', { agentId: openAgentBtn.getAttribute('data-open-agent') });
      }
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
