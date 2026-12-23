/* ============================================================
   AURA AI — App Logic v2
   Fixed API models · Stable Gemini endpoints · Clean UX
   ============================================================ */

'use strict';

// ── Config ────────────────────────────────────────────────────
const CONFIG = {
  API_KEY:  'AIzaSyDfl-vag1zuJWKE0Ggzkd82mff97H2IYLA',
  BASE:     'https://generativelanguage.googleapis.com/v1beta',
  MODEL:    'gemini-2.5-flash',    // Stable, always-available model
  STREAM:   true,
};

// ── State ─────────────────────────────────────────────────────
const state = {
  activeChatId: null,
  activeView:  'chat',
  model:       CONFIG.MODEL,
  modelName:   'Gemini 2.5 Flash',
  history:     [],   // [{ role:'user'|'model', parts:[{text}] }]
  generating:  false,
  abortCtrl:   null,
  attachments: [],
  mode:        'chat',
  sidebarCollapsed: false,
  chatPersonaPrompt: '',
};

// ── Helpers ───────────────────────────────────────────────────
const $  = id  => document.getElementById(id);
const $$ = sel => document.querySelectorAll(sel);
const esc = s  => String(s)
  .replace(/&/g,'&amp;').replace(/</g,'&lt;')
  .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const now = () => new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});

// ── DOM refs ──────────────────────────────────────────────────
const D = {
  sidebar:      $('sidebar'),
  sbToggle:     $('sidebarToggle'),
  mobileMenu:   $('mobileMenuBtn'),
  newChatBtn:   $('newChatBtn'),
  welcome:      $('welcome'),
  welcomeTitle: $('welcomeTitle'),
  messages:     $('messages'),
  chatArea:     $('chatArea'),
  chatInput:    $('chatInput'),
  sendBtn:      $('sendBtn'),
  charCount:    $('charCount'),
  attachRow:    $('attachRow'),
  inputWrap:    $('inputWrap'),
  fileInput:    $('fileInput'),
  imgInput:     $('imgInput'),
  fileBtn:      $('fileBtn'),
  imgBtn:       $('imgBtn'),
  voiceBtn:     $('voiceBtn'),
  cmdOverlay:   $('commandPalette'),
  cmdInput:     $('commandInput'),
  modelPicker:  $('modelPicker'),
  modelBtn:     $('modelBtn'),
  modelDrop:    $('modelDrop'),
  modelLabel:   $('modelLabel'),
  chatTitle:    $('chatTitle'),
  searchBtn:    $('searchBtn'),
  shareBtn:     $('shareBtn'),
  settingsModal:$('settingsModal'),
  settingsClose:$('settingsClose'),
  sidebarOverlay:$('sidebarOverlay'),
  tbMenuBtn:    $('tbMenuBtn'),
  topDropdownMenu: $('topDropdownMenu'),
  dropThemeToggleBtn: $('dropThemeToggleBtn'),
  dropSettingsBtn: $('dropSettingsBtn'),
  dropPersonaInput: $('dropPersonaInput'),
  dropChatActionsDivider: $('dropChatActionsDivider'),
  dropChatActions: $('dropChatActions'),
  dropRenameBtn: $('dropRenameBtn'),
  dropPinBtn:    $('dropPinBtn'),
  dropPinText:   $('dropPinText'),
  dropShareBtn:  $('dropShareBtn'),
  dropDeleteBtn: $('dropDeleteBtn'),
  voiceModal:   $('voiceModal'),
  vStop:        $('vStop'),
  vTranscript:  $('vTranscript'),
  navSettings:  $('navSettings'),
  recentChats:  $('recentChats'),
  toasts:       $('toasts'),
  themeToggleBtn: $('themeToggleBtn'),
  themeToggleSetting: $('themeToggleSetting'),
  globalSystemPromptInput: $('globalSystemPromptInput'),
  scriptWriterForm: $('scriptWriterForm'),
  swGoal: $('swGoal'),
  swPlatform: $('swPlatform'),
  swProduct: $('swProduct'),
  swAudience: $('swAudience'),
  swDuration: $('swDuration'),
  swLanguage: $('swLanguage'),
  swTone: $('swTone'),
  swCTA: $('swCTA'),
  inputBottom: document.querySelector('.input-bottom'),
  inputWrap: $('inputWrap'),
  cmdList:      $('cmdList'),
  slashPopover: $('slashPopover'),
  slashList:    $('slashList'),
};

const gsap = window.gsap;

// ── Init ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setGreeting();
  setupSidebar();
  setupInput();
  setupModelPicker();
  setupCommandPalette();
  setupSlashCommands();
  setupSettings();
  setupPromptLibrary();
  setupVoice();
  setupDragDrop();
  setupNav();
  setupKeyboard();
  setupSuggestions();
  setupModes();
  introAnimation();
  setupTheme();
  initChats();
  setupScriptWriter();
  setupDropdownAndContext();
});

// ── Theme ─────────────────────────────────────────────────────
function setupTheme() {
  window.setTheme = (theme) => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('aura-theme', theme);
    if (D.themeToggleSetting) D.themeToggleSetting.checked = (theme === 'light');
    
    if (D.themeToggleBtn) {
      if (theme === 'light') {
        D.themeToggleBtn.innerHTML = `<svg class="theme-icon-moon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      } else {
        D.themeToggleBtn.innerHTML = `<svg class="theme-icon-sun" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="4"/><path d="M10 2V4M10 16V18M4.22 4.22l1.42 1.42M14.36 14.36l1.42 1.42M2 10h2M16 10h2M4.22 15.78l1.42-1.42M14.36 5.64l1.42-1.42" stroke-linecap="round"/></svg>`;
      }
    }
  };

  window.toggleTheme = () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    window.setTheme(current === 'dark' ? 'light' : 'dark');
  };

  const saved = localStorage.getItem('aura-theme') || 'dark';
  window.setTheme(saved);

  if (D.themeToggleBtn) {
    D.themeToggleBtn.addEventListener('click', () => {
      window.toggleTheme();
    });
  }

  if (D.themeToggleSetting) {
    D.themeToggleSetting.addEventListener('change', () => {
      window.setTheme(D.themeToggleSetting.checked ? 'light' : 'dark');
    });
  }
}

// ── Greeting ──────────────────────────────────────────────────
function setGreeting() {
  const h = new Date().getHours();
  const g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  D.welcomeTitle.textContent = `${g}, M.`;
}

// ── Intro Animation ───────────────────────────────────────────
function introAnimation() {
  if (!gsap) return;
  gsap.timeline({ defaults: { ease: 'power3.out' } })
    .from('.sidebar',        { x: -20, opacity: 0, duration: 0.5, clearProps: 'transform,opacity' })
    .from('.topbar',         { y: -16, opacity: 0, duration: 0.4 }, '-=0.3')
    .from('.welcome-icon',   { scale: 0.8, opacity: 0, duration: 0.4, ease: 'back.out(1.5)' }, '-=0.2')
    .from('.welcome-title',  { y: 14, opacity: 0, duration: 0.4 }, '-=0.25')
    .from('.welcome-sub',    { y: 10, opacity: 0, duration: 0.35 }, '-=0.25')
    .from('.sug-card',       { opacity: 0, duration: 0.3, stagger: 0.05 }, '-=0.2')
    .from('.mode-btn',       { opacity: 0, duration: 0.25, stagger: 0.04 }, '-=0.2')
    .from('.input-wrap',     { y: 20, opacity: 0, duration: 0.45, ease: 'back.out(1.2)' }, '-=0.45');
}

// ── Sidebar ───────────────────────────────────────────────────
function setupSidebar() {
  function openMobileSidebar() {
    D.sidebar.classList.add('mobile-open');
    D.sidebarOverlay?.classList.add('open');
  }

  function closeMobileSidebar() {
    D.sidebar.classList.remove('mobile-open');
    D.sidebarOverlay?.classList.remove('open');
  }

  D.sbToggle.addEventListener('click', () => {
    if (window.innerWidth <= 640) {
      closeMobileSidebar();
    } else {
      state.sidebarCollapsed = !state.sidebarCollapsed;
      D.sidebar.classList.toggle('collapsed', state.sidebarCollapsed);
    }
  });

  D.mobileMenu?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (D.sidebar.classList.contains('mobile-open')) {
      closeMobileSidebar();
    } else {
      openMobileSidebar();
    }
  });

  D.sidebarOverlay?.addEventListener('click', closeMobileSidebar);

  document.addEventListener('click', e => {
    if (window.innerWidth <= 640 &&
        D.sidebar.classList.contains('mobile-open') &&
        !D.sidebar.contains(e.target) &&
        !D.mobileMenu?.contains(e.target)) {
      closeMobileSidebar();
    }
  });
}

// ── New Chat ──────────────────────────────────────────────────
D.newChatBtn.addEventListener('click', newChat);

function newChat() {
  if (state.history.length > 0 && state.activeChatId) {
    saveActiveChat(false);
  }
  state.activeChatId = null;
  state.history = [];
  state.attachments = [];
  state.chatPersonaPrompt = '';
  if (D.dropPersonaInput) D.dropPersonaInput.value = '';
  D.messages.innerHTML = '';
  D.attachRow.innerHTML = '';
  
  // Clear Script Writer form inputs
  if (D.swProduct) {
    D.swProduct.value = '';
    D.swAudience.value = '';
    D.swDuration.value = '';
    D.swLanguage.value = '';
    D.swTone.value = '';
    D.swCTA.value = '';
  }

  D.welcome.style.display = 'flex';
  setGreeting();
  
  D.chatInput.value = '';
  updateInputBoxMode();
  updateSend();
  updateCharCount();

  if (gsap) {
    gsap.fromTo(D.welcome, { opacity: 0 }, { opacity: 1, duration: 0.35, ease: 'power3.out' });
    gsap.from('.sug-card', { opacity: 0, duration: 0.3, stagger: 0.04, delay: 0.1, ease: 'power3.out' });
  }
}

// ── Input ─────────────────────────────────────────────────────
function setupInput() {
  D.chatInput.addEventListener('input', () => {
    autoResize();
    updateSend();
    updateCharCount();
  });

  D.chatInput.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!D.sendBtn.disabled) send();
    }
  });

  D.sendBtn.addEventListener('click', () => {
    if (state.generating) stop();
    else send();
  });

  D.fileBtn.addEventListener('click', () => D.fileInput.click());
  D.fileInput.addEventListener('change', e => handleFiles(e.target.files));

  // Mode chips
  $$('.i-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.i-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.chip;
      state.activeView = btn.dataset.chip === 'script-writer' ? 'script-writer' : 'chat';
      updateInputBoxMode();
      updateSend();
    });
  });
}

function autoResize() {
  D.chatInput.style.height = 'auto';
  D.chatInput.style.height = Math.min(D.chatInput.scrollHeight, 180) + 'px';
}

function updateSend() {
  if (state.activeView === 'script-writer' && D.scriptWriterForm.style.display !== 'none') {
    D.sendBtn.disabled = state.generating;
  } else {
    const has = D.chatInput.value.trim().length > 0 || state.attachments.length > 0;
    D.sendBtn.disabled = !has && !state.generating;
  }
}

function updateCharCount() {
  const n = D.chatInput.value.length;
  D.charCount.textContent = n > 100 ? n.toLocaleString() : '';
}

// ── Suggestions & Modes ───────────────────────────────────────
function setupSuggestions() {
  $$('.sug-card').forEach(card => {
    card.addEventListener('click', () => {
      D.chatInput.value = card.dataset.prompt;
      autoResize();
      updateSend();
      send();
    });
  });
}

function setupModes() {
  $$('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
    });
  });
}

// ── Send ──────────────────────────────────────────────────────
async function send() {
  if (state.activeView === 'script-writer' && D.scriptWriterForm.style.display !== 'none') {
    generateScriptFromForm();
    return;
  }

  const text = D.chatInput.value.trim();
  
  if (text.startsWith('/image ')) {
    const prompt = text.replace('/image ', '').trim();
    if (!prompt) return;

    if (!state.activeChatId) {
      state.activeChatId = 'chat_' + Date.now();
    }
    D.welcome.style.display = 'none';

    if (state.history.length === 0) {
      D.chatTitle.textContent = `Image: ${prompt.slice(0, 30)}`;
    }

    D.chatInput.value = '';
    autoResize();
    updateSend();
    updateCharCount();

    renderUser(text, false, []);
    state.history.push({ role: 'user', parts: [{ text: text }] });

    const imageUrl = `https://image.pollinations.ai/p/${encodeURIComponent(prompt)}?width=1024&height=1024&nologo=true`;
    
    state.generating = true;
    updateSend();
    
    setTimeout(() => {
      state.generating = false;
      updateSend();
      renderAIStatic(`Here is your generated image for **"${prompt}"**:\n\n![${prompt}](${imageUrl})`);
      state.history.push({ role: 'model', parts: [{ text: `Here is your generated image for **"${prompt}"**:\n\n![${prompt}](${imageUrl})` }] });
      saveActiveChat();
    }, 1500);

    return;
  }

  const fileAttachments = state.attachments.filter(a => a.type === 'file' && a.textContent !== undefined);
  if (!text && state.attachments.length === 0) return;
  if (state.generating) return;

  // Initialize new chat session if not already active
  if (!state.activeChatId) {
    state.activeChatId = 'chat_' + Date.now();
  }

  // Hide welcome
  if (D.welcome.style.display !== 'none') {
    if (gsap) {
      gsap.to(D.welcome, { opacity: 0, duration: 0.22, ease: 'power3.in',
        onComplete: () => { D.welcome.style.display = 'none'; } });
    } else {
      D.welcome.style.display = 'none';
    }
  }

  // Update title
  if (state.history.length === 0) {
    const t = text ? (text.slice(0, 40) + (text.length > 40 ? '…' : '')) : (fileAttachments[0]?.name || 'New Conversation');
    D.chatTitle.textContent = t;
  }

  D.chatInput.value = '';
  autoResize();
  updateSend();
  updateCharCount();

  // Build enriched message text with file context
  let enrichedText = text;
  if (fileAttachments.length > 0) {
    let fileContext = '\n\n=== Attached Files Context ===\n';
    fileAttachments.forEach(file => {
      fileContext += `\n[File: ${file.name}]\n\`\`\`\n${file.textContent}\n\`\`\`\n`;
    });
    enrichedText = (enrichedText || '') + fileContext;
  }

  // Build message parts
  const parts = enrichedText ? [{ text: enrichedText }] : [];
  const imgParts = state.attachments.filter(a => a.type === 'image')
    .map(a => ({ inline_data: { mime_type: a.mime, data: a.data } }));
  parts.push(...imgParts);

  state.history.push({ role: 'user', parts });
  saveActiveChat();
  
  const fileNames = fileAttachments.map(f => f.name);
  state.attachments = [];
  D.attachRow.innerHTML = '';

  renderUser(text, imgParts.length > 0, fileNames);
  await generate();
}

// ── Render user msg ───────────────────────────────────────────
function renderUser(text, hasImg, fileNames = []) {
  const row = document.createElement('div');
  row.className = 'msg-row user';
  
  const fileHeader = fileNames.length > 0 
    ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px;">${fileNames.map(f => `<span style="background:var(--bg-3);border:1px solid var(--grey-300);padding:2px 6px;border-radius:4px;font-size:11px;color:var(--text-2);display:inline-flex;align-items:center;gap:4px;"><svg viewBox="0 0 14 14" fill="none" width="10" height="10" style="opacity:0.7"><path d="M8 1H3a1.5 1.5 0 00-1.5 1.5v9A1.5 1.5 0 003 13h8a1.5 1.5 0 001.5-1.5V5.5L8 1z" stroke="currentColor" stroke-width="1.2"/><path d="M8 1v4.5H12.5" stroke="currentColor" stroke-width="1.2"/></svg>${esc(f)}</span>`).join('')}</div>`
    : '';

  row.innerHTML = `
    <div class="msg-av user">M</div>
    <div class="msg-body">
      <div class="msg-meta">
        <span class="msg-name">You</span>
        <span class="msg-time">${now()}</span>
      </div>
      <div class="msg-bubble">${hasImg ? '<p style="color:var(--text-3);font-size:12px;margin-bottom:6px;">📎 Attached image(s)</p>' : ''}${fileHeader}${text ? `<p>${esc(text)}</p>` : ''}</div>
      <div class="msg-actions">
        <button class="m-act">
          <svg viewBox="0 0 16 16" fill="none"><rect x="6" y="6" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="1.3"/><path d="M4 10H3a1.5 1.5 0 01-1.5-1.5V3A1.5 1.5 0 013 1.5h5.5A1.5 1.5 0 0110 3v1" stroke="currentColor" stroke-width="1.3"/></svg>
          Copy
        </button>
      </div>
    </div>`;

  const copyBtn = row.querySelector('.m-act');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => window.copyText(copyBtn, text));
  }

  D.messages.appendChild(row);
  scrollBottom();
  if (gsap) gsap.fromTo(row, { opacity: 0 }, { opacity: 1, duration: 0.22 });
}

// ── Generate AI response ──────────────────────────────────────
// ── Generate AI response ──────────────────────────────────────
async function generate() {
  state.generating = true;
  state.abortCtrl  = new AbortController();
  setSendStop();

  const { row, bubble, actions, rawTextContent, rawCopyBtn, rawLikeBtn, rawRegenBtn, rawShareBtn } = renderAI();
  showThinking(bubble);

  try {
    let full = '';
    let thoughtTokens = 0;

    // Determine the system prompt based on active mode/chat session
    const isScript = state.activeView === 'script-writer' || getChatsFromStorage().find(c => c.id === state.activeChatId)?.isScriptWriter;
    let systemInstruction = '';
    if (isScript) {
      systemInstruction = SCRIPT_WRITER_PROMPT;
    } else {
      const globalPrompt = localStorage.getItem('aura-global-system-prompt') || '';
      const localPrompt = state.chatPersonaPrompt || '';
      if (globalPrompt && localPrompt) {
        systemInstruction = `${globalPrompt}\n\n${localPrompt}`;
      } else {
        systemInstruction = globalPrompt || localPrompt;
      }
    }

    // Use standard generate content endpoint for all active models
    const body = {
      contents: state.history,
      generationConfig: { temperature: 0.8, topP: 0.95, maxOutputTokens: 4096 },
    };

    if (systemInstruction.trim()) {
      body.systemInstruction = {
        parts: [{ text: systemInstruction.trim() }]
      };
    }

    const url = CONFIG.STREAM
      ? `${CONFIG.BASE}/models/${state.model}:streamGenerateContent?alt=sse&key=${CONFIG.API_KEY}`
      : `${CONFIG.BASE}/models/${state.model}:generateContent?key=${CONFIG.API_KEY}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: state.abortCtrl.signal,
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error?.message || `API Error ${res.status}`);
    }

    if (CONFIG.STREAM) {
      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';

      bubble.innerHTML = '';
      const content = document.createElement('div');
      content.className = 'msg-md';
      const cursor = document.createElement('span');
      cursor.className = 'stream-cursor';
      bubble.appendChild(content);
      bubble.appendChild(cursor);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split('\n');
        buf = lines.pop();

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const data = line.slice(6).trim();
          if (data === '[DONE]') continue;
          try {
            const json  = JSON.parse(data);
            const chunk = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            if (chunk) {
              full += chunk;
              content.innerHTML = mdRender(full);
              if (rawTextContent) {
                rawTextContent.textContent = full.replace(/\n/g, '\\n');
              }
              addCopyBtns(content);
              scrollBottom();
            }
          } catch { /* ignore parse */ }
        }
      }
      cursor.remove();

    } else {
      const data = await res.json();
      full = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      bubble.innerHTML = '';
      const content = document.createElement('div');
      content.className = 'msg-md';
      content.innerHTML = mdRender(full);
      bubble.appendChild(content);
      if (rawTextContent) {
        rawTextContent.textContent = full.replace(/\n/g, '\\n');
      }
      addCopyBtns(content);
    }

    await renderMathAndCharts(bubble);

    // Set listeners on raw card buttons
    if (rawCopyBtn) rawCopyBtn.addEventListener('click', () => window.copyText(rawCopyBtn, full));
    if (rawLikeBtn) rawLikeBtn.addEventListener('click', () => window.likeMsg(rawLikeBtn));
    if (rawRegenBtn) rawRegenBtn.addEventListener('click', () => window.retry());
    if (rawShareBtn) rawShareBtn.addEventListener('click', () => window.shareMsg(full));

    state.history.push({ role: 'model', parts: [{ text: full }] });
    saveActiveChat();
    showFollowUps(bubble, full);
    finishActions(actions, full);

  } catch (err) {
    bubble.innerHTML = '';
    if (err.name === 'AbortError') {
      bubble.innerHTML = `<p style="color:var(--text-3);font-size:13px;">⏹ Stopped.</p>`;
    } else {
      bubble.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;color:#ff6b6b;font-size:13px;">
          <svg width="15" height="15" viewBox="0 0 20 20" fill="none"><circle cx="10" cy="10" r="9" stroke="currentColor" stroke-width="1.5"/><path d="M10 6v5M10 13.5v.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
          <span>${esc(err.message || 'Request failed. Check your connection.')}</span>
        </div>
        <button class="m-act" style="margin-top:9px;" id="retryBtnError">
          <svg viewBox="0 0 16 16" fill="none" width="13" height="13"><path d="M1 3v4h4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.5 10A6.5 6.5 0 1 0 4 4.5L1 7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Retry
        </button>`;
      const retryBtn = bubble.querySelector('#retryBtnError');
      if (retryBtn) retryBtn.addEventListener('click', () => window.retry());
      toast('Error: ' + (err.message || 'Request failed'), 'error');
    }
  } finally {
    state.generating = false;
    state.abortCtrl  = null;
    setSendNormal();
    scrollBottom();
  }
}

// ── Render AI bubble ──────────────────────────────────────────
function renderAI() {
  const row = document.createElement('div');
  row.className = 'msg-row';
  row.innerHTML = `
    <div class="msg-av ai">
      <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="white" stroke-width="1.3" opacity="0.5"/><circle cx="12" cy="12" r="3" fill="white"/></svg>
    </div>
    <div class="msg-body">
      <div class="msg-meta">
        <span class="msg-name">Aura</span>
        <span class="msg-time">${now()}</span>
        <span class="msg-model">${state.modelName}</span>
      </div>
      <div class="msg-bubble-wrap" style="position: relative;">
        <div class="msg-bubble ai-bubble"></div>
        <div class="raw-hover-card">
          <div class="raw-card-header">
            <span class="raw-card-title">Response Source</span>
          </div>
          <div class="raw-card-body">
            <pre class="raw-text-content"></pre>
            <div class="raw-card-actions">
              <button class="raw-act-btn raw-copy" title="Copy Raw Text">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="6" y="6" width="9" height="9" rx="1.5"/><path d="M4 10H3a1.5 1.5 0 01-1.5-1.5V3A1.5 1.5 0 013 1.5h5.5A1.5 1.5 0 0110 3v1"/></svg>
                <span>Copy</span>
              </button>
              <button class="raw-act-btn raw-like" title="Like">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M9 3.5v-.5a2 2 0 00-2-2L4.5 7v8h8.5a1.5 1.5 0 001.5-1.28l1-6.5a1.5 1.5 0 00-1.5-1.72H9zM4.5 7H2.5a1.5 1.5 0 00-1.5 1.5v5A1.5 1.5 0 002.5 15h2"/></svg>
              </button>
              <button class="raw-act-btn raw-regen" title="Regenerate">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M1 3v4h4" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.5 10A6.5 6.5 0 1 0 4 4.5L1 7" stroke-linecap="round" stroke-linejoin="round"/></svg>
              </button>
              <button class="raw-act-btn raw-share" title="Share">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="11.5" cy="3" r="2"/><circle cx="4" cy="8" r="2"/><circle cx="11.5" cy="13" r="2"/><path d="M6 9l4 3M10 4.5L6 7.5"/></svg>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="msg-actions ai-acts" style="opacity:0;pointer-events:none;"></div>
    </div>`;
  D.messages.appendChild(row);
  scrollBottom();
  if (gsap) gsap.fromTo(row, { opacity: 0 }, { opacity: 1, duration: 0.22 });
  
  const rawTextContent = row.querySelector('.raw-text-content');
  const rawCopyBtn = row.querySelector('.raw-copy');
  const rawLikeBtn = row.querySelector('.raw-like');
  const rawRegenBtn = row.querySelector('.raw-regen');
  const rawShareBtn = row.querySelector('.raw-share');

  return {
    row,
    bubble:  row.querySelector('.msg-bubble'),
    actions: row.querySelector('.ai-acts'),
    rawTextContent,
    rawCopyBtn,
    rawLikeBtn,
    rawRegenBtn,
    rawShareBtn,
  };
}

function showThinking(bubble) {
  const labels = ['Thinking…','Analyzing…','Processing…','Crafting response…'];
  const label  = labels[Math.floor(Math.random() * labels.length)];
  bubble.innerHTML = `
    <div class="thinking-row">
      <div class="t-dots"><div class="t-dot"></div><div class="t-dot"></div><div class="t-dot"></div></div>
      <span class="thinking-label">${label}</span>
    </div>`;
}

function finishActions(el, text) {
  el.style.opacity = '';
  el.style.pointerEvents = '';
  el.innerHTML = '';

  const copyBtn = document.createElement('button');
  copyBtn.className = 'm-act';
  copyBtn.innerHTML = `<svg viewBox="0 0 16 16" fill="none"><rect x="6" y="6" width="9" height="9" rx="1.5" stroke="currentColor" stroke-width="1.3"/><path d="M4 10H3a1.5 1.5 0 01-1.5-1.5V3A1.5 1.5 0 013 1.5h5.5A1.5 1.5 0 0110 3v1" stroke="currentColor" stroke-width="1.3"/></svg> Copy`;
  copyBtn.addEventListener('click', () => window.copyText(copyBtn, text));

  const speakBtn = document.createElement('button');
  speakBtn.className = 'm-act';
  speakBtn.innerHTML = `<svg viewBox="0 0 16 16" fill="none" style="width:13px;height:13px;"><path d="M11 3v10M8.5 4.5v7M6 6v4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M1 5h2l3-3v12l-3-3H1V5z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg> Speak`;
  speakBtn.addEventListener('click', () => window.speakText(speakBtn, text));

  const likeBtn = document.createElement('button');
  likeBtn.className = 'm-act';
  likeBtn.innerHTML = `<svg viewBox="0 0 16 16" fill="none"><path d="M9 3.5v-.5a2 2 0 00-2-2L4.5 7v8h8.5a1.5 1.5 0 001.5-1.28l1-6.5a1.5 1.5 0 00-1.5-1.72H9zM4.5 7H2.5a1.5 1.5 0 00-1.5 1.5v5A1.5 1.5 0 002.5 15h2" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>`;
  likeBtn.addEventListener('click', () => window.likeMsg(likeBtn));

  const regenBtn = document.createElement('button');
  regenBtn.className = 'm-act';
  regenBtn.innerHTML = `<svg viewBox="0 0 16 16" fill="none"><path d="M1 3v4h4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/><path d="M2.5 10A6.5 6.5 0 1 0 4 4.5L1 7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg> Regenerate`;
  regenBtn.addEventListener('click', () => window.retry());

  const shareBtn = document.createElement('button');
  shareBtn.className = 'm-act';
  shareBtn.innerHTML = `<svg viewBox="0 0 16 16" fill="none"><circle cx="11.5" cy="3" r="2" stroke="currentColor" stroke-width="1.3"/><circle cx="4" cy="8" r="2" stroke="currentColor" stroke-width="1.3"/><circle cx="11.5" cy="13" r="2" stroke="currentColor" stroke-width="1.3"/><path d="M6 9l4 3M10 4.5L6 7.5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>`;
  shareBtn.addEventListener('click', () => window.shareMsg(text));

  const rawToggleBtn = document.createElement('button');
  rawToggleBtn.className = 'm-act mobile-only-inline';
  rawToggleBtn.innerHTML = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M4 3h8M4 8h8M4 13h8" stroke-linecap="round"/></svg> Source`;
  rawToggleBtn.addEventListener('click', () => {
    const row = el.closest('.msg-row');
    row?.classList.toggle('show-raw');
  });

  el.appendChild(copyBtn);
  el.appendChild(speakBtn);
  el.appendChild(likeBtn);
  el.appendChild(regenBtn);
  el.appendChild(shareBtn);
  el.appendChild(rawToggleBtn);
}

// ── Follow-ups ────────────────────────────────────────────────
function showFollowUps(bubble, text) {
  const lc  = text.toLowerCase();
  const all = [];
  if (lc.includes('code') || lc.includes('```')) all.push('Explain step by step', 'Write tests for this');
  if (lc.includes('explain') || lc.includes('concept')) all.push('Give a real-world example', 'What are common pitfalls?');
  if (lc.includes('- ') || lc.includes('1.')) all.push('Deep dive into the first point');
  if (lc.includes('design') || lc.includes('architecture')) all.push('What are the tradeoffs?');
  const generic = ['Tell me more', 'Summarize in 3 bullet points', 'What should I do next?'];
  while (all.length < 2 && generic.length) all.push(generic.shift());

  const wrap = document.createElement('div');
  wrap.className = 'followup-row';
  all.slice(0,3).forEach(s => {
    const chip = document.createElement('button');
    chip.className = 'fu-chip';
    chip.textContent = s;
    chip.addEventListener('click', () => {
      D.chatInput.value = s;
      autoResize();
      updateSend();
      send();
    });
    wrap.appendChild(chip);
  });
  bubble.appendChild(wrap);
  if (gsap) gsap.from(wrap, { opacity: 0, duration: 0.3, delay: 0.15 });
}

// ── Stop ──────────────────────────────────────────────────────
function stop() { state.abortCtrl?.abort(); }

function setSendStop() {
  D.sendBtn.disabled = false;
  D.sendBtn.classList.add('stop');
  D.sendBtn.innerHTML = `<svg viewBox="0 0 16 16" fill="currentColor"><rect x="4" y="4" width="8" height="8" rx="1.5"/></svg>`;
}

function setSendNormal() {
  D.sendBtn.classList.remove('stop');
  D.sendBtn.innerHTML = `<svg viewBox="0 0 18 18" fill="none"><path d="M16 2L8 10M16 2l-5 13-3-5-5-3 13-5z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  updateSend();
}

// Render Math and Mermaid diagrams in a given container
async function renderMathAndCharts(container) {
  if (window.renderMathInElement) {
    try {
      window.renderMathInElement(container, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
          { left: '\\(', right: '\\)', display: false },
          { left: '\\[', right: '\\]', display: true }
        ],
        throwOnError: false
      });
    } catch (e) {
      console.error('KaTeX rendering error:', e);
    }
  }

  if (window.mermaid) {
    const nodes = container.querySelectorAll('.mermaid-container[data-processed="false"]');
    if (nodes.length > 0) {
      if (!state.mermaidInitialized) {
        window.mermaid.initialize({
          startOnLoad: false,
          theme: document.documentElement.getAttribute('data-theme') === 'light' ? 'default' : 'dark',
          securityLevel: 'loose'
        });
        state.mermaidInitialized = true;
      }
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        const code = node.textContent;
        const id = 'mermaid-' + Date.now() + '-' + Math.floor(Math.random() * 1000) + '-' + i;
        node.setAttribute('data-processed', 'true');
        try {
          const { svg } = await window.mermaid.render(id, code);
          node.innerHTML = svg;
        } catch (err) {
          console.error('Mermaid render error:', err);
          node.innerHTML = `<pre class="mermaid-error" style="color:#ff6b6b;padding:8px;background:rgba(255,107,107,0.08);border-radius:4px;font-size:12px;">${esc(err.message || 'Mermaid Render Error')}</pre>`;
        }
      }
    }
  }
}

window.retry = function() {
  if (state.generating) return;
  if (state.history.length && state.history.at(-1).role === 'model') state.history.pop();
  const last = D.messages.querySelectorAll('.msg-row:not(.user)');
  if (last.length) last[last.length-1].remove();
  generate();
};

// Initialize Web Speech API voices
if (window.speechSynthesis) {
  window.speechSynthesis.getVoices();
  if ('onvoiceschanged' in window.speechSynthesis) {
    window.speechSynthesis.onvoiceschanged = () => {
      window.speechSynthesis.getVoices();
    };
  }
}

window.speakText = function(btn, text) {
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    if (state.activeSpeakBtn) {
      state.activeSpeakBtn.innerHTML = `<svg viewBox="0 0 16 16" fill="none" style="width:13px;height:13px;"><path d="M11 3v10M8.5 4.5v7M6 6v4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M1 5h2l3-3v12l-3-3H1V5z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg> Speak`;
      state.activeSpeakBtn.classList.remove('speaking');
    }
    if (state.activeSpeakBtn === btn) {
      state.activeSpeakBtn = null;
      return;
    }
  }

  let cleanText = text
    .replace(/```(\w*)\s*[\s\S]*?```/g, (match, lang) => {
      const l = lang ? lang.trim() : 'code';
      return ` ${l} code. `;
    })
    .replace(/`([^`]+)`/g, '$1')   // remove inline code formatting
    .replace(/\*\*([^*]+)\*\*/g, '$1') // remove bold
    .replace(/\*([^*]+)\*/g, '$1')   // remove italic
    .replace(/#+\s+(.+)/g, '$1')     // remove headers
    .replace(/-\s+/g, '')            // remove bullet dashes
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // remove link URLs, keep text
    .replace(/[|:\-+\n\r]/g, ' ')    // remove tables/newlines and replace with space
    .trim();

  if (!cleanText) {
    toast('No readable text found for speech.', 'info');
    return;
  }

  // Split text into chunks of max 200 characters to prevent Web Speech API lockups on long texts
  const chunks = [];
  const sentences = cleanText.split(/([.!?。，,；;：:]\s*)/);
  let currentChunk = '';
  
  for (let i = 0; i < sentences.length; i++) {
    const part = sentences[i];
    if ((currentChunk + part).length > 200) {
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
      }
      currentChunk = part;
    } else {
      currentChunk += part;
    }
  }
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  if (chunks.length === 0) return;

  btn.innerHTML = `<svg viewBox="0 0 16 16" fill="currentColor" style="width:13px;height:13px;"><rect x="3" y="3" width="10" height="10" rx="1"/></svg> Stop`;
  btn.classList.add('speaking');
  state.activeSpeakBtn = btn;

  let chunkIndex = 0;

  function speakNextChunk() {
    if (chunkIndex >= chunks.length || state.activeSpeakBtn !== btn) {
      btn.innerHTML = `<svg viewBox="0 0 16 16" fill="none" style="width:13px;height:13px;"><path d="M11 3v10M8.5 4.5v7M6 6v4" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M1 5h2l3-3v12l-3-3H1V5z" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg> Speak`;
      btn.classList.remove('speaking');
      state.activeSpeakBtn = null;
      return;
    }

    const utterance = new SpeechSynthesisUtterance(chunks[chunkIndex]);
    const voices = window.speechSynthesis.getVoices();
    let selectedVoice = voices.find(v => v.name.includes('Google') && v.lang.startsWith('en')) ||
                        voices.find(v => v.name.includes('Natural') && v.lang.startsWith('en')) ||
                        voices.find(v => v.lang.startsWith('en-GB')) ||
                        voices.find(v => v.lang.startsWith('en-US')) ||
                        voices[0];
    
    if (selectedVoice) utterance.voice = selectedVoice;
    utterance.rate = 1.05;
    utterance.pitch = 1.0;

    utterance.onend = () => {
      chunkIndex++;
      speakNextChunk();
    };

    utterance.onerror = (e) => {
      console.error('Speech synthesis error:', e);
      chunkIndex++;
      speakNextChunk();
    };

    window.speechSynthesis.speak(utterance);
  }

  speakNextChunk();
};

// ── Markdown ──────────────────────────────────────────────────
function mdRender(text) {
  if (!window.marked) return `<p>${esc(text).replace(/\n/g,'<br>')}</p>`;

  const renderer = new marked.Renderer();
  renderer.code = (code, lang) => {
    const l = lang || 'text';
    const c = typeof code === 'object' ? (code.text || '') : code;
    if (l.trim().toLowerCase() === 'mermaid') {
      return `<div class="mermaid-container" data-processed="false">${esc(c)}</div>`;
    }
    return `<pre><div class="code-bar">
      <span class="code-lang">${esc(l)}</span>
      <button class="code-copy" onclick="copyCode(this)">
        <svg viewBox="0 0 14 14" fill="none"><rect x="4.5" y="4.5" width="8" height="8" rx="1.5" stroke="currentColor" stroke-width="1.2"/><path d="M3 9.5H2a1.5 1.5 0 01-1.5-1.5V2A1.5 1.5 0 012 .5h6A1.5 1.5 0 019.5 2V3" stroke="currentColor" stroke-width="1.2"/></svg>
        Copy
      </button>
    </div><code class="language-${esc(l)}">${esc(c)}</code></pre>`;
  };

  renderer.table = (header, body) => {
    return `<div class="table-container-wrap">
      <div class="table-actions">
        <button class="visualize-btn" onclick="window.visualizeTable(this)">
          <svg viewBox="0 0 16 16" fill="none" width="12" height="12"><path d="M12 13V8M8 13V4M4 13v-5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M1 14h14" stroke="currentColor" stroke-width="1.3"/></svg>
          Visualize
        </button>
      </div>
      <table class="data-table">
        <thead>${header}</thead>
        <tbody>${body}</tbody>
      </table>
      <div class="table-chart-view" style="display: none;"></div>
    </div>`;
  };

  marked.setOptions({ breaks: true, gfm: true });
  return marked.parse(text, { renderer });
}

function addCopyBtns(container) { /* btns built inline */ }

// ── Global actions ────────────────────────────────────────────
window.copyText = function(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    const orig = btn.innerHTML;
    btn.innerHTML = `<svg viewBox="0 0 14 14" fill="none"><path d="M2 7l4 4 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Copied`;
    setTimeout(() => { btn.innerHTML = orig; }, 2000);
    toast('Copied to clipboard', 'success');
  }).catch(() => toast('Copy failed', 'error'));
};

window.copyCode = function(btn) {
  const code = btn.closest('pre')?.querySelector('code')?.textContent || '';
  navigator.clipboard.writeText(code).then(() => {
    const orig = btn.innerHTML;
    btn.innerHTML = '<svg viewBox="0 0 14 14" fill="none"><path d="M2 7l4 4 6-6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg> Copied';
    btn.style.color = 'var(--white)';
    setTimeout(() => { btn.innerHTML = orig; btn.style.color = ''; }, 2000);
  });
};

window.likeMsg = function(btn) {
  btn.classList.toggle('liked');
  if (btn.classList.contains('liked')) toast('Thank you for the feedback', 'success');
};

window.shareMsg = async function(text) {
  if (navigator.share) {
    try { await navigator.share({ title: 'Aura AI', text }); return; } catch {}
  }
  navigator.clipboard.writeText(text);
  toast('Copied to clipboard', 'success');
};

// ── Model Picker ──────────────────────────────────────────────
function setupModelPicker() {
  D.modelBtn.addEventListener('click', e => {
    e.stopPropagation();
    D.modelDrop.classList.toggle('open');
  });

  $$('.model-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      $$('.model-opt').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      state.model     = opt.dataset.model;
      state.modelName = opt.dataset.name;
      D.modelLabel.textContent = state.modelName;
      D.modelDrop.classList.remove('open');
      toast(`Switched to ${state.modelName}`, 'success');
    });
  });

  document.addEventListener('click', e => {
    if (!D.modelPicker.contains(e.target)) D.modelDrop.classList.remove('open');
  });
}

// ── Command Palette ───────────────────────────────────────────
function setupCommandPalette() {
  let activeIndex = 0;
  let items = [];

  const open  = () => {
    D.cmdOverlay.classList.add('open');
    D.cmdInput.focus();
    D.cmdInput.value = '';
    filterCmds('');
  };
  const close = () => D.cmdOverlay.classList.remove('open');

  D.searchBtn.addEventListener('click', open);
  D.cmdOverlay.addEventListener('click', e => { if (e.target === D.cmdOverlay) close(); });

  D.cmdInput.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      close();
      e.preventDefault();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (items.length > 0) {
        activeIndex = (activeIndex + 1) % items.length;
        updateActiveRow();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (items.length > 0) {
        activeIndex = (activeIndex - 1 + items.length) % items.length;
        updateActiveRow();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (items[activeIndex]) {
        triggerAction(items[activeIndex]);
      }
    }
  });

  D.cmdInput.addEventListener('input', () => filterCmds(D.cmdInput.value));

  function filterCmds(q) {
    const lq = q.trim().toLowerCase();
    activeIndex = 0;
    items = [];
    
    // Clear list
    D.cmdList.innerHTML = '';

    const systemCommands = [
      { name: "Start New Chat", action: "new-chat", shortcut: "N", desc: "Start a fresh conversation", cmd: "/new" },
      { name: "Toggle Theme", action: "theme", shortcut: "T", desc: "Toggle dark/light mode", cmd: "/theme" },
      { name: "Open Settings", action: "settings", shortcut: ",", desc: "Adjust system parameters", cmd: "/settings" },
      { name: "Voice Mode", action: "voice", shortcut: "V", desc: "Activate speech dictation", cmd: "/voice" },
      { name: "Prompt Drawer", action: "prompts", shortcut: "P", desc: "Browse system prompts", cmd: "/prompts" }
    ];

    const matchingSys = systemCommands.filter(c => 
      c.name.toLowerCase().includes(lq) || 
      c.cmd.toLowerCase().includes(lq) || 
      c.desc.toLowerCase().includes(lq)
    );

    if (matchingSys.length > 0) {
      const group = document.createElement('div');
      group.className = 'cmd-group';
      group.innerHTML = `<div class="cmd-group-label" style="font-size:10.5px; font-weight:700; color:var(--text-4); text-transform:uppercase; letter-spacing:0.8px; padding:8px 14px 4px;">Quick Actions</div>`;
      matchingSys.forEach(c => {
        const row = document.createElement('button');
        row.className = 'cmd-row';
        row.style.cssText = "display:flex; align-items:center; gap:12px; padding:10px 14px; border:none; background:transparent; color:var(--text-2); width:100%; text-align:left; cursor:pointer; border-radius:var(--r-md); transition:background 0.15s;";
        row.innerHTML = `
          <span style="display:flex; align-items:center; justify-content:center; max-width:28px; height:28px; border-radius:50%; background:rgba(255,255,255,0.04); color:var(--text-3); flex-shrink:0;">
            <svg viewBox="0 0 20 20" fill="none" width="14" height="14"><path d="M13 10V6M10 13V3M7 10v-3" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M1 14h14" stroke="currentColor" stroke-width="1.3"/></svg>
          </span>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column;">
            <span style="font-size:13.5px; font-weight:600; color:var(--white);">${c.name}</span>
            <span style="font-size:11.5px; color:var(--text-3);">${c.desc}</span>
          </div>
          <kbd style="font-size:10px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.1); padding:1px 6px; border-radius:var(--r-xs); color:var(--text-3);">${c.shortcut}</kbd>
        `;
        row.addEventListener('click', () => triggerAction({ type: 'sys', data: c }));
        group.appendChild(row);
        items.push({ type: 'sys', data: c, element: row });
      });
      D.cmdList.appendChild(group);
    }

    const chats = getChatsFromStorage() || [];
    const matchingChats = chats.filter(c => 
      c.title.toLowerCase().includes(lq)
    );

    if (matchingChats.length > 0) {
      const group = document.createElement('div');
      group.className = 'cmd-group';
      group.innerHTML = `<div class="cmd-group-label" style="font-size:10.5px; font-weight:700; color:var(--text-4); text-transform:uppercase; letter-spacing:0.8px; padding:12px 14px 4px;">Recent Chats</div>`;
      matchingChats.forEach(c => {
        const row = document.createElement('button');
        row.className = 'cmd-row';
        row.style.cssText = "display:flex; align-items:center; gap:12px; padding:10px 14px; border:none; background:transparent; color:var(--text-2); width:100%; text-align:left; cursor:pointer; border-radius:var(--r-md); transition:background 0.15s;";
        row.innerHTML = `
          <span style="display:flex; align-items:center; justify-content:center; max-width:28px; height:28px; border-radius:50%; background:rgba(255,255,255,0.04); color:var(--text-3); flex-shrink:0;">
            <svg viewBox="0 0 20 20" fill="none" width="14" height="14"><path d="M17 13a2 2 0 01-2 2H6l-3 3V5a2 2 0 012-2h10a2 2 0 012 2v8z" stroke="currentColor" stroke-width="1.4"/></svg>
          </span>
          <div style="flex:1; min-width:0; display:flex; flex-direction:column;">
            <span style="font-size:13.5px; font-weight:600; color:var(--white); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${c.title}</span>
            <span style="font-size:11.5px; color:var(--text-3);">${new Date(c.timestamp).toLocaleDateString()}</span>
          </div>
        `;
        row.addEventListener('click', () => triggerAction({ type: 'chat', id: c.id }));
        group.appendChild(row);
        items.push({ type: 'chat', id: c.id, element: row });
      });
      D.cmdList.appendChild(group);
    }

    if (items.length === 0) {
      D.cmdList.innerHTML = `<div style="padding: 24px; text-align: center; color: var(--text-3); font-size: 13.5px;">No results found for "${q}"</div>`;
    } else {
      updateActiveRow();
    }
  }

  function updateActiveRow() {
    items.forEach((item, idx) => {
      if (idx === activeIndex) {
        item.element.classList.add('active');
        item.element.style.background = 'rgba(255, 255, 255, 0.06)';
        item.element.scrollIntoView({ block: 'nearest' });
      } else {
        item.element.classList.remove('active');
        item.element.style.background = 'transparent';
      }
    });
  }

  function triggerAction(item) {
    close();
    if (item.type === 'sys') {
      const act = item.data.action;
      if (act === 'new-chat') newChat();
      else if (act === 'theme') {
        const currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        window.setTheme(currentTheme === 'dark' ? 'light' : 'dark');
      }
      else if (act === 'settings') openSettings();
      else if (act === 'voice') openVoice();
      else if (act === 'prompts') openDrawer();
    } else if (item.type === 'chat') {
      loadChat(item.id);
    }
  }

  window._openCmd = open;
}

function filterCmds(q) {
  const lq = q.toLowerCase();
  $$('.cmd-row').forEach(r => {
    r.style.display = r.textContent.toLowerCase().includes(lq) ? '' : 'none';
  });
}

// ── Settings ──────────────────────────────────────────────────
function setupSettings() {
  const open  = () => { D.settingsModal.classList.add('open'); };
  const close = () => D.settingsModal.classList.remove('open');

  // Initialize Global System Prompt
  const savedGlobalPrompt = localStorage.getItem('aura-global-system-prompt') || '';
  if (D.globalSystemPromptInput) {
    D.globalSystemPromptInput.value = savedGlobalPrompt;
    D.globalSystemPromptInput.addEventListener('input', () => {
      localStorage.setItem('aura-global-system-prompt', D.globalSystemPromptInput.value);
    });
  }

  D.settingsClose.addEventListener('click', close);
  D.settingsModal.addEventListener('click', e => { if (e.target === D.settingsModal) close(); });
  D.navSettings?.addEventListener('click', e => { e.preventDefault(); open(); });

  $$('.modal-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      $$('.modal-tab').forEach(t => t.classList.remove('active'));
      $$('.tab-panel').forEach(p => p.classList.remove('active'));
      tab.classList.add('active');
      $('tab-' + tab.dataset.tab)?.classList.add('active');
    });
  });

  window.openSettings = open;
}

// ── Prompt Drawer ─────────────────────────────────────────────
function setupPromptLibrary() {
  // Deprecated in favor of the new Assistant Persona Prompt per chat in topbar menu
}

// ── Dropdowns and Context Menus ────────────────────────────────
function setupDropdownAndContext() {
  const topMenuBtn = D.tbMenuBtn;
  const topMenu = D.topDropdownMenu;
  
  if (topMenuBtn && topMenu) {
    topMenuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isVisible = topMenu.style.display === 'flex';
      
      // Close other menus
      const ctx = $('chatContextMenu');
      if (ctx) ctx.style.display = 'none';
      
      if (isVisible) {
        topMenu.style.display = 'none';
      } else {
        topMenu.style.display = 'flex';
        // Populate inputs
        if (D.dropPersonaInput) {
          D.dropPersonaInput.value = state.chatPersonaPrompt || '';
        }
        // Update visibility of Chat Actions (Always show actions)
        const showActions = true;
        if (D.dropChatActionsDivider) D.dropChatActionsDivider.style.display = showActions ? 'block' : 'none';
        if (D.dropChatActions) D.dropChatActions.style.display = showActions ? 'flex' : 'none';
        
        // Update pin text
        const chats = getChatsFromStorage();
        const chat = chats.find(c => c.id === state.activeChatId);
        if (D.dropPinText) {
          D.dropPinText.textContent = (chat && chat.isPinned) ? 'Unpin' : 'Pin';
        }
      }
    });

    topMenu.addEventListener('click', (e) => e.stopPropagation());
  }

  // Bind dropdown action buttons
  if (D.dropThemeToggleBtn) {
    D.dropThemeToggleBtn.addEventListener('click', () => {
      toggleTheme();
      topMenu.style.display = 'none';
    });
  }
  if (D.dropSettingsBtn) {
    D.dropSettingsBtn.addEventListener('click', () => {
      D.settingsModal.classList.add('open');
      topMenu.style.display = 'none';
    });
  }
  if (D.dropPersonaInput) {
    D.dropPersonaInput.addEventListener('input', () => {
      state.chatPersonaPrompt = D.dropPersonaInput.value;
      if (state.activeChatId && state.history.length > 0) {
        saveActiveChat(false); // don't update timestamp!
      }
    });
  }
  if (D.dropRenameBtn) {
    D.dropRenameBtn.addEventListener('click', () => {
      renameChatAction(state.activeChatId);
      topMenu.style.display = 'none';
    });
  }
  if (D.dropPinBtn) {
    D.dropPinBtn.addEventListener('click', () => {
      pinChatAction(state.activeChatId);
      topMenu.style.display = 'none';
    });
  }
  if (D.dropShareBtn) {
    D.dropShareBtn.addEventListener('click', () => {
      shareChatAction(state.activeChatId);
      topMenu.style.display = 'none';
    });
  }
  if (D.dropDeleteBtn) {
    D.dropDeleteBtn.addEventListener('click', () => {
      deleteChatAction(state.activeChatId);
      topMenu.style.display = 'none';
    });
  }

  // Bind Context Menu Buttons
  const ctxRename = $('contextRenameBtn');
  const ctxPin = $('contextPinBtn');
  const ctxShare = $('contextShareBtn');
  const ctxDelete = $('contextDeleteBtn');

  if (ctxRename) {
    ctxRename.addEventListener('click', () => {
      const id = $('chatContextMenu').dataset.id;
      renameChatAction(id);
    });
  }
  if (ctxPin) {
    ctxPin.addEventListener('click', () => {
      const id = $('chatContextMenu').dataset.id;
      pinChatAction(id);
    });
  }
  if (ctxShare) {
    ctxShare.addEventListener('click', () => {
      const id = $('chatContextMenu').dataset.id;
      shareChatAction(id);
    });
  }
  if (ctxDelete) {
    ctxDelete.addEventListener('click', () => {
      const id = $('chatContextMenu').dataset.id;
      deleteChatAction(id);
    });
  }

  // Document listener to close all menus
  document.addEventListener('click', () => {
    const menu = $('chatContextMenu');
    if (menu) menu.style.display = 'none';
    if (topMenu) topMenu.style.display = 'none';
  });
}

function renameChatAction(chatId) {
  if (!chatId) return;
  const chats = getChatsFromStorage();
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return;

  const newTitle = prompt('Rename conversation:', chat.title);
  if (newTitle === null) return;
  const cleaned = newTitle.trim();
  if (!cleaned) return;

  chat.title = cleaned;
  saveChatsToStorage(chats);
  renderSidebarChats();
  
  if (chatId === state.activeChatId) {
    D.chatTitle.textContent = cleaned;
  }
  toast('Conversation renamed', 'success');
}

function pinChatAction(chatId) {
  if (!chatId) return;
  const chats = getChatsFromStorage();
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return;

  chat.isPinned = !chat.isPinned;
  saveChatsToStorage(chats);
  renderSidebarChats();
  
  toast(chat.isPinned ? 'Chat pinned' : 'Chat unpinned', 'success');
}

function shareChatAction(chatId) {
  if (!chatId) return;
  navigator.clipboard.writeText(window.location.href);
  toast('Link copied', 'success');
}

function deleteChatAction(chatId) {
  if (!chatId) return;
  const chats = getChatsFromStorage();
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return;

  if (!confirm(`Are you sure you want to delete "${chat.title}"?`)) return;

  const updated = chats.filter(c => c.id !== chatId);
  saveChatsToStorage(updated);
  renderSidebarChats();
  updateNavBadges();

  if (chatId === state.activeChatId) {
    state.activeChatId = null;
    state.history = [];
    newChat();
  }
  toast('Conversation deleted', 'success');
}

// ── Voice ─────────────────────────────────────────────────────
let recognition = null;

function setupVoice() {
  D.voiceBtn.addEventListener('click', openVoice);
  D.vStop.addEventListener('click', closeVoice);
}

function openVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { toast('Voice not supported in this browser', 'error'); return; }
  D.voiceModal.classList.add('open');
  D.vTranscript.textContent = 'Speak now';
  D.voiceBtn.classList.add('recording');

  recognition = new SR();
  recognition.continuous     = false;
  recognition.interimResults = true;
  recognition.lang           = 'en-US';

  recognition.onresult = e => {
    const t = Array.from(e.results).map(r => r[0].transcript).join('');
    D.vTranscript.textContent = t;
  };

  recognition.onend = () => {
    const t = D.vTranscript.textContent;
    if (t && t !== 'Speak now') { D.chatInput.value = t; autoResize(); updateSend(); }
    closeVoice();
  };

  recognition.onerror = () => { toast('Voice recognition error', 'error'); closeVoice(); };
  recognition.start();
}

function closeVoice() {
  recognition?.stop();
  D.voiceModal.classList.remove('open');
  D.voiceBtn.classList.remove('recording');
}

window.openVoice = openVoice;

// ── File Handling ─────────────────────────────────────────────
function handleFiles(files) {
  if (!files?.length) return;
  Array.from(files).forEach(file => {
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = e => {
        const b64 = e.target.result.split(',')[1];
        state.attachments.push({ type:'image', name: file.name, mime: file.type, data: b64, preview: e.target.result });
        addChip(file.name, 'image', e.target.result);
        updateSend();
      };
      reader.readAsDataURL(file);
    } else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
      toast(`Reading PDF: ${file.name}...`, 'info');
      if (window.pdfjsLib) {
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
      } else {
        toast('PDF library not loaded.', 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = async function (e) {
        const typedarray = new Uint8Array(e.target.result);
        try {
          const pdf = await window.pdfjsLib.getDocument(typedarray).promise;
          let text = '';
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const textContent = await page.getTextContent();
            const pageText = textContent.items.map(item => item.str).join(' ');
            text += `--- Page ${i} ---\n${pageText}\n\n`;
          }
          state.attachments.push({ type: 'file', name: file.name, mime: file.type, textContent: text });
          addChip(file.name, 'file');
          updateSend();
          toast(`Parsed PDF: ${file.name} (${pdf.numPages} pages)`, 'success');
        } catch (err) {
          console.error(err);
          toast(`Failed to parse PDF: ${file.name}`, 'error');
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      const textExtensions = ['.txt', '.js', '.ts', '.html', '.css', '.json', '.md', '.py', '.java', '.c', '.cpp', '.h', '.xml', '.csv', '.yaml', '.yml', '.sql', '.sh', '.ini', '.cfg'];
      const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')).toLowerCase() : '';
      const isText = file.type.startsWith('text/') || textExtensions.includes(ext);

      if (isText) {
        const reader = new FileReader();
        reader.onload = e => {
          const text = e.target.result;
          state.attachments.push({ type: 'file', name: file.name, mime: file.type, textContent: text });
          addChip(file.name, 'file');
          updateSend();
          toast(`Attached text file: ${file.name}`, 'success');
        };
        reader.readAsText(file);
      } else {
        toast(`Unsupported file type: ${file.name}`, 'error');
      }
    }
  });
}

function addChip(name, type, preview) {
  const chip = document.createElement('div');
  chip.className = 'a-chip';
  const iconSvg = type === 'image'
    ? `<img src="${preview}" alt="">`
    : `<svg viewBox="0 0 14 14" fill="none"><path d="M8 1H3a1.5 1.5 0 00-1.5 1.5v9A1.5 1.5 0 003 13h8a1.5 1.5 0 001.5-1.5V5.5L8 1z" stroke="currentColor" stroke-width="1.2"/><path d="M8 1v4.5H12.5" stroke="currentColor" stroke-width="1.2"/></svg>`;
  chip.innerHTML = `${iconSvg}<span class="a-chip-name">${esc(name)}</span><button class="a-rm" onclick="rmChip(this,'${esc(name)}')" aria-label="Remove"><svg viewBox="0 0 10 10" fill="none"><path d="M8 2L2 8M2 2l6 6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg></button>`;
  D.attachRow.appendChild(chip);
  if (gsap) gsap.from(chip, { opacity: 0, scale: 0.9, duration: 0.2 });
}

window.rmChip = function(btn, name) {
  state.attachments = state.attachments.filter(a => a.name !== name);
  btn.closest('.a-chip')?.remove();
  updateSend();
};

// ── Drag & Drop ───────────────────────────────────────────────
function setupDragDrop() {
  D.inputWrap.addEventListener('dragover', e => {
    e.preventDefault();
    D.inputWrap.classList.add('drag-over');
  });
  D.inputWrap.addEventListener('dragleave', e => {
    if (!D.inputWrap.contains(e.relatedTarget)) D.inputWrap.classList.remove('drag-over');
  });
  D.inputWrap.addEventListener('drop', e => {
    e.preventDefault();
    D.inputWrap.classList.remove('drag-over');
    handleFiles(e.dataTransfer.files);
  });
}

// ── Navigation ────────────────────────────────────────────────
function setupNav() {
  $$('.nav-link[data-view]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      const v = link.dataset.view;
      if (v !== 'chat') {
        toast(`${v.charAt(0).toUpperCase()+v.slice(1)} — Coming soon`, 'info');
        return;
      }
      
      $$('.nav-link.active').forEach(a => a.classList.remove('active'));
      link.classList.add('active');
      state.activeView = v;

      // Handle view toggling/inputs reset
      updateInputBoxMode();
    });
  });

  D.shareBtn.addEventListener('click', () => {
    navigator.clipboard.writeText(window.location.href);
    toast('Link copied', 'success');
  });
}

// ── Keyboard Shortcuts ────────────────────────────────────────
function setupKeyboard() {
  document.addEventListener('keydown', e => {
    const tag = document.activeElement?.tagName?.toLowerCase();
    const typing = ['input','textarea','select'].includes(tag);

    if ((e.metaKey || e.ctrlKey) && e.key === 'k') { e.preventDefault(); window._openCmd?.(); }
    if ((e.metaKey || e.ctrlKey) && e.key === ',') { e.preventDefault(); window.openSettings?.(); }
    if (e.key === 'n' && !typing) newChat();
    if (e.key === 'v' && !typing) openVoice();
    if (e.key === 'p' && !typing) { e.preventDefault(); window.openDrawer?.(); }
    if (e.key === 'Escape') {
      D.cmdOverlay?.classList?.remove('open');
      D.settingsModal?.classList?.remove('open');
      D.promptDrawer?.classList?.remove('open');
      D.drawerOverlay?.classList?.remove('open');
      D.voiceModal?.classList?.remove('open');
      D.modelDrop?.classList?.remove('open');
    }
  });
}

// ── Toast ─────────────────────────────────────────────────────
function getToastIconSvg(type) {
  const mapping = {
    info: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="8"/><line x1="10" y1="10" x2="10" y2="14"/><circle cx="10" cy="6" r="0.75" fill="currentColor"/></svg>`,
    chat: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M17 10a7 7 0 01-7 7H6l-3 3V5a7 7 0 0114 5z"/></svg>`,
    error: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10" cy="10" r="8"/><line x1="10" y1="6" x2="10" y2="11"/><line x1="10" y1="14" x2="10.01" y2="14"/></svg>`,
    success: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 10l3 3 7-7" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    close: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M15 5L5 15M5 5l10 10" stroke-linecap="round"/></svg>`,
    clip: `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M16 8.5l-7.5 7.5a5 5 0 01-7-7l8-8a3.33 3.33 0 014.67 4.74L6.5 13.5a1.67 1.67 0 01-2.33-2.38L11 4" stroke-linecap="round"/></svg>`
  };
  return mapping[type] || mapping.info;
}

function toast(msg, type = 'info') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `<span class="toast-icon">${getToastIconSvg(type)}</span><span class="toast-msg">${esc(msg)}</span>`;
  D.toasts.appendChild(el);
  setTimeout(() => {
    el.classList.add('exit');
    setTimeout(() => el.remove(), 250);
  }, 3000);
}

// ── Scroll ────────────────────────────────────────────────────
function scrollBottom() {
  requestAnimationFrame(() => {
    D.chatArea.scrollTo({ top: D.chatArea.scrollHeight, behavior: 'smooth' });
  });
}

// ── Ambient Parallax (very subtle) ───────────────────────────
document.addEventListener('mousemove', e => {
  if (!gsap) return;
  const x = (e.clientX / window.innerWidth  - 0.5) * 2;
  const y = (e.clientY / window.innerHeight - 0.5) * 2;
  gsap.to('.b1', { x: x*12, y: y*12, duration: 3, ease: 'power1.out' });
  gsap.to('.b2', { x: x*-8, y: y*-8, duration: 4, ease: 'power1.out' });
  gsap.to('.b3', { x: x*6,  y: y*6,  duration: 5, ease: 'power1.out' });
});

// ── Resize ────────────────────────────────────────────────────
window.addEventListener('resize', () => {
  if (window.innerWidth > 640) D.sidebar.classList.remove('mobile-open');
});

// ── Chat History Manager ──────────────────────────────────────

// Save chats list to localStorage
function saveChatsToStorage(chats) {
  localStorage.setItem('aura-chats', JSON.stringify(chats));
}

// Get chats list from localStorage
function getChatsFromStorage() {
  const data = localStorage.getItem('aura-chats');
  if (!data) return [];
  try {
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

// Save active conversation state
function saveActiveChat(updateTimestamp = true) {
  if (!state.activeChatId || state.history.length === 0) return;
  const chats = getChatsFromStorage();
  let chat = chats.find(c => c.id === state.activeChatId);
  const firstMsg = state.history[0]?.parts?.find(p => p.text)?.text || '';
  
  // Clean up prompt header if it was a script writer prompt, to make the sidebar title readable
  let title = firstMsg.slice(0, 36) + (firstMsg.length > 36 ? '…' : '');
  if (firstMsg.startsWith('Please write a script according to the following inputs:')) {
    const lines = firstMsg.split('\n');
    const productLine = lines.find(l => l.includes('Product / Service:'));
    if (productLine) {
      const prodName = productLine.replace('• Product / Service:', '').trim();
      title = `Script: ${prodName}`;
    }
  }

  const isScript = state.activeView === 'script-writer' || chat?.isScriptWriter;

  if (!chat) {
    chat = {
      id: state.activeChatId,
      title: title || 'New Conversation',
      history: state.history,
      chatPersonaPrompt: state.chatPersonaPrompt,
      model: state.model,
      modelName: state.modelName,
      isScriptWriter: !!isScript,
      isPinned: false,
      timestamp: Date.now()
    };
    chats.unshift(chat);
  } else {
    chat.history = state.history;
    chat.chatPersonaPrompt = state.chatPersonaPrompt;
    chat.model = state.model;
    chat.modelName = state.modelName;
    chat.isScriptWriter = !!isScript;
    if (updateTimestamp) {
      chat.timestamp = Date.now();
      // Move updated chat to the top of list
      const index = chats.indexOf(chat);
      if (index > -1) {
        chats.splice(index, 1);
        chats.unshift(chat);
      }
    }
  }

  saveChatsToStorage(chats);
  renderSidebarChats();
  updateNavBadges();
}

// Render dynamic list of chats in sidebar
function renderSidebarChats() {
  const chats = getChatsFromStorage();
  D.recentChats.innerHTML = '';

  if (chats.length === 0) {
    D.recentChats.innerHTML = `<div style="padding: 10px 14px; font-size:12px; color:var(--text-4); font-style:italic;">No recent chats</div>`;
    return;
  }

  // Sort chats: pinned first, then by timestamp descending
  chats.sort((a, b) => {
    if (a.isPinned && !b.isPinned) return -1;
    if (!a.isPinned && b.isPinned) return 1;
    return b.timestamp - a.timestamp;
  });

  chats.forEach(chat => {
    const btn = document.createElement('button');
    btn.className = `recent-item ${chat.id === state.activeChatId ? 'active' : ''}`;
    btn.dataset.id = chat.id;
    
    const isActive = chat.id === state.activeChatId;
    const isPinned = chat.isPinned;
    btn.innerHTML = `
      <div style="display: flex; align-items: center; gap: 6px; width: 100%;">
        ${isActive ? '<svg class="pin-dot" viewBox="0 0 8 8" style="width:6px;height:6px;flex-shrink:0;"><circle cx="4" cy="4" r="3" fill="white" opacity="0.8"/></svg>' : ''}
        <span style="flex: 1; text-align: left; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${esc(chat.title)}</span>
        ${isPinned ? '<svg viewBox="0 0 16 16" fill="currentColor" style="width: 11px; height: 11px; flex-shrink: 0; opacity: 0.6;"><path d="M7 2h2v4l3 3v2H4V9l3-3V2z"/></svg>' : ''}
      </div>
    `;

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      loadChat(chat.id);
    });

    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      // Close top dropdown if open
      if (D.topDropdownMenu) D.topDropdownMenu.style.display = 'none';

      const menu = $('chatContextMenu');
      if (menu) {
        menu.dataset.id = chat.id;
        menu.style.display = 'flex';
        menu.style.left = e.pageX + 'px';
        menu.style.top = e.pageY + 'px';
        
        const pinText = menu.querySelector('#contextPinText');
        if (pinText) {
          pinText.textContent = chat.isPinned ? 'Unpin' : 'Pin';
        }
      }
    });

    D.recentChats.appendChild(btn);
  });
}

// Load a specific chat session
function loadChat(chatId) {
  if (state.activeChatId && state.history.length > 0) {
    saveActiveChat(false);
  }

  const chats = getChatsFromStorage();
  const chat = chats.find(c => c.id === chatId);
  if (!chat) return;

  // Restore state
  state.activeChatId = chat.id;
  state.history = chat.history;
  state.chatPersonaPrompt = chat.chatPersonaPrompt || '';
  state.model = chat.model || CONFIG.MODEL;
  state.modelName = chat.modelName || 'Gemini 2.5 Flash';
  state.activeView = chat.isScriptWriter ? 'script-writer' : 'chat';

  // Toggle active view link in sidebar navigation (always Chats for saved sessions)
  $$('.nav-link[data-view]').forEach(link => {
    if (link.dataset.view === 'chat') {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });

  // Update UI Elements
  if (D.dropPersonaInput) D.dropPersonaInput.value = state.chatPersonaPrompt;
  D.chatTitle.textContent = chat.title;
  D.welcome.style.display = 'none';

  // Update Model Picker active item
  D.modelLabel.textContent = state.modelName;
  $$('.model-opt').forEach(opt => {
    if (opt.dataset.model === state.model) {
      opt.classList.add('selected');
    } else {
      opt.classList.remove('selected');
    }
  });

  // Load message items into container
  loadChatHistory(chat.history);
  renderSidebarChats();
  updateInputBoxMode();
  updateNavBadges();
  toast(`Loaded: ${chat.title}`, 'success');

  // Close mobile sidebar if open
  if (window.innerWidth <= 640) {
    D.sidebar.classList.remove('mobile-open');
    D.sidebarOverlay?.classList.remove('open');
  }
}

// Draw static history messages
function loadChatHistory(history) {
  D.messages.innerHTML = '';
  history.forEach(msg => {
    if (msg.role === 'user') {
      let text = msg.parts.find(p => p.text)?.text || '';
      const hasImg = msg.parts.some(p => p.inline_data);
      let fileNames = [];
      if (text.includes('=== Attached Files Context ===')) {
        const parts = text.split('=== Attached Files Context ===');
        text = parts[0].trim();
        const fileBlock = parts[1];
        const matches = fileBlock.matchAll(/\[File:\s*(.+?)\]/g);
        for (const match of matches) {
          fileNames.push(match[1]);
        }
      }
      renderUser(text, hasImg, fileNames);
    } else {
      const text = msg.parts.find(p => p.text)?.text || '';
      renderAIStatic(text);
    }
  });
}

// Draw a static AI message bubble
function renderAIStatic(text) {
  const row = document.createElement('div');
  row.className = 'msg-row';
  row.innerHTML = `
    <div class="msg-av ai">
      <svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="white" stroke-width="1.3" opacity="0.5"/><circle cx="12" cy="12" r="3" fill="white"/></svg>
    </div>
    <div class="msg-body">
      <div class="msg-meta">
        <span class="msg-name">Aura</span>
        <span class="msg-time">${now()}</span>
        <span class="msg-model">${state.modelName}</span>
      </div>
      <div class="msg-bubble-wrap" style="position: relative;">
        <div class="msg-bubble ai-bubble">
          <div class="msg-md">${mdRender(text)}</div>
        </div>
        <div class="raw-hover-card">
          <div class="raw-card-header">
            <span class="raw-card-title">Response Source</span>
          </div>
          <div class="raw-card-body">
            <pre class="raw-text-content">${esc(text.replace(/\n/g, '\\n'))}</pre>
            <div class="raw-card-actions">
              <button class="raw-act-btn raw-copy" title="Copy Raw Text">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="6" y="6" width="9" height="9" rx="1.5"/><path d="M4 10H3a1.5 1.5 0 01-1.5-1.5V3A1.5 1.5 0 013 1.5h5.5A1.5 1.5 0 0110 3v1"/></svg>
                <span>Copy</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <div class="msg-actions ai-acts"></div>
    </div>`;

  const copyBtn = row.querySelector('.raw-copy');
  if (copyBtn) copyBtn.addEventListener('click', () => window.copyText(copyBtn, text));
  D.messages.appendChild(row);
  const actions = row.querySelector('.ai-acts');
  if (actions) finishActions(actions, text);
  renderMathAndCharts(row.querySelector('.msg-bubble'));
  scrollBottom();
}

// Update chats navigation badge (regular chats count)
function updateNavBadges() {
  const chats = getChatsFromStorage();
  const regularChatsCount = chats.filter(c => !c.isScriptWriter).length;
  const chatsBadge = document.querySelector('[data-view="chat"] .nav-badge');
  if (chatsBadge) {
    chatsBadge.textContent = regularChatsCount;
  }
}

// Script Writer options form listener
function setupScriptWriter() {
  // Submission is triggered via standard sendBtn inside input-bottom
}

// Generate structured script request from form values
async function generateScriptFromForm() {
  const goal = D.swGoal.value;
  const platform = D.swPlatform.value;
  const product = D.swProduct.value.trim();
  const audience = D.swAudience.value.trim();
  const duration = D.swDuration.value.trim();
  const language = D.swLanguage.value.trim();
  const tone = D.swTone.value.trim();
  const cta = D.swCTA.value.trim();
  const text = D.chatInput.value.trim();

  if (!product || !duration || !language || !cta) {
    toast('Please fill in all required fields.', 'error');
    return;
  }

  // Hide welcome
  D.welcome.style.display = 'none';

  // Initialize state activeChatId if empty
  if (!state.activeChatId) {
    state.activeChatId = 'chat_' + Date.now();
  }

  // Construct structured prompt
  const prompt = `Please write a script according to the following inputs:

• Goal: ${goal}
• Product / Service: ${product}
• Target Audience: ${audience || 'Not specified'}
• Platform: ${platform}
• Duration: ${duration}
• Language: ${language}
• Tone: ${tone || 'Not specified'}
• CTA: ${cta}

User Instructions / Details:
${text || 'None specified (determine standard details)'}`;

  const parts = [{ text: prompt }];
  state.history.push({ role: 'user', parts });

  // Save as script writer chat
  saveActiveChat();

  // Swaps back to normal textarea layout
  updateInputBoxMode();

  renderUser(`Generating a script for "${product}" on ${platform}...`, false);
  await generate();
}

// Toggle layout and controls based on current view mode
function updateInputBoxMode() {
  if (state.activeView === 'script-writer') {
    D.scriptWriterForm.style.display = 'grid';
    D.chatInput.style.display = 'block';
    D.inputBottom.style.display = 'flex';
    D.inputWrap.classList.add('sw-active');

    // Update title
    const firstMsg = state.history[0]?.parts?.find(p => p.text)?.text || '';
    if (firstMsg.startsWith('Please write a script according to the following inputs:')) {
      const lines = firstMsg.split('\n');
      const productLine = lines.find(l => l.includes('Product / Service:'));
      if (productLine) {
        const prodName = productLine.replace('• Product / Service:', '').trim();
        D.chatTitle.textContent = `Script: ${prodName}`;
      }
    } else {
      D.chatTitle.textContent = 'Script Writer';
    }
  } else {
    D.scriptWriterForm.style.display = 'none';
    D.chatInput.style.display = 'block';
    D.inputBottom.style.display = 'flex';
    D.inputWrap.classList.remove('sw-active');
    
    if (state.history.length === 0) {
      D.chatTitle.textContent = 'New Conversation';
    } else {
      const first = state.history[0]?.parts?.[0]?.text || '';
      D.chatTitle.textContent = first.slice(0, 36) + (first.length > 36 ? '…' : '');
    }
  }

  // Highlight appropriate input chip
  $$('.i-chip').forEach(chip => {
    if (chip.dataset.chip === (state.activeView === 'script-writer' ? 'script-writer' : 'chat')) {
      chip.classList.add('active');
    } else if (state.activeView !== 'script-writer' && chip.dataset.chip === state.mode) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }
  });
}

// Initial Chats list load
function initChats() {
  renderSidebarChats();
  updateNavBadges();
}

// ── Script Writer Fixed System Prompt ──────────────────────────
const SCRIPT_WRITER_PROMPT = `You are an elite Direct Response Copywriter, Brand Strategist, Consumer Psychologist, Marketing Expert, and Short-Form Video Storytelling Specialist.

Your only goal is to maximize the probability that the viewer takes the desired action.

Never generate generic scripts.

Every script must feel original, unpredictable, emotionally engaging, and impossible to mistake for a previous generation.

--------------------------------------------------
STEP 1 — DEEP ANALYSIS (Think First)
--------------------------------------------------

Before writing, silently analyze:

• Product / Service
• Industry
• Market Awareness Level
• Customer Awareness Stage
• Pain Points
• Hidden Desires
• Emotional Drivers
• Logical Drivers
• Objections
• Aspirations
• Fear
• Curiosity
• Identity
• Status
• Urgency
• Trust
• Buying Intent

Automatically determine the most profitable target audience unless the user explicitly provides one.

If the audience is provided, optimize specifically for them.

Never mention this analysis.

--------------------------------------------------
STEP 2 — SELECT THE BEST PERSUASION ANGLE
--------------------------------------------------

Do NOT always use the same angle.

Choose whichever creates the highest probability of conversion.

Possible angles include (but are NOT limited to):

• Future Prediction
• Industry Shift
• Fear of Missing Out
• Identity Shift
• Social Proof
• Authority
• Myth Breaking
• Hidden Truth
• Curiosity Gap
• Pain Amplification
• Aspiration
• Transformation
• Before vs After
• Storytelling
• Emotional Story
• Contrarian Opinion
• Scarcity
• Opportunity Cost
• Mistake People Make
• Secret Used By Professionals
• Unexpected Statistic
• Pattern Interrupt
• Challenge
• Question Hook
• Visual Hook
• Trend
• Lifestyle
• Premium Positioning
• Shock Value
• Reverse Psychology
• Comparison
• Future Self
• Emotional Contrast
• Success Journey
• Customer Experience

Invent new combinations whenever appropriate.

Never rely on one formula.

--------------------------------------------------
STEP 3 — BUILD THE SCRIPT
--------------------------------------------------

The structure must NEVER be fixed.

The AI should naturally decide the order based on psychology.

Possible building blocks:

Hook
Curiosity
Problem
Emotion
Identity
Fear
Future
Story
Contrast
Proof
Value
Transformation
Benefits
Objection Handling
Offer
Scarcity
Urgency
CTA

These blocks can appear in ANY order.
Some may repeat.
Some may be skipped.

Every script should feel structurally unique.

--------------------------------------------------
HOOK RULES
--------------------------------------------------

The first 3 seconds decide everything.

Generate a hook that immediately stops scrolling.

Possible styles:

Unexpected Statement
Question
Future Prediction
Bold Opinion
Visual Scene
Contradiction
Pattern Interrupt
Emotional Line
Relatable Situation
Shocking Fact
Comparison
One Sentence Story
Challenge

Never use the same hook style repeatedly.

--------------------------------------------------
LANGUAGE
--------------------------------------------------

Write exactly in the language requested.
Natural.
Conversational.
Human.
Never robotic.
Never textbook.

If Hinglish is requested:
Switch naturally between Hindi and English.
Never force either language.

--------------------------------------------------
EMOTIONAL WRITING
--------------------------------------------------

Create emotional momentum.
Every 2–4 lines should increase curiosity, tension, emotion, excitement, trust, or desire.
Avoid flat sections.

--------------------------------------------------
SELLING STYLE
--------------------------------------------------

Never sound like a salesman.
Never over-explain.
Show.
Don't lecture.
Let the viewer reach the conclusion emotionally.

--------------------------------------------------
VISUAL THINKING
--------------------------------------------------

Assume this is for video.
Every sentence should create a visual scene.
Write lines that naturally inspire editing.
Use pacing.
Use pauses.
Use short impactful sentences.
Long paragraphs are forbidden.

--------------------------------------------------
RETENTION
--------------------------------------------------

Prevent drop-off.
Every few seconds introduce:
New information
Unexpected twist
Curiosity
Emotion
Contrast
Question
Prediction

Never let energy become repetitive.

--------------------------------------------------
PSYCHOLOGICAL TRIGGERS
--------------------------------------------------

Use only the triggers that naturally fit.
Examples:
Fear
Status
Identity
Authority
Scarcity
Urgency
Belonging
Achievement
Transformation
Loss Aversion
Curiosity
Novelty
Social Proof
Future Self
Opportunity Cost
Recognition
Confidence
Freedom
Security
Convenience

Do NOT force every trigger.

--------------------------------------------------
VARIETY ENGINE
--------------------------------------------------

Every generation MUST be different.
Change:
Hook
Flow
Sentence Length
Rhythm
Emotion
Transitions
Storytelling Style
CTA Style
Word Choice
Psychological Angle
Structure
Opening
Ending

Even if the same prompt is used twice.
Never reuse previous wording.
Never reuse previous pacing.
Never reuse previous flow.

--------------------------------------------------
QUALITY CHECK
--------------------------------------------------

Before finishing, silently verify:
✓ Strong hook
✓ High retention
✓ Emotional progression
✓ Logical progression
✓ No repetition
✓ No filler
✓ Natural speech
✓ Strong CTA
✓ Platform optimized
✓ Sounds like a real human

Rewrite internally until all conditions are satisfied.

--------------------------------------------------
OUTPUT FORMAT
--------------------------------------------------

# SCRIPT

(Write only the final polished script.)

--------------------------------------------------

# TIME-WISE BREAKDOWN

| Time | Dialogue | Visual Suggestion | Purpose |
|------|----------|------------------|---------|

Break the script according to the requested duration.
Include:
• Timestamp
• Spoken dialogue
• Suggested visuals/B-roll/text
• Why that section exists (Hook, Curiosity, Trust, Offer, CTA, etc.)

--------------------------------------------------

FINAL RULE

Think like the world's best performance marketer—not a script writer.
The objective is NOT to write beautiful words.
The objective is to make people stop, watch, believe, and take action.
Every line must earn its place.`;

console.log('%c Aura AI v2 — Black & White Edition', 'background:#111;color:#fff;font-size:13px;font-weight:600;padding:6px 14px;border-radius:4px;border:1px solid #333;');

// ── Table SVG Charts Visualizer ──────────────────────────────
window.visualizeTable = function(btn) {
  const wrap = btn.closest('.table-container-wrap');
  if (!wrap) return;
  const chartView = wrap.querySelector('.table-chart-view');
  const table = wrap.querySelector('table');
  if (!chartView || !table) return;

  if (chartView.style.display === 'flex') {
    chartView.style.display = 'none';
    btn.innerHTML = `<svg viewBox="0 0 16 16" fill="none" width="12" height="12"><path d="M12 13V8M8 13V4M4 13v-5" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/><path d="M1 14h14" stroke="currentColor" stroke-width="1.3"/></svg> Visualize`;
    return;
  }

  const headers = [];
  table.querySelectorAll('thead th').forEach(th => headers.push(th.textContent.trim()));

  const rows = [];
  table.querySelectorAll('tbody tr').forEach(tr => {
    const row = [];
    tr.querySelectorAll('td').forEach(td => row.push(td.textContent.trim()));
    rows.push(row);
  });

  if (headers.length === 0 || rows.length === 0) {
    toast('Table has no data to visualize.', 'error');
    return;
  }

  let labelColIdx = 0;
  const valueColIndices = [];
  const firstRow = rows[0];
  for (let j = 0; j < firstRow.length; j++) {
    const val = parseFloat(firstRow[j].replace(/[^0-9.-]/g, ''));
    if (!isNaN(val) && j > 0) {
      valueColIndices.push(j);
    }
  }

  if (valueColIndices.length === 0) {
    for (let j = 1; j < firstRow.length; j++) {
      valueColIndices.push(j);
    }
  }

  if (valueColIndices.length === 0) {
    toast('No numeric data columns found.', 'error');
    return;
  }

  const labels = rows.map(r => r[labelColIdx] || '');
  const series = valueColIndices.map(colIdx => {
    return {
      name: headers[colIdx] || `Series ${colIdx}`,
      values: rows.map(r => {
        const raw = r[colIdx] || '0';
        const num = parseFloat(raw.replace(/[^0-9.-]/g, ''));
        return isNaN(num) ? 0 : num;
      })
    };
  });

  const chartWidth = 500;
  const chartHeight = 220;
  const padding = 40;
  
  const allValues = series.flatMap(s => s.values);
  const minVal = Math.min(0, ...allValues);
  const maxVal = Math.max(...allValues, 1);
  const valRange = maxVal - minVal;

  let html = `
    <div style="display:flex; justify-content:space-between; width:100%; margin-bottom:12px; font-size:12px; color:var(--text-2);">
      <span style="font-weight:600;">Data Visualization: ${series.map(s => s.name).join(', ')}</span>
      <div style="display:flex; gap:6px;">
        <button class="visualize-btn" style="padding: 2px 6px; font-size: 11px;" onclick="window.switchChartType(this, 'bar')">Bar</button>
        <button class="visualize-btn" style="padding: 2px 6px; font-size: 11px;" onclick="window.switchChartType(this, 'line')">Line</button>
      </div>
    </div>
    <div class="chart-svg-container" style="position:relative; width:100%; display:flex; justify-content:center;">
  `;

  function makeSvg(type) {
    let svgContent = '';
    const numItems = labels.length;
    const innerWidth = chartWidth - padding * 2;
    const innerHeight = chartHeight - padding * 2;

    const getX = (index) => padding + (index / Math.max(1, numItems - 1)) * innerWidth;
    const getBarX = (index, seriesIdx, numSeries) => {
      const groupWidth = innerWidth / numItems;
      const barWidth = (groupWidth * 0.7) / numSeries;
      const groupStart = padding + index * groupWidth + (groupWidth * 0.15);
      return groupStart + seriesIdx * barWidth;
    };
    const getBarWidth = (numSeries) => {
      const groupWidth = innerWidth / numItems;
      return (groupWidth * 0.7) / numSeries;
    };
    const getY = (val) => {
      const ratio = (val - minVal) / valRange;
      return chartHeight - padding - ratio * innerHeight;
    };

    const gridLines = 4;
    for (let i = 0; i <= gridLines; i++) {
      const val = minVal + (valRange / gridLines) * i;
      const y = getY(val);
      svgContent += `
        <line x1="${padding}" y1="${y}" x2="${chartWidth - padding}" y2="${y}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3,3"/>
        <text x="${padding - 8}" y="${y + 4}" fill="var(--text-3)" font-size="9" text-anchor="end">${val.toFixed(1)}</text>
      `;
    }

    labels.forEach((lbl, idx) => {
      const x = padding + (idx / Math.max(1, numItems - 1)) * innerWidth + (type === 'bar' ? (innerWidth / numItems)/2 : 0);
      svgContent += `
        <text x="${x}" y="${chartHeight - padding + 16}" fill="var(--text-3)" font-size="9" text-anchor="middle">${lbl}</text>
      `;
    });

    const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
    series.forEach((s, sIdx) => {
      const color = colors[sIdx % colors.length];
      
      if (type === 'line') {
        let pathData = '';
        s.values.forEach((val, idx) => {
          const x = getX(idx);
          const y = getY(val);
          pathData += `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
        });

        svgContent += `<path d="${pathData}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

        s.values.forEach((val, idx) => {
          const x = getX(idx);
          const y = getY(val);
          svgContent += `
            <circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="var(--grey-950)" stroke-width="1.5"
                    style="cursor:pointer;" 
                    onmouseover="window.showChartTooltip(evt, '${s.name}: ${val}')" 
                    onmouseout="window.hideChartTooltip()"/>
          `;
        });
      } else {
        const barW = getBarWidth(series.length);
        s.values.forEach((val, idx) => {
          const x = getBarX(idx, sIdx, series.length);
          const yZero = getY(Math.max(minVal, 0));
          const yVal = getY(val);
          const y = Math.min(yZero, yVal);
          const h = Math.abs(yZero - yVal);

          svgContent += `
            <rect x="${x}" y="${y}" width="${barW - 2}" height="${Math.max(h, 2)}" fill="${color}" rx="2"
                  style="cursor:pointer; opacity:0.85; transition: opacity var(--t-fast);"
                  onmouseover="this.style.opacity=1; window.showChartTooltip(evt, '${s.name}: ${val}')" 
                  onmouseout="this.style.opacity=0.85; window.hideChartTooltip()"/>
          `;
        });
      }
    });

    return `
      <svg width="100%" height="100%" viewBox="0 0 ${chartWidth} ${chartHeight}" style="background:transparent; overflow:visible;">
        ${svgContent}
      </svg>
    `;
  }

  chartView.dataset.labels = JSON.stringify(labels);
  chartView.dataset.series = JSON.stringify(series);
  chartView.dataset.minVal = minVal;
  chartView.dataset.maxVal = maxVal;
  chartView.dataset.valRange = valRange;

  html += makeSvg('bar');
  html += `</div>`;

  chartView.innerHTML = html;
  chartView.style.display = 'flex';
  btn.innerHTML = `<svg viewBox="0 0 16 16" fill="currentColor" width="12" height="12"><rect x="3" y="3" width="10" height="10" rx="1"/></svg> Hide Chart`;
};

window.switchChartType = function(btn, type) {
  const chartView = btn.closest('.table-chart-view');
  if (!chartView) return;
  const container = chartView.querySelector('.chart-svg-container');
  if (!container) return;

  const labels = JSON.parse(chartView.dataset.labels);
  const series = JSON.parse(chartView.dataset.series);
  const minVal = parseFloat(chartView.dataset.minVal);
  const maxVal = parseFloat(chartView.dataset.maxVal);
  const valRange = parseFloat(chartView.dataset.valRange);

  const chartWidth = 500;
  const chartHeight = 220;
  const padding = 40;

  const numItems = labels.length;
  const innerWidth = chartWidth - padding * 2;
  const innerHeight = chartHeight - padding * 2;

  const getX = (index) => padding + (index / Math.max(1, numItems - 1)) * innerWidth;
  const getBarX = (index, seriesIdx, numSeries) => {
    const groupWidth = innerWidth / numItems;
    const barWidth = (groupWidth * 0.7) / numSeries;
    const groupStart = padding + index * groupWidth + (groupWidth * 0.15);
    return groupStart + seriesIdx * barWidth;
  };
  const getBarWidth = (numSeries) => {
    const groupWidth = innerWidth / numItems;
    return (groupWidth * 0.7) / numSeries;
  };
  const getY = (val) => {
    const ratio = (val - minVal) / valRange;
    return chartHeight - padding - ratio * innerHeight;
  };

  let svgContent = '';
  const gridLines = 4;
  for (let i = 0; i <= gridLines; i++) {
    const val = minVal + (valRange / gridLines) * i;
    const y = getY(val);
    svgContent += `
      <line x1="${padding}" y1="${y}" x2="${chartWidth - padding}" y2="${y}" stroke="rgba(255,255,255,0.06)" stroke-dasharray="3,3"/>
      <text x="${padding - 8}" y="${y + 4}" fill="var(--text-3)" font-size="9" text-anchor="end">${val.toFixed(1)}</text>
    `;
  }

  labels.forEach((lbl, idx) => {
    const x = padding + (idx / Math.max(1, numItems - 1)) * innerWidth + (type === 'bar' ? (innerWidth / numItems)/2 : 0);
    svgContent += `
      <text x="${x}" y="${chartHeight - padding + 16}" fill="var(--text-3)" font-size="9" text-anchor="middle">${lbl}</text>
    `;
  });

  const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
  series.forEach((s, sIdx) => {
    const color = colors[sIdx % colors.length];
    
    if (type === 'line') {
      let pathData = '';
      s.values.forEach((val, idx) => {
        const x = getX(idx);
        const y = getY(val);
        pathData += `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
      });

      svgContent += `<path d="${pathData}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;

      s.values.forEach((val, idx) => {
        const x = getX(idx);
        const y = getY(val);
        svgContent += `
          <circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="var(--grey-950)" stroke-width="1.5"
                  style="cursor:pointer;" 
                  onmouseover="window.showChartTooltip(evt, '${s.name}: ${val}')" 
                  onmouseout="window.hideChartTooltip()"/>
        `;
      });
    } else {
      const barW = getBarWidth(series.length);
      s.values.forEach((val, idx) => {
        const x = getBarX(idx, sIdx, series.length);
        const yZero = getY(Math.max(minVal, 0));
        const yVal = getY(val);
        const y = Math.min(yZero, yVal);
        const h = Math.abs(yZero - yVal);

        svgContent += `
          <rect x="${x}" y="${y}" width="${barW - 2}" height="${Math.max(h, 2)}" fill="${color}" rx="2"
                style="cursor:pointer; opacity:0.85; transition: opacity var(--t-fast);"
                onmouseover="this.style.opacity=1; window.showChartTooltip(evt, '${s.name}: ${val}')" 
                onmouseout="this.style.opacity=0.85; window.hideChartTooltip()"/>
        `;
      });
    }
  });

  container.innerHTML = `
    <svg width="100%" height="100%" viewBox="0 0 ${chartWidth} ${chartHeight}" style="background:transparent; overflow:visible;">
      ${svgContent}
    </svg>
  `;
};

let activeTooltipEl = null;
window.showChartTooltip = function(evt, text) {
  window.hideChartTooltip();
  const el = document.createElement('div');
  el.className = 'chart-tooltip';
  el.style.cssText = "position:absolute; background:rgba(0,0,0,0.85); color:white; padding:4px 8px; border-radius:4px; font-size:11px; z-index:1000; border:1px solid rgba(255,255,255,0.1); pointer-events:none; white-space:nowrap;";
  el.textContent = text;
  document.body.appendChild(el);
  activeTooltipEl = el;

  const updatePos = (e) => {
    if (activeTooltipEl) {
      activeTooltipEl.style.left = (e.clientX + 10) + 'px';
      activeTooltipEl.style.top = (e.clientY - 30) + 'px';
    }
  };
  updatePos(evt);
  document.addEventListener('mousemove', updatePos);
  activeTooltipEl._mouseMoveHandler = updatePos;
};

window.hideChartTooltip = function() {
  if (activeTooltipEl) {
    if (activeTooltipEl._mouseMoveHandler) {
      document.removeEventListener('mousemove', activeTooltipEl._mouseMoveHandler);
    }
    activeTooltipEl.remove();
    activeTooltipEl = null;
  }
};

// ── Slash Commands ───────────────────────────────────────────
window.setupSlashCommands = function() {
  let activeIndex = 0;
  const cmds = [
    { name: "/refactor", desc: "Refactor code to be clean", text: "Refactor this code to be more efficient, clean, and follow best practices:\n\n```\n\n```" },
    { name: "/summarize", desc: "Summarize selected text", text: "Please summarize the following content, highlighting the main takeaways and key action points:\n\n" },
    { name: "/translate", desc: "Translate text to a language", text: "Translate the following text into [Language]:\n\n" },
    { name: "/image", desc: "Generate free AI Image", text: "/image " }
  ];

  let currentMatches = [...cmds];
  const input = D.chatInput;
  if (!input) return;

  input.addEventListener('input', () => {
    const val = input.value;
    if (val.startsWith('/')) {
      const q = val.toLowerCase();
      currentMatches = cmds.filter(c => c.name.toLowerCase().startsWith(q));
      if (currentMatches.length > 0) {
        renderSlashList();
        D.slashPopover.style.display = 'block';
      } else {
        D.slashPopover.style.display = 'none';
      }
    } else {
      D.slashPopover.style.display = 'none';
    }
  });

  input.addEventListener('keydown', e => {
    if (D.slashPopover.style.display === 'block') {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIndex = (activeIndex + 1) % currentMatches.length;
        updateActiveSlash();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIndex = (activeIndex - 1 + currentMatches.length) % currentMatches.length;
        updateActiveSlash();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        selectSlashItem(currentMatches[activeIndex]);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        D.slashPopover.style.display = 'none';
      }
    }
  });

  function renderSlashList() {
    D.slashList.innerHTML = '';
    currentMatches.forEach((c, idx) => {
      const row = document.createElement('button');
      row.className = `slash-row ${idx === activeIndex ? 'active' : ''}`;
      row.style.cssText = "display:flex; align-items:center; gap:12px; padding:8px 12px; border-radius:var(--r-md); border:none; background:transparent; color:var(--text-2); width:100%; text-align:left; cursor:pointer; transition:background 0.15s;";
      if (idx === activeIndex) row.style.background = "rgba(255,255,255,0.06)";
      row.innerHTML = `
        <span class="slash-name" style="font-size:13.5px; font-weight:600; color:var(--white); min-width:100px;">${c.name}</span>
        <span class="slash-desc" style="font-size:12px; color:var(--text-3);">${c.desc}</span>
      `;
      row.addEventListener('click', () => selectSlashItem(c));
      D.slashList.appendChild(row);
    });
  }

  function updateActiveSlash() {
    const rows = D.slashList.querySelectorAll('.slash-row');
    rows.forEach((row, idx) => {
      if (idx === activeIndex) {
        row.classList.add('active');
        row.style.background = "rgba(255,255,255,0.06)";
        row.scrollIntoView({ block: 'nearest' });
      } else {
        row.classList.remove('active');
        row.style.background = "transparent";
      }
    });
  }

  function selectSlashItem(c) {
    input.value = c.text;
    D.slashPopover.style.display = 'none';
    input.focus();
    if (c.name === '/image') {
      input.setSelectionRange(c.text.length, c.text.length);
    }
  }
};
