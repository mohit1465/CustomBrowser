const {
  app,
  BrowserWindow,
  WebContentsView,
  ipcMain,
  Menu,
  session,
  shell,
  clipboard,
  dialog,
  nativeTheme,
  nativeImage,
  net,
  Notification,
  screen,
} = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { ElectronChromeExtensions } = require('electron-chrome-extensions');

const TOOLBAR_HEIGHT = 48;
const TABSTRIP_HEIGHT = 42;
const LEFT_SIDEBAR_WIDTH = 292;
const RIGHT_PANEL_WIDTH = 340;

const SEARCH_ENGINES = {
  google: 'https://www.google.com/search?q=',
  duckduckgo: 'https://duckduckgo.com/?q=',
  bing: 'https://www.bing.com/search?q=',
  brave: 'https://search.brave.com/search?q=',
};

const GROUP_COLORS = [
  { name: 'Blue', hex: '#3b82f6' },
  { name: 'Purple', hex: '#8b5cf6' },
  { name: 'Green', hex: '#10b981' },
  { name: 'Amber', hex: '#f59e0b' },
  { name: 'Rose', hex: '#f43f5e' },
  { name: 'Cyan', hex: '#06b6d4' },
  { name: 'Indigo', hex: '#6366f1' },
  { name: 'Pink', hex: '#ec4899' },
];

const DEFAULT_SETTINGS = {
  theme: 'light',
  searchEngine: 'google',
  startupMode: 'newtab',
  homepage: 'https://www.google.com',
  adBlockEnabled: true,
  alwaysOnTop: false,
  forceDarkWeb: false,
  tabsCollapsed: false,
  verticalTabs: false,
  devtoolsMode: 'right',
  activeSidebarPanel: 'tabs',
};

const DEFAULT_BOOKMARKS = [
  { id: 'bm-google', title: 'Google', url: 'https://www.google.com', favicon: 'https://www.google.com/favicon.ico' },
  { id: 'bm-chatgpt', title: 'ChatGPT', url: 'https://chatgpt.com', favicon: 'https://chatgpt.com/favicon.ico' },
  { id: 'bm-youtube', title: 'YouTube', url: 'https://www.youtube.com', favicon: 'https://www.youtube.com/favicon.ico' },
  { id: 'bm-github', title: 'GitHub', url: 'https://github.com', favicon: 'https://github.com/favicon.ico' },
  { id: 'bm-wikipedia', title: 'Wikipedia', url: 'https://www.wikipedia.org', favicon: 'https://www.wikipedia.org/favicon.ico' },
];

const AD_TRACKER_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'googleadservices.com',
  'google-analytics.com',
  'googletagmanager.com',
  'adservice.google.com',
  'connect.facebook.net',
  'ads.facebook.com',
  'ads.twitter.com',
  'analytics.twitter.com',
  'bat.bing.com',
  'adnxs.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'pubmatic.com',
  'rubiconproject.com',
  'openx.net',
  'scorecardresearch.com',
  'quantserve.com',
  'hotjar.com',
  'mixpanel.com',
  'amplitude.com',
  'sentry.io',
];

const BROWSER_VIEWABLE_EXTS = new Set([
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg', '.bmp', '.ico', '.avif',
  '.mp4', '.webm', '.ogg', '.mp3', '.wav', '.m4a', '.pdf', '.txt', '.html', '.htm', '.json', '.xml',
]);

const NEWTAB_FILE = path.join(__dirname, 'renderer', 'pages', 'newtab.html');
const ERROR_FILE = path.join(__dirname, 'renderer', 'pages', 'error.html');
const HELP_FILE = path.join(__dirname, 'renderer', 'pages', 'help.html');
const EXTENSIONS_FILE = path.join(__dirname, 'renderer', 'pages', 'extensions.html');
const TAB_GRID_FILE = path.join(__dirname, 'renderer', 'overlays', 'tab-grid.html');
const ZOOM_BAR_FILE = path.join(__dirname, 'renderer', 'overlays', 'zoom-bar.html');
const OMNIBOX_FILE = path.join(__dirname, 'renderer', 'overlays', 'omnibox.html');
const EXT_POPOVER_FILE = path.join(__dirname, 'renderer', 'overlays', 'extensions-menu.html');
const CAPTURE_POPOVER_FILE = path.join(__dirname, 'renderer', 'overlays', 'capture-dialog.html');
const FIND_BAR_FILE = path.join(__dirname, 'renderer', 'overlays', 'find-bar.html');
const TRANSLATE_BAR_FILE = path.join(__dirname, 'renderer', 'overlays', 'translate-bar.html');
const TOAST_FILE = path.join(__dirname, 'renderer', 'overlays', 'toast.html');
const TOOLTIP_FILE = path.join(__dirname, 'renderer', 'overlays', 'tooltip.html');
const AI_PANEL_FILE = path.join(__dirname, 'renderer', 'overlays', 'ai-panel.html');
const AI_CHAT_FILE = path.join(__dirname, 'renderer', 'pages', 'ai-chat', 'index.html');
const LINK_PREVIEW_FILE = path.join(__dirname, 'renderer', 'overlays', 'link-preview.html');
const SITE_INFO_FILE = path.join(__dirname, 'renderer', 'overlays', 'site-info.html');
const CONTEXT_MENU_FILE = path.join(__dirname, 'renderer', 'overlays', 'context-menu.html');
const LENS_OVERLAY_FILE = path.join(__dirname, 'renderer', 'overlays', 'lens-overlay.html');
const GROUP_EDITOR_FILE = path.join(__dirname, 'renderer', 'overlays', 'group-editor.html');
const COMMAND_PALETTE_FILE = path.join(__dirname, 'renderer', 'overlays', 'command-palette.html');

const FORCE_DARK_CSS = `
  html {
    filter: invert(0.92) hue-rotate(180deg) !important;
    background: #111318 !important;
  }
  img, video, picture, svg, canvas, iframe, [style*="background-image"] {
    filter: invert(1) hue-rotate(180deg) !important;
  }
`;

async function applyForceDarkToTab(tab) {
  if (!tab || !tab.view || tab.view.webContents.isDestroyed()) return;
  const wc = tab.view.webContents;
  const url = wc.getURL() || '';
  const isWeb = /^https?:/i.test(url);
  if (store.settings.forceDarkWeb && isWeb) {
    if (!tab.darkCssKey) {
      try {
        tab.darkCssKey = await wc.insertCSS(FORCE_DARK_CSS);
      } catch {}
    }
  } else if (tab.darkCssKey) {
    try {
      await wc.removeInsertedCSS(tab.darkCssKey);
    } catch {}
    tab.darkCssKey = null;
  }
}

const windowsById = new Map();
let chromeExtensions = null;
let tabCounter = 0;
let groupCounter = 0;
let blockedCount = 0;

const downloads = [];
const faviconColorCache = new Map();
const pendingWrites = new Map();

const store = {
  settings: { ...DEFAULT_SETTINGS },
  bookmarks: [],
  history: [],
  extensions: [],
};

/* ---------------- Persistent Store ---------------- */

function getDataFile(name) {
  return path.join(app.getPath('userData'), name);
}

function readJsonFile(filePath, fallback) {
  try {
    if (fs.existsSync(filePath)) {
      return JSON.parse(fs.readFileSync(filePath, 'utf8'));
    }
  } catch (err) {
    console.error(`Failed to read ${filePath}:`, err);
  }
  return fallback;
}

function scheduleWriteJson(filePath, data) {
  const existing = pendingWrites.get(filePath);
  if (existing) clearTimeout(existing);
  const timer = setTimeout(async () => {
    pendingWrites.delete(filePath);
    try {
      await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
      await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
      console.error(`Failed to write ${filePath}:`, err);
    }
  }, 150);
  pendingWrites.set(filePath, timer);
}

function flushPendingWritesSync() {
  for (const [filePath, timer] of pendingWrites.entries()) {
    clearTimeout(timer);
    pendingWrites.delete(filePath);
    try {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
      if (filePath.endsWith('settings.json')) {
        fs.writeFileSync(filePath, JSON.stringify(store.settings, null, 2), 'utf8');
      } else if (filePath.endsWith('bookmarks.json')) {
        fs.writeFileSync(filePath, JSON.stringify(store.bookmarks, null, 2), 'utf8');
      } else if (filePath.endsWith('history.json')) {
        fs.writeFileSync(filePath, JSON.stringify(store.history.slice(0, 1000), null, 2), 'utf8');
      } else if (filePath.endsWith('extensions.json')) {
        fs.writeFileSync(filePath, JSON.stringify(store.extensions, null, 2), 'utf8');
      } else if (filePath.endsWith('downloads.json')) {
        fs.writeFileSync(filePath, JSON.stringify(downloads.slice(0, 100), null, 2), 'utf8');
      }
    } catch (err) {
      console.error(`Flush error for ${filePath}:`, err);
    }
  }
}

function loadStore() {
  const savedSettings = readJsonFile(getDataFile('settings.json'), {});
  store.settings = { ...DEFAULT_SETTINGS, ...savedSettings };

  const bmPath = getDataFile('bookmarks.json');
  if (fs.existsSync(bmPath)) {
    const savedBookmarks = readJsonFile(bmPath, []);
    store.bookmarks = Array.isArray(savedBookmarks) ? savedBookmarks : [];
  } else {
    store.bookmarks = [...DEFAULT_BOOKMARKS];
    scheduleWriteJson(bmPath, store.bookmarks);
  }

  const savedHistory = readJsonFile(getDataFile('history.json'), []);
  store.history = Array.isArray(savedHistory) ? savedHistory : [];

  const savedExtensions = readJsonFile(getDataFile('extensions.json'), []);
  store.extensions = Array.isArray(savedExtensions) ? savedExtensions : [];

  const savedDownloads = readJsonFile(getDataFile('downloads.json'), []);
  if (Array.isArray(savedDownloads)) {
    downloads.push(...savedDownloads);
  }
}

function saveSettings() {
  scheduleWriteJson(getDataFile('settings.json'), store.settings);
}
function saveBookmarks() {
  scheduleWriteJson(getDataFile('bookmarks.json'), store.bookmarks);
}
function saveHistory() {
  scheduleWriteJson(getDataFile('history.json'), store.history.slice(0, 1000));
}
function saveExtensions() {
  scheduleWriteJson(getDataFile('extensions.json'), store.extensions);
}
function saveDownloads() {
  scheduleWriteJson(getDataFile('downloads.json'), downloads.slice(0, 100));
}

function broadcastToAllWindows(channel, payload) {
  for (const ctx of windowsById.values()) {
    if (!ctx.win.isDestroyed() && !ctx.win.webContents.isDestroyed()) {
      ctx.win.webContents.send(channel, payload);
    }
    if (ctx.extPopoverView && !ctx.extPopoverView.webContents.isDestroyed()) {
      ctx.extPopoverView.webContents.send(channel, payload);
    }
  }
}

function showBrowserNotification(title, body) {
  try {
    if (Notification.isSupported()) {
      new Notification({ title, body, silent: true }).show();
    }
  } catch {
    // ignore
  }
  const focused = BrowserWindow.getFocusedWindow();
  const targetCtx = focused ? windowsById.get(focused.id) : Array.from(windowsById.values())[0];
  if (targetCtx) {
    showToastOverlay(targetCtx, title, body);
  }
}

/* ---------------- Theme & URL Helpers ---------------- */

function getResolvedTheme() {
  const pref = store.settings.theme || 'light';
  if (pref === 'system') {
    return nativeTheme.shouldUseDarkColors ? 'dark' : 'light';
  }
  return pref === 'dark' ? 'dark' : 'light';
}

function applyThemeToAllWindows() {
  const pref = store.settings.theme || 'light';
  nativeTheme.themeSource = pref === 'system' ? 'system' : pref === 'dark' ? 'dark' : 'light';
  const resolved = getResolvedTheme();

  for (const ctx of windowsById.values()) {
    if (!ctx.win.isDestroyed()) {
      ctx.win.setBackgroundColor(ctx.isPrivate ? '#171324' : resolved === 'dark' ? '#1c1d22' : '#ffffff');
    }
    sendToWin(ctx, 'theme:changed', { theme: pref, resolvedTheme: resolved });
    syncOverlaysState(ctx);
    for (const tab of ctx.tabs.values()) {
      if (tab.isNewTab) loadUrlInTab(ctx, tab, buildNewTabUrl(ctx.isPrivate));
    }
  }
}

function buildNewTabUrl(isPrivate = false) {
  const params = new URLSearchParams({
    engine: store.settings.searchEngine || 'google',
    theme: isPrivate ? 'dark' : getResolvedTheme(),
    private: isPrivate ? '1' : '0',
  });
  return `file://${NEWTAB_FILE.replace(/\\/g, '/')}?${params.toString()}`;
}

function buildHelpUrl() {
  const params = new URLSearchParams({ theme: getResolvedTheme() });
  return `file://${HELP_FILE.replace(/\\/g, '/')}?${params.toString()}`;
}

function buildExtensionsUrl() {
  const params = new URLSearchParams({ theme: getResolvedTheme() });
  return `file://${EXTENSIONS_FILE.replace(/\\/g, '/')}?${params.toString()}`;
}

function buildAiChatUrl() {
  return `file://${AI_CHAT_FILE.replace(/\\/g, '/')}`;
}

function isInternalPage(url, targetFile) {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'file:') return false;
    const normLoaded = decodeURIComponent(parsed.pathname).replace(/^\/([A-Za-z]:)/, '$1');
    return path.resolve(normLoaded).toLowerCase() === path.resolve(targetFile).toLowerCase();
  } catch {
    return false;
  }
}

function resolveInputToUrl(rawInput, isPrivate = false) {
  const trimmed = (rawInput || '').trim();
  if (!trimmed) return buildNewTabUrl(isPrivate);
  const lower = trimmed.toLowerCase();
  if (lower === 'browser://help' || lower === 'about:help') return buildHelpUrl();
  if (lower === 'browser://extensions' || lower === 'chrome://extensions') return buildExtensionsUrl();
  if (lower === 'browser://ai') return buildAiChatUrl();
  if (/^(https?|file|about):\/\//i.test(trimmed) || /^about:blank$/i.test(trimmed)) {
    return trimmed;
  }
  const looksLikeLocalhost = /^localhost(:\d+)?(\/.*)?$/i.test(trimmed);
  const looksLikeIp = /^\d{1,3}(\.\d{1,3}){3}(:\d+)?(\/.*)?$/.test(trimmed);
  const looksLikeDomain =
    !/\s/.test(trimmed) && /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(:\d+)?(\/.*)?$/.test(trimmed);

  if (looksLikeLocalhost || looksLikeIp) return `http://${trimmed}`;
  if (looksLikeDomain) return `https://${trimmed}`;

  const base = SEARCH_ENGINES[store.settings.searchEngine] || SEARCH_ENGINES.google;
  return `${base}${encodeURIComponent(trimmed)}`;
}

function sendToWin(ctx, channel, payload) {
  if (ctx && !ctx.win.isDestroyed() && !ctx.win.webContents.isDestroyed()) {
    ctx.win.webContents.send(channel, payload);
  }
}

function getContextFromSender(sender) {
  const bw = BrowserWindow.fromWebContents(sender);
  if (bw && windowsById.has(bw.id)) return windowsById.get(bw.id);
  for (const ctx of windowsById.values()) {
    if (
      ctx.win.webContents === sender ||
      ctx.tabGridView?.webContents === sender ||
      ctx.zoomBarView?.webContents === sender ||
      ctx.omniboxView?.webContents === sender ||
      ctx.extPopoverView?.webContents === sender ||
      ctx.capturePopoverView?.webContents === sender ||
      ctx.siteInfoView?.webContents === sender ||
      ctx.contextMenuView?.webContents === sender ||
      ctx.lensView?.webContents === sender ||
      ctx.findView?.webContents === sender ||
      ctx.translateView?.webContents === sender ||
      ctx.toastView?.webContents === sender ||
      ctx.groupEditorView?.webContents === sender ||
      ctx.commandPaletteView?.webContents === sender
    ) {
      return ctx;
    }
    for (const tab of ctx.tabs.values()) {
      if (tab.view.webContents === sender) return ctx;
    }
  }
  return null;
}

/* ---------------- Favicon Multi-Stop Gradient Extraction ---------------- */

async function extractFaviconGradient(faviconUrl) {
  const defaultPair = { rgb1: '86, 130, 239', rgb2: '0, 72, 255' };
  if (!faviconUrl) return defaultPair;
  if (faviconColorCache.has(faviconUrl)) return faviconColorCache.get(faviconUrl);

  try {
    let buf = null;
    if (faviconUrl.startsWith('data:image/')) {
      const commaIdx = faviconUrl.indexOf(',');
      if (commaIdx !== -1) {
        const meta = faviconUrl.slice(0, commaIdx);
        const raw = faviconUrl.slice(commaIdx + 1);
        if (meta.includes('base64') && !meta.includes('svg')) buf = Buffer.from(raw, 'base64');
      }
    } else if (/^https?:\/\//i.test(faviconUrl)) {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1600);
      try {
        const res = await net.fetch(faviconUrl, { signal: controller.signal });
        if (res.ok) {
          const ct = (res.headers.get('content-type') || '').toLowerCase();
          if (!ct.includes('svg')) buf = Buffer.from(await res.arrayBuffer());
        }
      } finally {
        clearTimeout(timeout);
      }
    }

    if (buf && buf.length > 0) {
      const img = nativeImage.createFromBuffer(buf);
      if (!img.isEmpty()) {
        const scaled = img.resize({ width: 14, height: 14, quality: 'good' });
        const bitmap = scaled.toBitmap();
        const buckets = new Map();

        for (let i = 0; i < bitmap.length; i += 4) {
          const b = bitmap[i];
          const g = bitmap[i + 1];
          const r = bitmap[i + 2];
          const a = bitmap[i + 3];
          if (a < 120) continue;
          if (r > 235 && g > 235 && b > 235) continue;
          if (r < 24 && g < 24 && b < 24) continue;

          const key = `${Math.round(r / 28) * 28},${Math.round(g / 28) * 28},${Math.round(b / 28) * 28}`;
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          const weight = 1 + sat * 2.5;

          const existing = buckets.get(key) || { rSum: 0, gSum: 0, bSum: 0, count: 0, score: 0 };
          existing.rSum += r;
          existing.gSum += g;
          existing.bSum += b;
          existing.count += 1;
          existing.score += weight;
          buckets.set(key, existing);
        }

        const sorted = Array.from(buckets.values()).sort((a, b) => b.score - a.score);
        if (sorted.length > 0) {
          const c1 = sorted[0];
          const rgb1 = `${Math.round(c1.rSum / c1.count)}, ${Math.round(c1.gSum / c1.count)}, ${Math.round(c1.bSum / c1.count)}`;
          let rgb2 = rgb1;
          for (let j = 1; j < sorted.length; j++) {
            const c2 = sorted[j];
            const dist =
              Math.abs(Math.round(c2.rSum / c2.count) - Math.round(c1.rSum / c1.count)) +
              Math.abs(Math.round(c2.gSum / c2.count) - Math.round(c1.gSum / c1.count)) +
              Math.abs(Math.round(c2.bSum / c2.count) - Math.round(c1.bSum / c1.count));
            if (dist > 60) {
              rgb2 = `${Math.round(c2.rSum / c2.count)}, ${Math.round(c2.gSum / c2.count)}, ${Math.round(c2.bSum / c2.count)}`;
              break;
            }
          }
          const pair = { rgb1, rgb2 };
          faviconColorCache.set(faviconUrl, pair);
          return pair;
        }
      }
    }
  } catch {
    // fallback
  }

  const fallback = { rgb1: '107, 114, 128', rgb2: '148, 163, 184' };
  faviconColorCache.set(faviconUrl, fallback);
  return fallback;
}

/* ---------------- Tab Serialization & Layout ---------------- */

function serializeTab(tab) {
  const wc = tab.view.webContents;
  const isDestroyed = wc.isDestroyed();
  return {
    id: tab.id,
    title: tab.title || 'New Tab',
    url: tab.displayUrl,
    favicon: tab.favicon || '',
    accentRgb: tab.accentRgb || '86, 130, 239',
    accentRgb2: tab.accentRgb2 || tab.accentRgb || '0, 72, 255',
    isLoading: tab.isLoading,
    canGoBack: tab.canGoBack,
    canGoForward: tab.canGoForward,
    isNewTab: tab.isNewTab,
    isIncognito: Boolean(tab.isIncognito),
    isPinned: Boolean(tab.isPinned),
    group: tab.group || null,
    isMuted: isDestroyed ? false : wc.isAudioMuted(),
    isAudible: isDestroyed ? false : wc.isCurrentlyAudible(),
    zoomPercent: isDestroyed ? 100 : Math.round(wc.getZoomFactor() * 100),
  };
}

function getActiveTabZoomPercent(ctx) {
  const tab = ctx.tabs.get(ctx.activeTabId);
  if (!tab || tab.view.webContents.isDestroyed()) return 100;
  return Math.round(tab.view.webContents.getZoomFactor() * 100);
}

function syncOverlaysState(ctx) {
  const resolvedTheme = getResolvedTheme();
  const orderedTabs = ctx.tabOrder
    .map((id) => ctx.tabs.get(id))
    .filter(Boolean)
    .map(serializeTab);

  if (ctx.tabGridView && !ctx.tabGridView.webContents.isDestroyed()) {
    ctx.tabGridView.webContents.send('overlay:tab-grid-data', {
      tabs: orderedTabs,
      activeTabId: ctx.activeTabId,
      resolvedTheme,
    });
  }
  if (ctx.zoomBarView && !ctx.zoomBarView.webContents.isDestroyed()) {
    ctx.zoomBarView.webContents.send('overlay:zoom-data', {
      zoomPercent: getActiveTabZoomPercent(ctx),
      resolvedTheme,
    });
  }
  if (ctx.extPopoverView && !ctx.extPopoverView.webContents.isDestroyed()) {
    ctx.extPopoverView.webContents.send('overlay:extensions-data', {
      extensions: store.extensions,
      resolvedTheme,
    });
  }
  if (ctx.capturePopoverView && !ctx.capturePopoverView.webContents.isDestroyed()) {
    ctx.capturePopoverView.webContents.send('overlay:capture-theme', { resolvedTheme });
  }
}

function emitTabsState(ctx) {
  if (!ctx || ctx.emitScheduled) return;
  ctx.emitScheduled = true;
  setImmediate(() => {
    ctx.emitScheduled = false;
    const orderedTabs = ctx.tabOrder
      .map((id) => ctx.tabs.get(id))
      .filter(Boolean)
      .map(serializeTab);
    sendToWin(ctx, 'tabs:updated', {
      tabs: orderedTabs,
      activeTabId: ctx.activeTabId,
      splitTabIds: Array.isArray(ctx.splitOrder) ? ctx.splitOrder.slice(0, 2) : [],
    });
    syncOverlaysState(ctx);
  });
}

function syncSplitState(ctx) {
  if (!ctx) return;
  if (!Array.isArray(ctx.splitOrder)) ctx.splitOrder = [];
  ctx.splitOrder = ctx.splitOrder.filter((id) => ctx.tabs.has(id)).slice(0, 2);
  if (ctx.splitOrder.length < 2) {
    ctx.splitOrder = [];
    ctx.splitTabId = null;
  } else {
    ctx.splitTabId = ctx.splitOrder.find((id) => id !== ctx.activeTabId) || ctx.splitOrder[1];
  }
}

function toggleSplitWithTab(ctx, targetTabId) {
  if (!ctx) return;
  syncSplitState(ctx);
  if (ctx.splitOrder.length === 2) {
    if (!targetTabId || targetTabId === ctx.activeTabId || ctx.splitOrder.includes(targetTabId)) {
      ctx.splitOrder = [];
      showToastOverlay(ctx, 'Split View', 'Exited Split View');
    } else {
      ctx.splitOrder = [ctx.activeTabId, targetTabId];
      showToastOverlay(ctx, 'Split View', 'Side-by-side view updated');
    }
  } else {
    let partner = targetTabId && targetTabId !== ctx.activeTabId && ctx.tabs.has(targetTabId) ? targetTabId : null;
    if (!partner) {
      partner = ctx.tabOrder.find((id) => id !== ctx.activeTabId);
      if (!partner) partner = createTab(ctx, buildNewTabUrl(ctx.isPrivate), { activate: false });
    }
    if (partner && partner !== ctx.activeTabId) {
      ctx.splitOrder = [ctx.activeTabId, partner];
      showToastOverlay(ctx, 'Split View', 'Side-by-side view enabled');
    }
  }
  syncSplitState(ctx);
  updateActiveViewBounds(ctx, true);
  emitTabsState(ctx);
}

function getViewportBounds(ctx) {
  const { width, height } = ctx.win.getContentBounds();
  const effectiveCollapsed = ctx.layoutState.tabsCollapsed || Boolean(store.settings.verticalTabs);
  const topOffset = TOOLBAR_HEIGHT + (effectiveCollapsed ? 0 : TABSTRIP_HEIGHT);
  const aiOffset = ctx.aiPanelOpen ? Math.round(width * 0.30) : 0;
  const sideW = ctx.layoutState.sidebarOpen ? (ctx.layoutState.leftSidebarWidth || LEFT_SIDEBAR_WIDTH) : 0;
  const leftOffset = aiOffset + sideW;
  const rightOffset = ctx.layoutState.rightPanelOpen ? RIGHT_PANEL_WIDTH : 0;
  return {
    x: leftOffset,
    y: topOffset,
    width: Math.max(120, width - leftOffset - rightOffset),
    height: Math.max(120, height - topOffset),
    aiOffset,
    winWidth: width,
    winHeight: height,
  };
}

function updateActiveViewBounds(ctx, force = false) {
  if (!ctx || ctx.win.isDestroyed()) return;
  const activeTab = ctx.tabs.get(ctx.activeTabId);
  if (!activeTab) return;

  syncSplitState(ctx);
  const bounds = getViewportBounds(ctx);
  if (ctx.aiPanelOpen && ctx.aiPanelView && !ctx.aiPanelView.webContents.isDestroyed()) {
    ctx.win.contentView.addChildView(ctx.aiPanelView);
    ctx.aiPanelView.setBounds({
      x: 0,
      y: bounds.y,
      width: bounds.aiOffset,
      height: bounds.height,
    });
    ctx.aiPanelView.setVisible(true);
  } else if (ctx.aiPanelView && !ctx.aiPanelView.webContents.isDestroyed()) {
    ctx.aiPanelView.setVisible(false);
  }

  const splitKey = ctx.splitOrder.length === 2 ? ctx.splitOrder.join(':') : '';
  const key = `${bounds.x},${bounds.y},${bounds.width},${bounds.height},${activeTab.id},${splitKey},${ctx.aiPanelOpen}`;
  if (!force && key === ctx.lastViewBoundsKey) return;
  ctx.lastViewBoundsKey = key;

  if (ctx.splitOrder.length === 2) {
    const leftTab = ctx.tabs.get(ctx.splitOrder[0]);
    const rightTab = ctx.tabs.get(ctx.splitOrder[1]);
    if (leftTab && rightTab && !leftTab.view.webContents.isDestroyed() && !rightTab.view.webContents.isDestroyed()) {
      const halfW = Math.floor((bounds.width - 2) / 2);
      const rightW = bounds.width - halfW - 2;
      leftTab.view.setVisible(true);
      rightTab.view.setVisible(true);
      leftTab.view.setBounds({ x: bounds.x, y: bounds.y, width: halfW, height: bounds.height });
      rightTab.view.setBounds({ x: bounds.x + halfW + 2, y: bounds.y, width: rightW, height: bounds.height });
      if (ctx.splitHighlightView && !ctx.splitHighlightView.webContents.isDestroyed()) {
        const isLeft = ctx.activeTabId === leftTab.id;
        ctx.win.contentView.addChildView(ctx.splitHighlightView);
        ctx.splitHighlightView.setBounds({
          x: isLeft ? bounds.x : bounds.x + halfW + 2,
          y: bounds.y,
          width: isLeft ? halfW : rightW,
          height: 3,
        });
        ctx.splitHighlightView.setVisible(true);
      }
    }
  } else {
    ctx.splitTabId = null;
    if (ctx.splitHighlightView && !ctx.splitHighlightView.webContents.isDestroyed()) {
      ctx.splitHighlightView.setVisible(false);
      try { ctx.win.contentView.removeChildView(ctx.splitHighlightView); } catch {}
    }
    activeTab.view.setBounds({ x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height });
  }
  positionInPageOverlays(ctx, bounds);
}

/* ---------------- Floating Overlay Views ---------------- */

function makeOverlayView(htmlFile) {
  const view = new WebContentsView({
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });
  view.setBackgroundColor('#00000000');
  view.setBorderRadius(16);
  view.setVisible(false);
  view.webContents.loadFile(htmlFile);
  return view;
}

function positionInPageOverlays(ctx, bounds) {
  if (!ctx || ctx.win.isDestroyed()) return;
  const b = bounds || getViewportBounds(ctx);
  if (ctx.findVisible && ctx.findView && !ctx.findView.webContents.isDestroyed()) {
    const fw = Math.min(324, Math.max(220, b.width - 24));
    ctx.findView.setBounds({ x: b.x + b.width - fw - 12, y: b.y + 12, width: fw, height: 46 });
  }
  if (ctx.translateVisible && ctx.translateView && !ctx.translateView.webContents.isDestroyed()) {
    const tw = Math.min(374, Math.max(240, b.width - 24));
    const ty = ctx.findVisible ? b.y + 66 : b.y + 12;
    ctx.translateView.setBounds({ x: b.x + b.width - tw - 12, y: ty, width: tw, height: 48 });
  }
  if (ctx.toastVisible && ctx.toastView && !ctx.toastView.webContents.isDestroyed()) {
    const tsw = Math.min(330, Math.max(220, b.width - 24));
    ctx.toastView.setBounds({ x: b.x + b.width - tsw - 14, y: b.y + b.height - 76, width: tsw, height: 62 });
  }
  if (ctx.linkPreviewVisible && ctx.linkPreviewView && !ctx.linkPreviewView.webContents.isDestroyed()) {
    const lw = Math.min(340, Math.max(160, b.width - 20));
    ctx.linkPreviewView.setBounds({ x: b.x, y: b.y + b.height - 26, width: lw, height: 26 });
  }
  if (ctx.lensVisible && ctx.lensView && !ctx.lensView.webContents.isDestroyed()) {
    ctx.lensView.setBounds({ x: b.x, y: b.y, width: b.width, height: b.height });
  }
}

function showLinkPreview(ctx, url) {
  if (!ctx || ctx.win.isDestroyed() || !ctx.linkPreviewView) return;
  if (!url) {
    ctx.linkPreviewVisible = false;
    ctx.linkPreviewView.setVisible(false);
    return;
  }
  ctx.linkPreviewVisible = true;
  ctx.win.contentView.addChildView(ctx.linkPreviewView);
  positionInPageOverlays(ctx);
  ctx.linkPreviewView.setVisible(true);
  ctx.linkPreviewView.webContents.send('overlay:link-preview', {
    url,
    resolvedTheme: getResolvedTheme(),
  });
}

function showSiteInfoOverlay(ctx, anchorRect) {
  if (!ctx || ctx.win.isDestroyed()) return;
  if (ctx.siteInfoVisible) {
    hideSiteInfoOverlay(ctx);
    return;
  }
  hideAllOverlays(ctx, 'siteInfo');
  const { width } = ctx.win.getContentBounds();
  const w = 300;
  const h = 340;
  const x = Math.max(10, Math.min(width - w - 10, anchorRect ? anchorRect.x : 180));
  const y = TOOLBAR_HEIGHT + 4;
  ctx.win.contentView.addChildView(ctx.siteInfoView);
  ctx.siteInfoView.setBounds({ x, y, width: w, height: h });
  ctx.siteInfoView.setVisible(true);
  ctx.siteInfoVisible = true;
  ctx.siteInfoView.webContents.send('overlay:site-info-data', getSiteInfoPayload(ctx));
}

function hideSiteInfoOverlay(ctx) {
  if (!ctx || !ctx.siteInfoVisible) return;
  ctx.siteInfoVisible = false;
  if (ctx.siteInfoView && !ctx.siteInfoView.webContents.isDestroyed()) ctx.siteInfoView.setVisible(false);
}

function getSiteInfoPayload(ctx) {
  const tab = ctx.tabs.get(ctx.activeTabId);
  const url = tab?.displayUrl || '';
  let origin = '';
  try { origin = new URL(url).origin; } catch {}
  return {
    url,
    origin,
    permissions: (origin && store.permissions?.[origin]) || {},
    resolvedTheme: getResolvedTheme(),
  };
}

function showContextMenuOverlay(ctx, items, clientX, clientY) {
  if (!ctx || ctx.win.isDestroyed() || !items || !items.length) return;
  hideAllOverlays(ctx, 'contextMenu');
  ctx.contextMenuActions = new Map();
  const serializable = items.map((item, idx) => {
    if (item.type === 'separator') return { type: 'separator' };
    const id = `act-${idx}-${Date.now()}`;
    ctx.contextMenuActions.set(id, item.click);
    return {
      id,
      label: item.label,
      enabled: item.enabled !== false,
      shortcut: item.shortcut || '',
      danger: Boolean(item.danger),
      dotColor: item.dotColor || '',
    };
  });
  const { width, height } = ctx.win.getContentBounds();
  const mw = 236;
  const sepCount = serializable.filter((i) => i.type === 'separator').length;
  const itemCount = serializable.length - sepCount;
  const mh = Math.min(height - 20, itemCount * 32 + sepCount * 9 + 14);
  const x = Math.max(8, Math.min(width - mw - 8, Math.round(clientX)));
  const y = Math.max(8, Math.min(height - mh - 8, Math.round(clientY)));
  ctx.win.contentView.addChildView(ctx.contextMenuView);
  ctx.contextMenuView.setBounds({ x, y, width: mw, height: mh });
  ctx.contextMenuView.setVisible(true);
  ctx.contextMenuVisible = true;
  ctx.contextMenuView.webContents.send('overlay:context-menu-data', {
    items: serializable,
    resolvedTheme: getResolvedTheme(),
  });
  ctx.contextMenuView.webContents.focus();
}

function hideContextMenuOverlay(ctx) {
  if (!ctx || !ctx.contextMenuVisible) return;
  ctx.contextMenuVisible = false;
  if (ctx.contextMenuView && !ctx.win.isDestroyed()) {
    ctx.contextMenuView.setVisible(false);
    try { ctx.win.contentView.removeChildView(ctx.contextMenuView); } catch {}
  }
}

function showGroupEditorOverlay(ctx, group, anchorRect) {
  if (!ctx || ctx.win.isDestroyed() || !group) return;
  hideAllOverlays(ctx, 'groupEditor');
  const { width, height } = ctx.win.getContentBounds();
  const gw = 264;
  const gh = 224;
  const rawX = anchorRect ? anchorRect.x : Math.round((width - gw) / 2);
  const rawY = anchorRect ? anchorRect.y + anchorRect.height + 6 : TOOLBAR_HEIGHT + TABSTRIP_HEIGHT + 4;
  const x = Math.max(10, Math.min(width - gw - 10, Math.round(rawX)));
  const y = Math.max(10, Math.min(height - gh - 10, Math.round(rawY)));
  ctx.win.contentView.addChildView(ctx.groupEditorView);
  ctx.groupEditorView.setBounds({ x, y, width: gw, height: gh });
  ctx.groupEditorView.setVisible(true);
  ctx.groupEditorVisible = true;
  ctx.groupEditorView.webContents.send('overlay:group-editor-data', {
    group,
    resolvedTheme: getResolvedTheme(),
  });
  ctx.groupEditorView.webContents.focus();
}

function hideGroupEditorOverlay(ctx) {
  if (!ctx || !ctx.groupEditorVisible) return;
  ctx.groupEditorVisible = false;
  if (ctx.groupEditorView && !ctx.win.isDestroyed()) {
    ctx.groupEditorView.setVisible(false);
    try { ctx.win.contentView.removeChildView(ctx.groupEditorView); } catch {}
  }
}

function buildCommandPaletteItems(ctx) {
  const items = [
    { id: 'cmd-new-tab', action: 'new-tab', label: 'New Tab', tag: 'Ctrl+T' },
    { id: 'cmd-private', action: 'new-private', label: 'New Private Window', tag: 'Ctrl+Shift+N' },
    { id: 'cmd-split', action: 'split-toggle', label: 'Toggle Split View', tag: 'View' },
    { id: 'cmd-swap-split', action: 'split-swap', label: 'Swap Split Panes', tag: 'View' },
    { id: 'cmd-vertical', action: 'toggle-vertical-tabs', label: store.settings.verticalTabs ? 'Switch to Horizontal Tabs' : 'Switch to Vertical Tabs', tag: 'Layout' },
    { id: 'cmd-force-dark', action: 'toggle-force-dark', label: store.settings.forceDarkWeb ? 'Disable Force Dark Webpages' : 'Enable Force Dark Webpages', tag: 'Theme' },
    { id: 'cmd-ext', action: 'open-extensions', label: 'Open Extensions Manager', tag: 'browser://extensions' },
    { id: 'cmd-ai', action: 'open-ai', label: 'Open Prizm AI Assistant', tag: 'AI' },
    { id: 'cmd-help', action: 'open-help', label: "Open Help & What's New", tag: 'browser://help' },
    { id: 'cmd-reopen', action: 'reopen-tab', label: 'Reopen Closed Tab', tag: 'Ctrl+Shift+T' },
  ];
  for (const id of ctx.tabOrder) {
    const t = ctx.tabs.get(id);
    if (t) items.push({ id: `tab:${id}`, action: 'switch-tab', tabId: id, label: t.title || t.displayUrl || 'Tab', tag: 'Switch Tab' });
  }
  for (const bm of store.bookmarks.slice(0, 20)) {
    items.push({ id: `bm:${bm.id}`, action: 'open-url', url: bm.url, label: bm.title || bm.url, tag: 'Bookmark' });
  }
  return items;
}

function showCommandPaletteOverlay(ctx) {
  if (!ctx || ctx.win.isDestroyed()) return;
  if (ctx.commandPaletteVisible) {
    hideCommandPaletteOverlay(ctx);
    return;
  }
  hideAllOverlays(ctx, 'commandPalette');
  const { width, height } = ctx.win.getContentBounds();
  const pw = Math.min(540, width - 32);
  const ph = Math.min(420, height - 80);
  const x = Math.round((width - pw) / 2);
  const y = Math.min(84, Math.max(TOOLBAR_HEIGHT + 8, Math.round(height * 0.14)));
  ctx.win.contentView.addChildView(ctx.commandPaletteView);
  ctx.commandPaletteView.setBounds({ x, y, width: pw, height: ph });
  ctx.commandPaletteView.setVisible(true);
  ctx.commandPaletteVisible = true;
  ctx.commandPaletteView.webContents.send('overlay:command-palette-data', {
    items: buildCommandPaletteItems(ctx),
    resolvedTheme: getResolvedTheme(),
  });
  ctx.commandPaletteView.webContents.focus();
}

function hideCommandPaletteOverlay(ctx) {
  if (!ctx || !ctx.commandPaletteVisible) return;
  ctx.commandPaletteVisible = false;
  if (ctx.commandPaletteView && !ctx.win.isDestroyed()) {
    ctx.commandPaletteView.setVisible(false);
    try { ctx.win.contentView.removeChildView(ctx.commandPaletteView); } catch {}
  }
}

async function showLensOverlay(ctx) {
  if (!ctx || ctx.win.isDestroyed()) return;
  const tab = ctx.tabs.get(ctx.activeTabId);
  if (!tab || tab.view.webContents.isDestroyed()) return;
  hideAllOverlays(ctx);
  const shot = await tab.view.webContents.capturePage();
  ctx.lensCapturedImage = shot;
  ctx.lensVisible = true;
  ctx.win.contentView.addChildView(ctx.lensView);
  positionInPageOverlays(ctx);
  ctx.lensView.setVisible(true);
  ctx.lensView.webContents.send('overlay:lens-data', { imageDataUrl: shot.toDataURL() });
  ctx.lensView.webContents.focus();
}

function hideLensOverlay(ctx) {
  if (!ctx || !ctx.lensVisible) return;
  ctx.lensVisible = false;
  ctx.lensCapturedImage = null;
  if (ctx.lensView && !ctx.lensView.webContents.isDestroyed()) ctx.lensView.setVisible(false);
}

function showFindOverlay(ctx) {
  if (!ctx || ctx.win.isDestroyed()) return;
  ctx.findVisible = true;
  ctx.layoutState.findBarOpen = true;
  ctx.win.contentView.addChildView(ctx.findView);
  positionInPageOverlays(ctx);
  ctx.findView.setVisible(true);
  ctx.findView.webContents.send('overlay:find-focus', { resolvedTheme: getResolvedTheme() });
  ctx.findView.webContents.focus();
}

function hideFindOverlay(ctx) {
  if (!ctx || !ctx.findVisible) return;
  ctx.findVisible = false;
  ctx.layoutState.findBarOpen = false;
  ctx.findView.setVisible(false);
  const tab = ctx.tabs.get(ctx.activeTabId);
  if (tab && !tab.view.webContents.isDestroyed()) {
    tab.view.webContents.stopFindInPage('clearSelection');
  }
  positionInPageOverlays(ctx);
}

function showTranslateOverlay(ctx) {
  if (!ctx || ctx.win.isDestroyed()) return;
  const tab = ctx.tabs.get(ctx.activeTabId);
  if (!tab || tab.isNewTab || tab.displayUrl.startsWith('browser://')) {
    showToastOverlay(ctx, 'Translate', 'Open a webpage to translate');
    return;
  }
  ctx.translateVisible = true;
  ctx.win.contentView.addChildView(ctx.translateView);
  positionInPageOverlays(ctx);
  ctx.translateView.setVisible(true);
  ctx.translateView.webContents.send('overlay:translate-state', {
    resolvedTheme: getResolvedTheme(),
    sourceLang: tab.translatedFrom || 'auto',
    translated: Boolean(tab.isTranslated),
  });
}

function hideTranslateOverlay(ctx) {
  if (!ctx || !ctx.translateVisible) return;
  ctx.translateVisible = false;
  ctx.translateView.setVisible(false);
}

function showToastOverlay(ctx, title, body = '') {
  if (!ctx || ctx.win.isDestroyed() || !ctx.toastView) return;
  if (ctx.toastTimer) clearTimeout(ctx.toastTimer);
  ctx.toastVisible = true;
  ctx.win.contentView.addChildView(ctx.toastView);
  positionInPageOverlays(ctx);
  ctx.toastView.setVisible(true);
  ctx.toastView.webContents.send('overlay:toast-data', {
    title,
    body,
    resolvedTheme: getResolvedTheme(),
  });
  ctx.toastTimer = setTimeout(() => {
    ctx.toastVisible = false;
    if (ctx.toastView && !ctx.toastView.webContents.isDestroyed()) {
      ctx.toastView.setVisible(false);
    }
  }, 2600);
}

function showTooltipOverlay(ctx, { text, rect }) {
  if (!ctx || ctx.win.isDestroyed() || !ctx.tooltipView || !text || !rect) return;
  const { width, height } = ctx.win.getContentBounds();
  const estWidth = Math.min(300, Math.max(72, text.length * 7 + 26));
  const tipH = 34;
  const x = Math.max(8, Math.min(width - estWidth - 8, Math.round(rect.x + rect.width / 2 - estWidth / 2)));
  const y = rect.y + rect.height + 6 + tipH > height ? Math.max(8, rect.y - tipH - 6) : rect.y + rect.height + 6;
  ctx.win.contentView.addChildView(ctx.tooltipView);
  ctx.tooltipView.setBounds({ x, y, width: estWidth, height: tipH });
  ctx.tooltipView.setVisible(true);
  ctx.tooltipView.webContents.send('overlay:tooltip-data', { text, resolvedTheme: getResolvedTheme() });
}

function hideTooltipOverlay(ctx) {
  if (!ctx || !ctx.tooltipView || ctx.tooltipView.webContents.isDestroyed()) return;
  ctx.tooltipView.setVisible(false);
}

function hideAllOverlays(ctx, except = '') {
  if (except !== 'tabGrid') hideTabGridOverlay(ctx, true);
  if (except !== 'zoomBar') hideZoomBarOverlay(ctx, true);
  if (except !== 'omnibox') hideOmniboxOverlay(ctx);
  if (except !== 'extPopover') hideExtPopover(ctx);
  if (except !== 'capturePopover') hideCapturePopover(ctx);
  if (except !== 'siteInfo') hideSiteInfoOverlay(ctx);
  if (except !== 'contextMenu') hideContextMenuOverlay(ctx);
  if (except !== 'groupEditor') hideGroupEditorOverlay(ctx);
  if (except !== 'commandPalette') hideCommandPaletteOverlay(ctx);
  hideTooltipOverlay(ctx);
}

function showTabGridOverlay(ctx, anchorRect) {
  if (!ctx || ctx.win.isDestroyed()) return;
  if (ctx.tabGridTimer) {
    clearTimeout(ctx.tabGridTimer);
    ctx.tabGridTimer = null;
  }
  hideAllOverlays(ctx, 'tabGrid');

  const { width, height } = ctx.win.getContentBounds();
  const boxWidth = Math.min(460, Math.max(360, width - 32));
  const rows = Math.max(1, Math.ceil((ctx.tabOrder.length + 1) / 3));
  const boxHeight = Math.min(340, Math.max(68, 22 + rows * 50));
  const centerX = anchorRect ? anchorRect.x + anchorRect.width / 2 : width / 2;
  const x = Math.max(12, Math.min(width - boxWidth - 12, Math.round(centerX - boxWidth / 2)));
  const y = TOOLBAR_HEIGHT - 2;

  ctx.win.contentView.addChildView(ctx.tabGridView);
  ctx.tabGridView.setBounds({ x, y, width: boxWidth, height: Math.min(boxHeight, height - y - 12) });
  ctx.tabGridView.setVisible(true);
  ctx.tabGridVisible = true;
  syncOverlaysState(ctx);
  ctx.tabGridView.webContents.send('overlay:tab-grid-animate', 'in');
}

function hideTabGridOverlay(ctx, immediate = false) {
  if (!ctx) return;
  if (ctx.tabGridTimer) {
    clearTimeout(ctx.tabGridTimer);
    ctx.tabGridTimer = null;
  }
  const doHide = () => {
    ctx.tabGridVisible = false;
    if (ctx.tabGridView && !ctx.win.isDestroyed()) {
      ctx.tabGridView.setVisible(false);
      try { ctx.win.contentView.removeChildView(ctx.tabGridView); } catch {}
    }
  };
  if (immediate || !ctx.tabGridVisible) {
    doHide();
  } else {
    if (ctx.tabGridView && !ctx.tabGridView.webContents.isDestroyed()) {
      ctx.tabGridView.webContents.send('overlay:tab-grid-animate', 'out');
    }
    ctx.tabGridTimer = setTimeout(doHide, 190);
  }
}

function showZoomBarOverlay(ctx, anchorRect) {
  if (!ctx || ctx.win.isDestroyed()) return;
  if (ctx.zoomBarTimer) {
    clearTimeout(ctx.zoomBarTimer);
    ctx.zoomBarTimer = null;
  }
  hideAllOverlays(ctx, 'zoomBar');

  const { width } = ctx.win.getContentBounds();
  const boxWidth = 228;
  const boxHeight = 52;
  const rightEdge = anchorRect ? anchorRect.x + anchorRect.width : width - 160;
  const x = Math.max(12, Math.min(width - boxWidth - 12, Math.round(rightEdge - boxWidth + 16)));
  const y = TOOLBAR_HEIGHT - 2;

  ctx.win.contentView.addChildView(ctx.zoomBarView);
  ctx.zoomBarView.setBounds({ x, y, width: boxWidth, height: boxHeight });
  ctx.zoomBarView.setVisible(true);
  ctx.zoomBarVisible = true;
  syncOverlaysState(ctx);
}

function hideZoomBarOverlay(ctx, immediate = false) {
  if (!ctx) return;
  if (ctx.zoomBarTimer) {
    clearTimeout(ctx.zoomBarTimer);
    ctx.zoomBarTimer = null;
  }
  const doHide = () => {
    ctx.zoomBarVisible = false;
    if (ctx.zoomBarView && !ctx.win.isDestroyed()) {
      ctx.zoomBarView.setVisible(false);
      try { ctx.win.contentView.removeChildView(ctx.zoomBarView); } catch {}
    }
  };
  if (immediate) doHide();
  else ctx.zoomBarTimer = setTimeout(doHide, 220);
}

function showExtPopover(ctx, anchorRect) {
  if (!ctx || ctx.win.isDestroyed()) return;
  if (ctx.extPopoverVisible) {
    hideExtPopover(ctx);
    return;
  }
  hideAllOverlays(ctx, 'extPopover');

  const { width, height } = ctx.win.getContentBounds();
  const boxWidth = 310;
  const count = Math.max(1, store.extensions.length);
  const boxHeight = Math.min(420, Math.max(208, 136 + count * 52));
  const rightEdge = anchorRect ? anchorRect.x + anchorRect.width : width - 190;
  const x = Math.max(12, Math.min(width - boxWidth - 12, Math.round(rightEdge - boxWidth + 24)));
  const y = TOOLBAR_HEIGHT - 2;

  ctx.win.contentView.addChildView(ctx.extPopoverView);
  ctx.extPopoverView.setBounds({ x, y, width: boxWidth, height: Math.min(boxHeight, height - y - 12) });
  ctx.extPopoverView.setVisible(true);
  ctx.extPopoverVisible = true;
  syncOverlaysState(ctx);
}

function hideExtPopover(ctx) {
  if (!ctx) return;
  ctx.extPopoverVisible = false;
  if (ctx.extPopoverView && !ctx.win.isDestroyed()) {
    ctx.extPopoverView.setVisible(false);
    try { ctx.win.contentView.removeChildView(ctx.extPopoverView); } catch {}
  }
}

function showCapturePopover(ctx) {
  if (!ctx || ctx.win.isDestroyed()) return;
  if (ctx.capturePopoverVisible) {
    hideCapturePopover(ctx);
    return;
  }
  hideAllOverlays(ctx, 'capturePopover');

  const { width, height } = ctx.win.getContentBounds();
  const boxWidth = 320;
  const boxHeight = 264;
  const x = Math.max(12, Math.round((width - boxWidth) / 2));
  const y = Math.max(TOOLBAR_HEIGHT + 12, Math.round((height - boxHeight) / 3));

  ctx.win.contentView.addChildView(ctx.capturePopoverView);
  ctx.capturePopoverView.setBounds({ x, y, width: boxWidth, height: boxHeight });
  ctx.capturePopoverView.setVisible(true);
  ctx.capturePopoverVisible = true;
  syncOverlaysState(ctx);
}

function hideCapturePopover(ctx) {
  if (!ctx) return;
  ctx.capturePopoverVisible = false;
  if (ctx.capturePopoverView && !ctx.win.isDestroyed()) {
    ctx.capturePopoverView.setVisible(false);
    try { ctx.win.contentView.removeChildView(ctx.capturePopoverView); } catch {}
  }
}

function buildOmniboxSuggestions(query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return [];

  const suggestions = [];
  const seenUrls = new Set();

  const looksLikeUrl =
    /^(https?|file):\/\//i.test(q) ||
    /^localhost(:\d+)?/i.test(q) ||
    (!/\s/.test(q) && /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(q));

  const engineName = store.settings.searchEngine || 'google';
  const capEngine = engineName.charAt(0).toUpperCase() + engineName.slice(1);

  suggestions.push(
    looksLikeUrl
      ? { type: 'url', title: query.trim(), url: resolveInputToUrl(query), subtitle: 'Go to site' }
      : { type: 'search', title: query.trim(), url: resolveInputToUrl(query), subtitle: `Search ${capEngine}` }
  );

  for (const bm of store.bookmarks) {
    if (suggestions.length >= 8) break;
    if ((bm.title || '').toLowerCase().includes(q) || (bm.url || '').toLowerCase().includes(q)) {
      if (!seenUrls.has(bm.url)) {
        seenUrls.add(bm.url);
        suggestions.push({
          type: 'bookmark',
          title: bm.title || bm.url,
          url: bm.url,
          favicon: bm.favicon || '',
          subtitle: bm.url,
        });
      }
    }
  }

  for (const h of store.history) {
    if (suggestions.length >= 8) break;
    if ((h.title || '').toLowerCase().includes(q) || (h.url || '').toLowerCase().includes(q)) {
      if (!seenUrls.has(h.url)) {
        seenUrls.add(h.url);
        suggestions.push({ type: 'history', title: h.title || h.url, url: h.url, subtitle: h.url });
      }
    }
  }

  return suggestions;
}

function showOmniboxOverlay(ctx, { query, anchorRect }) {
  if (!ctx || ctx.win.isDestroyed()) return;
  const items = buildOmniboxSuggestions(query);
  if (items.length === 0) {
    hideOmniboxOverlay(ctx);
    return;
  }
  hideAllOverlays(ctx, 'omnibox');

  const { width, height } = ctx.win.getContentBounds();
  const boxWidth = anchorRect ? Math.max(320, anchorRect.width) : 540;
  const boxHeight = Math.min(340, 14 + items.length * 42);
  const x = anchorRect ? Math.max(12, Math.min(width - boxWidth - 12, anchorRect.x)) : Math.round((width - boxWidth) / 2);
  const y = TOOLBAR_HEIGHT - 4;

  ctx.win.contentView.addChildView(ctx.omniboxView);
  ctx.omniboxView.setBounds({ x, y, width: boxWidth, height: Math.min(boxHeight, height - y - 12) });
  ctx.omniboxView.setVisible(true);
  ctx.omniboxVisible = true;
  ctx.omniboxView.webContents.send('overlay:omnibox-data', {
    items,
    resolvedTheme: getResolvedTheme(),
  });
}

function hideOmniboxOverlay(ctx) {
  if (!ctx) return;
  ctx.omniboxVisible = false;
  if (ctx.omniboxView && !ctx.win.isDestroyed()) {
    ctx.omniboxView.setVisible(false);
    try { ctx.win.contentView.removeChildView(ctx.omniboxView); } catch {}
  }
}

/* ---------------- Tab Lifecycle ---------------- */

function syncTabNavCapabilities(tab) {
  if (!tab || tab.view.webContents.isDestroyed()) return;
  const nav = tab.view.webContents.navigationHistory;
  tab.canGoBack = nav ? nav.canGoBack() : tab.view.webContents.canGoBack();
  tab.canGoForward = nav ? nav.canGoForward() : tab.view.webContents.canGoForward();
}

function recordHistory(title, url, isIncognito) {
  if (
    isIncognito ||
    !url ||
    isInternalPage(url, NEWTAB_FILE) ||
    isInternalPage(url, ERROR_FILE) ||
    isInternalPage(url, HELP_FILE) ||
    isInternalPage(url, EXTENSIONS_FILE) ||
    isInternalPage(url, AI_CHAT_FILE)
  ) {
    return;
  }
  const entry = {
    id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: title || url,
    url,
    visitedAt: Date.now(),
  };
  if (store.history.length > 0 && store.history[0].url === url) {
    store.history[0] = { ...store.history[0], title: entry.title, visitedAt: entry.visitedAt };
  } else {
    store.history.unshift(entry);
    if (store.history.length > 1000) store.history.length = 1000;
  }
  saveHistory();
  broadcastToAllWindows('history:updated', store.history);
}

function reloadTab(tab) {
  if (!tab || tab.view.webContents.isDestroyed()) return;
  if (tab.failedUrl) {
    const ctx = getContextFromSender(tab.view.webContents);
    loadUrlInTab(ctx, tab, tab.failedUrl);
  } else {
    tab.view.webContents.reload();
  }
}

function reopenLastClosedTab(ctx) {
  const last = ctx.closedTabsStack.pop();
  if (!last) return;
  createTab(ctx, last.url || buildNewTabUrl(ctx.isPrivate), { activate: true });
}

function setTabZoom(ctx, tab, factor) {
  if (!tab || tab.view.webContents.isDestroyed()) return;
  const clamped = Math.max(0.3, Math.min(3.0, Number(factor.toFixed(2))));
  tab.view.webContents.setZoomFactor(clamped);
  emitTabsState(ctx);
}

function openTabDevTools(tab, inspectPoint = null) {
  if (!tab || tab.view.webContents.isDestroyed()) return;
  const wc = tab.view.webContents;
  const mode = ['right', 'bottom', 'detach'].includes(store.settings.devtoolsMode)
    ? store.settings.devtoolsMode
    : 'right';

  if (!wc.isDevToolsOpened()) wc.openDevTools({ mode });
  if (inspectPoint) {
    setImmediate(() => {
      if (!wc.isDestroyed()) wc.inspectElement(inspectPoint.x, inspectPoint.y);
    });
  }
}

function createShortcutHandler(ctx) {
  return (event, input) => {
    if (input.type !== 'keyDown') return;

    const ctrl = input.control || input.meta;
    const shift = input.shift;
    const alt = input.alt;
    const key = (input.key || '').toLowerCase();

    if (ctrl && !shift && !alt && key === 't') {
      event.preventDefault();
      createTab(ctx, buildNewTabUrl(ctx.isPrivate), { activate: true });
      return;
    }
    if (ctrl && shift && !alt && key === 'n') {
      event.preventDefault();
      createBrowserWindow({ isPrivate: true });
      return;
    }
    if (ctrl && !shift && !alt && key === 'k') {
      event.preventDefault();
      showCommandPaletteOverlay(ctx);
      return;
    }
    if (ctrl && shift && !alt && key === 't') {
      event.preventDefault();
      reopenLastClosedTab(ctx);
      return;
    }
    if (ctrl && !shift && !alt && key === 'w') {
      event.preventDefault();
      if (ctx.activeTabId) closeTab(ctx, ctx.activeTabId);
      return;
    }
    if (ctrl && !shift && !alt && key === 'l') {
      event.preventDefault();
      sendToWin(ctx, 'chrome:focus-url');
      return;
    }
    if ((ctrl && !shift && !alt && key === 'r') || (!ctrl && !shift && !alt && input.key === 'F5')) {
      event.preventDefault();
      const tab = ctx.tabs.get(ctx.activeTabId);
      if (tab) reloadTab(tab);
      return;
    }
    if (ctrl && !alt && key === 'tab') {
      event.preventDefault();
      if (ctx.tabOrder.length > 1 && ctx.activeTabId) {
        const idx = ctx.tabOrder.indexOf(ctx.activeTabId);
        const nextIdx = shift
          ? (idx - 1 + ctx.tabOrder.length) % ctx.tabOrder.length
          : (idx + 1) % ctx.tabOrder.length;
        activateTab(ctx, ctx.tabOrder[nextIdx]);
      }
      return;
    }
    if (ctrl && !shift && !alt && key === 'f') {
      event.preventDefault();
      if (ctx.findVisible) hideFindOverlay(ctx);
      else showFindOverlay(ctx);
      return;
    }
    if (ctrl && !shift && !alt && key === 'p') {
      event.preventDefault();
      const tab = ctx.tabs.get(ctx.activeTabId);
      if (tab && !tab.view.webContents.isDestroyed()) tab.view.webContents.print();
      return;
    }
    if (!ctrl && !shift && !alt && input.key === 'Escape') {
      hideAllOverlays(ctx);
      if (ctx.findVisible) {
        event.preventDefault();
        hideFindOverlay(ctx);
      }
      if (ctx.translateVisible) {
        event.preventDefault();
        hideTranslateOverlay(ctx);
      }
      return;
    }
    if (alt && !ctrl && !shift && input.key === 'ArrowLeft') {
      event.preventDefault();
      const tab = ctx.tabs.get(ctx.activeTabId);
      if (tab && tab.canGoBack) tab.view.webContents.goBack();
      return;
    }
    if (alt && !ctrl && !shift && input.key === 'ArrowRight') {
      event.preventDefault();
      const tab = ctx.tabs.get(ctx.activeTabId);
      if (tab && tab.canGoForward) tab.view.webContents.goForward();
      return;
    }
    if (ctrl && !alt && (key === '=' || key === '+')) {
      event.preventDefault();
      const tab = ctx.tabs.get(ctx.activeTabId);
      if (tab) setTabZoom(ctx, tab, tab.view.webContents.getZoomFactor() + 0.1);
      return;
    }
    if (ctrl && !alt && key === '-') {
      event.preventDefault();
      const tab = ctx.tabs.get(ctx.activeTabId);
      if (tab) setTabZoom(ctx, tab, tab.view.webContents.getZoomFactor() - 0.1);
      return;
    }
    if (ctrl && !alt && key === '0') {
      event.preventDefault();
      const tab = ctx.tabs.get(ctx.activeTabId);
      if (tab) setTabZoom(ctx, tab, 1.0);
      return;
    }
    if (!ctrl && !shift && !alt && input.key === 'F1') {
      event.preventDefault();
      createTab(ctx, buildHelpUrl(), { activate: true });
      return;
    }
    if (!ctrl && !shift && !alt && input.key === 'F12') {
      event.preventDefault();
      const tab = ctx.tabs.get(ctx.activeTabId);
      if (tab && !tab.view.webContents.isDestroyed()) {
        if (tab.view.webContents.isDevToolsOpened()) tab.view.webContents.closeDevTools();
        else openTabDevTools(tab);
      }
      return;
    }
    if (!ctrl && !shift && !alt && input.key === 'F11') {
      event.preventDefault();
      if (!ctx.win.isDestroyed()) ctx.win.setFullScreen(!ctx.win.isFullScreen());
    }
  };
}

function attachWebContentsListeners(ctx, tab) {
  const wc = tab.view.webContents;

  wc.on('before-input-event', createShortcutHandler(ctx));

  wc.on('focus', () => {
    if (Array.isArray(ctx.splitOrder) && ctx.splitOrder.length === 2 && ctx.splitOrder.includes(tab.id) && ctx.activeTabId !== tab.id) {
      activateTab(ctx, tab.id);
    }
  });

  wc.on('will-navigate', (event, navUrl) => {
    if (tab.isExtensions && !isInternalPage(navUrl, EXTENSIONS_FILE)) {
      event.preventDefault();
      createTab(ctx, navUrl, { activate: true, insertAfterTabId: tab.id });
    }
  });

  wc.on('zoom-changed', (_event, zoomDirection) => {
    setTabZoom(ctx, tab, wc.getZoomFactor() + (zoomDirection === 'in' ? 0.1 : -0.1));
  });

  wc.setWindowOpenHandler(({ url }) => {
    if (url && /^https?:/i.test(url)) {
      createTab(ctx, url, { activate: true, insertAfterTabId: tab.id, group: tab.group });
    }
    return { action: 'deny' };
  });

  wc.on('did-start-loading', () => {
    tab.isLoading = true;
    emitTabsState(ctx);
  });

  wc.on('did-stop-loading', () => {
    tab.isLoading = false;
    syncTabNavCapabilities(tab);
    emitTabsState(ctx);
  });

  wc.on('did-finish-load', () => {
    tab.darkCssKey = null;
    applyForceDarkToTab(tab);
  });

  wc.on('page-title-updated', (_event, title) => {
    if (!tab.isNewTab && !isInternalPage(wc.getURL(), ERROR_FILE)) {
      tab.title = title || tab.displayUrl || 'Untitled';
      emitTabsState(ctx);
    }
  });

  wc.on('page-favicon-updated', async (_event, favicons) => {
    if (Array.isArray(favicons) && favicons.length > 0 && !tab.isNewTab) {
      const nextFavicon = favicons[0];
      if (tab.favicon !== nextFavicon) {
        tab.favicon = nextFavicon;
        emitTabsState(ctx);
        const { rgb1, rgb2 } = await extractFaviconGradient(nextFavicon);
        if (ctx.tabs.has(tab.id)) {
          tab.accentRgb = rgb1;
          tab.accentRgb2 = rgb2;
          emitTabsState(ctx);
        }
      }
    }
  });

  wc.on('media-started-playing', () => emitTabsState(ctx));
  wc.on('media-paused', () => emitTabsState(ctx));

  const handleNavigation = (navUrl) => {
    if (isInternalPage(navUrl, NEWTAB_FILE)) {
      tab.isNewTab = true;
      tab.failedUrl = null;
      tab.title = ctx.isPrivate ? 'Private Window' : 'New Tab';
      tab.displayUrl = '';
      tab.favicon = '';
      tab.accentRgb = ctx.isPrivate ? '139, 92, 246' : '86, 130, 239';
      tab.accentRgb2 = ctx.isPrivate ? '168, 85, 247' : '0, 72, 255';
    } else if (isInternalPage(navUrl, HELP_FILE)) {
      tab.isNewTab = false;
      tab.failedUrl = null;
      tab.title = "Help & What's New";
      tab.displayUrl = 'browser://help';
      tab.favicon = '';
      tab.accentRgb = '86, 130, 239';
      tab.accentRgb2 = '0, 72, 255';
    } else if (isInternalPage(navUrl, EXTENSIONS_FILE)) {
      tab.isNewTab = false;
      tab.failedUrl = null;
      tab.title = 'Extensions';
      tab.displayUrl = 'browser://extensions';
      tab.favicon = '';
      tab.accentRgb = '86, 130, 239';
      tab.accentRgb2 = '0, 72, 255';
    } else if (isInternalPage(navUrl, AI_CHAT_FILE)) {
      tab.isNewTab = false;
      tab.failedUrl = null;
      tab.title = 'Prizm AI';
      tab.displayUrl = 'browser://ai';
      tab.favicon = '';
      tab.accentRgb = '86, 130, 239';
      tab.accentRgb2 = '0, 72, 255';
    } else if (isInternalPage(navUrl, ERROR_FILE)) {
      tab.isNewTab = false;
      tab.title = 'Page Load Error';
      tab.favicon = '';
      tab.accentRgb = '239, 68, 68';
      tab.accentRgb2 = '249, 115, 22';
    } else {
      tab.isNewTab = false;
      tab.failedUrl = null;
      tab.displayUrl = navUrl;
      tab.title = wc.getTitle() || navUrl;
      recordHistory(tab.title, navUrl, ctx.isPrivate);
    }
    syncTabNavCapabilities(tab);
    emitTabsState(ctx);
  };

  wc.on('did-navigate', (_event, url) => handleNavigation(url));
  wc.on('did-navigate-in-page', (_event, url, isMainFrame) => {
    if (isMainFrame) handleNavigation(url);
  });

  wc.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL, isMainFrame) => {
    if (!isMainFrame || errorCode === -3) return;
    if (isInternalPage(validatedURL, ERROR_FILE)) return;

    tab.isLoading = false;
    tab.isNewTab = false;
    tab.failedUrl = validatedURL;
    tab.displayUrl = validatedURL;
    tab.title = 'Unable to Load';
    tab.favicon = '';
    tab.accentRgb = '239, 68, 68';
    tab.accentRgb2 = '249, 115, 22';

    const params = new URLSearchParams({
      url: validatedURL || '',
      code: String(errorCode),
      desc: errorDescription || 'Failed to load page',
      theme: getResolvedTheme(),
    });
    wc.loadURL(`file://${ERROR_FILE.replace(/\\/g, '/')}?${params.toString()}`);
    emitTabsState(ctx);
  });

  wc.on('update-target-url', (_event, url) => {
    if (tab.id === ctx.activeTabId || (Array.isArray(ctx.splitOrder) && ctx.splitOrder.includes(tab.id))) {
      showLinkPreview(ctx, url);
    }
  });

  wc.on('found-in-page', (_event, result) => {
    if (tab.id === ctx.activeTabId && (!tab.lastFindRequestId || result.requestId === tab.lastFindRequestId)) {
      if (ctx.findView && !ctx.findView.webContents.isDestroyed()) {
        ctx.findView.webContents.send('find:result', {
          activeMatchOrdinal: result.activeMatchOrdinal,
          matches: result.matches,
        });
      }
    }
  });

  wc.on('context-menu', (_event, params) => {
    const template = [];
    if (params.linkURL) {
      template.push(
        {
          label: 'Open Link in New Tab',
          click: () => createTab(ctx, params.linkURL, { activate: true, insertAfterTabId: tab.id }),
        },
        {
          label: 'Open Link in Private Window',
          click: () => createBrowserWindow({ isPrivate: true, initialUrl: params.linkURL }),
        },
        {
          label: 'Copy Link Address',
          click: () => clipboard.writeText(params.linkURL),
        },
        { type: 'separator' }
      );
    }
    if (params.mediaType === 'image' && params.srcURL) {
      template.push({
        label: 'Search Image with Google Lens',
        click: () => createTab(ctx, `https://lens.google.com/uploadbyurl?url=${encodeURIComponent(params.srcURL)}`, { activate: true }),
      });
    }
    if (tab.displayUrl && /^https?:/i.test(tab.displayUrl)) {
      template.push(
        {
          label: 'Translate Page...',
          click: () => showTranslateOverlay(ctx),
        },
        {
          label: 'Toggle Reader Mode',
          click: () => toggleReaderModeInTab(ctx, tab),
        },
        { type: 'separator' }
      );
    }
    template.push(
      { label: 'Back', enabled: tab.canGoBack, click: () => wc.goBack() },
      { label: 'Forward', enabled: tab.canGoForward, click: () => wc.goForward() },
      { label: 'Reload', click: () => reloadTab(tab) },
      { type: 'separator' }
    );
    if (params.isEditable) {
      template.push(
        { label: 'Cut', shortcut: 'Ctrl+X', click: () => wc.cut() },
        { label: 'Copy', shortcut: 'Ctrl+C', click: () => wc.copy() },
        { label: 'Paste', shortcut: 'Ctrl+V', click: () => wc.paste() },
        { label: 'Select All', shortcut: 'Ctrl+A', click: () => wc.selectAll() },
        { type: 'separator' }
      );
    } else if (params.selectionText) {
      template.push({ label: 'Copy', shortcut: 'Ctrl+C', click: () => wc.copy() }, { type: 'separator' });
    }
    template.push(
      {
        label: 'Google Lens (Select Area)',
        click: () => showLensOverlay(ctx),
      },
      {
        label: 'Capture Page...',
        click: () => showCapturePopover(ctx),
      },
      {
        label: 'Inspect Element',
        shortcut: 'F12',
        click: () => openTabDevTools(tab, { x: params.x, y: params.y }),
      }
    );

    const b = getViewportBounds(ctx);
    showContextMenuOverlay(ctx, template, b.x + params.x, b.y + params.y);
  });
}

function loadUrlInTab(ctx, tab, targetUrl) {
  if (!tab || tab.view.webContents.isDestroyed()) return;
  const resolved = targetUrl ? resolveInputToUrl(targetUrl, ctx?.isPrivate) : buildNewTabUrl(ctx?.isPrivate);
  const nextIsExt = isInternalPage(resolved, EXTENSIONS_FILE);
  if (ctx && tab.isExtensions && !nextIsExt) {
    createTab(ctx, resolved, { activate: true, insertAfterTabId: tab.id });
    return;
  }
  if (ctx && !tab.isExtensions && nextIsExt) {
    const newId = createTab(ctx, resolved, { activate: true, insertAfterTabId: tab.id });
    if (tab.isNewTab && ctx.tabOrder.length > 1) closeTab(ctx, tab.id);
    return newId;
  }
  tab.failedUrl = null;
  tab.displayUrl = isInternalPage(resolved, NEWTAB_FILE)
    ? ''
    : isInternalPage(resolved, HELP_FILE)
    ? 'browser://help'
    : nextIsExt
    ? 'browser://extensions'
    : isInternalPage(resolved, AI_CHAT_FILE)
    ? 'browser://ai'
    : resolved;
  tab.view.webContents.loadURL(resolved).catch((err) => {
    if (err && err.errno !== -3) console.error('loadURL error:', err);
  });
}

function createTab(ctx, initialUrl, options = {}) {
  if (!ctx || ctx.win.isDestroyed()) return null;

  const id = `tab-${++tabCounter}`;
  const targetUrl = initialUrl ? resolveInputToUrl(initialUrl, ctx.isPrivate) : buildNewTabUrl(ctx.isPrivate);
  const isNewTab = isInternalPage(targetUrl, NEWTAB_FILE);
  const isExtensionsPage = isInternalPage(targetUrl, EXTENSIONS_FILE);

  const webPreferences = {
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: !isExtensionsPage,
    backgroundThrottling: false,
  };
  if (isExtensionsPage) {
    webPreferences.preload = path.join(__dirname, 'preload.js');
  } else if (ctx.isPrivate) {
    webPreferences.session = ctx.privateSession;
  } else if (ctx.activeWorkspace && ctx.activeWorkspace !== 'personal') {
    const wsSess = session.fromPartition(`persist:workspace-${ctx.activeWorkspace}`);
    const cleanUa = session.defaultSession.getUserAgent();
    wsSess.setUserAgent(cleanUa);
    webPreferences.session = wsSess;
  }

  const view = new WebContentsView({ webPreferences });

  const tab = {
    id,
    view,
    title: isNewTab ? (ctx.isPrivate ? 'Private Window' : 'New Tab') : isExtensionsPage ? 'Extensions' : 'Loading...',
    displayUrl: isNewTab ? '' : targetUrl,
    favicon: '',
    accentRgb: ctx.isPrivate ? '139, 92, 246' : '86, 130, 239',
    accentRgb2: ctx.isPrivate ? '168, 85, 247' : '0, 72, 255',
    isLoading: !isNewTab,
    canGoBack: false,
    canGoForward: false,
    isNewTab,
    isExtensions: isExtensionsPage,
    isIncognito: ctx.isPrivate,
    isPinned: Boolean(options.isPinned),
    group: options.group || null,
    failedUrl: null,
  };

  ctx.tabs.set(id, tab);
  if (options.insertAfterTabId && ctx.tabOrder.includes(options.insertAfterTabId)) {
    const idx = ctx.tabOrder.indexOf(options.insertAfterTabId);
    ctx.tabOrder.splice(idx + 1, 0, id);
  } else {
    ctx.tabOrder.push(id);
  }

  ctx.win.contentView.addChildView(view);
  view.setVisible(false);
  if (!ctx.isPrivate && chromeExtensions) {
    try { chromeExtensions.addTab(view.webContents, ctx.win); } catch {}
  }
  attachWebContentsListeners(ctx, tab);
  loadUrlInTab(ctx, tab, targetUrl);

  if (options.activate !== false) activateTab(ctx, id);
  else emitTabsState(ctx);
  return id;
}

function activateTab(ctx, tabId) {
  const target = ctx.tabs.get(tabId);
  if (!target) return;

  syncSplitState(ctx);
  for (const [id, tab] of ctx.tabs.entries()) {
    tab.view.setVisible(id === tabId || ctx.splitOrder.includes(id));
  }
  ctx.activeTabId = tabId;
  syncSplitState(ctx);
  if (!ctx.isPrivate && chromeExtensions && !target.view.webContents.isDestroyed()) {
    try { chromeExtensions.selectTab(target.view.webContents); } catch {}
  }
  updateActiveViewBounds(ctx, true);

  // Keep any active overlay on top
  if (ctx.tabGridVisible) ctx.win.contentView.addChildView(ctx.tabGridView);
  if (ctx.zoomBarVisible) ctx.win.contentView.addChildView(ctx.zoomBarView);
  if (ctx.omniboxVisible) ctx.win.contentView.addChildView(ctx.omniboxView);
  if (ctx.extPopoverVisible) ctx.win.contentView.addChildView(ctx.extPopoverView);
  if (ctx.capturePopoverVisible) ctx.win.contentView.addChildView(ctx.capturePopoverView);
  if (ctx.findVisible) ctx.win.contentView.addChildView(ctx.findView);
  if (ctx.translateVisible) ctx.win.contentView.addChildView(ctx.translateView);
  if (ctx.toastVisible) ctx.win.contentView.addChildView(ctx.toastView);
  if (ctx.groupEditorVisible) ctx.win.contentView.addChildView(ctx.groupEditorView);
  if (ctx.commandPaletteVisible) ctx.win.contentView.addChildView(ctx.commandPaletteView);

  emitTabsState(ctx);
}

function closeTab(ctx, tabId) {
  const tab = ctx.tabs.get(tabId);
  if (!tab) return;

  if (!ctx.isPrivate && tab.displayUrl && !tab.displayUrl.startsWith('browser://')) {
    ctx.closedTabsStack.push({ url: tab.displayUrl, title: tab.title });
    if (ctx.closedTabsStack.length > 25) ctx.closedTabsStack.shift();
  }

  if (Array.isArray(ctx.splitOrder) && ctx.splitOrder.includes(tabId)) {
    ctx.splitOrder = [];
    ctx.splitTabId = null;
  }

  const idx = ctx.tabOrder.indexOf(tabId);
  if (idx !== -1) ctx.tabOrder.splice(idx, 1);
  ctx.tabs.delete(tabId);

  if (!ctx.win.isDestroyed()) ctx.win.contentView.removeChildView(tab.view);
  if (!tab.view.webContents.isDestroyed()) tab.view.webContents.close();

  if (ctx.tabOrder.length === 0) {
    ctx.activeTabId = null;
    createTab(ctx, buildNewTabUrl(ctx.isPrivate), { activate: true });
    return;
  }

  if (ctx.activeTabId === tabId) {
    const nextIdx = Math.min(idx, ctx.tabOrder.length - 1);
    activateTab(ctx, ctx.tabOrder[nextIdx]);
  } else {
    updateActiveViewBounds(ctx, true);
    emitTabsState(ctx);
  }
}

function sortPinnedFirst(ctx) {
  const pinned = ctx.tabOrder.filter((id) => ctx.tabs.get(id)?.isPinned);
  const unpinned = ctx.tabOrder.filter((id) => !ctx.tabs.get(id)?.isPinned);
  ctx.tabOrder.length = 0;
  ctx.tabOrder.push(...pinned, ...unpinned);
  emitTabsState(ctx);
}

/* ---------------- Privacy, Downloads & Advanced Capture ---------------- */

function setupPrivacyShield() {
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    if (!store.settings.adBlockEnabled || details.resourceType === 'mainFrame') {
      return callback({});
    }
    try {
      const host = new URL(details.url).hostname.toLowerCase();
      const matched = AD_TRACKER_DOMAINS.some(
        (domain) => host === domain || host.endsWith(`.${domain}`)
      );
      if (matched) {
        blockedCount += 1;
        broadcastToAllWindows('privacy:blocked-count', blockedCount);
        return callback({ cancel: true });
      }
    } catch {
      // ignore
    }
    return callback({});
  });
}

function setupDownloads() {
  session.defaultSession.on('will-download', (_event, item) => {
    const now = Date.now();
    const dl = {
      id: `dl-${now}-${Math.random().toString(36).slice(2, 6)}`,
      filename: item.getFilename(),
      url: item.getURL(),
      totalBytes: item.getTotalBytes(),
      receivedBytes: 0,
      speedBytesPerSec: 0,
      state: 'progressing',
      savePath: '',
      startedAt: now,
      completedAt: null,
      unread: true,
    };
    let lastBytes = 0;
    let lastTime = now;

    downloads.unshift(dl);
    if (downloads.length > 100) downloads.length = 100;
    broadcastToAllWindows('downloads:updated', downloads);
    showBrowserNotification('Download Started', dl.filename);

    item.on('updated', (_e, state) => {
      const t = Date.now();
      const received = item.getReceivedBytes();
      const dt = (t - lastTime) / 1000;
      if (dt >= 0.35) {
        dl.speedBytesPerSec = Math.max(0, Math.round((received - lastBytes) / dt));
        lastBytes = received;
        lastTime = t;
      }
      dl.receivedBytes = received;
      dl.totalBytes = item.getTotalBytes();
      dl.savePath = item.getSavePath() || dl.savePath;
      dl.state = state === 'interrupted' ? 'interrupted' : 'progressing';
      broadcastToAllWindows('downloads:updated', downloads);
    });

    item.once('done', (_e, state) => {
      const finishedAt = Date.now();
      dl.receivedBytes = item.getReceivedBytes();
      dl.totalBytes = item.getTotalBytes() || dl.receivedBytes;
      dl.savePath = item.getSavePath() || dl.savePath;
      dl.state = state;
      dl.completedAt = finishedAt;
      const totalSec = Math.max(0.25, (finishedAt - dl.startedAt) / 1000);
      dl.speedBytesPerSec = Math.round(dl.receivedBytes / totalSec);
      dl.unread = true;
      saveDownloads();
      broadcastToAllWindows('downloads:updated', downloads);
      if (state === 'completed') showBrowserNotification('Download Complete', dl.filename);
    });
  });
}

async function performPageCapture(ctx, { mode = 'visible', quality = 'high' } = {}) {
  const tab = ctx.tabs.get(ctx.activeTabId);
  if (!tab || tab.view.webContents.isDestroyed()) return { ok: false };
  const wc = tab.view.webContents;

  const ext = quality === 'high' ? 'png' : 'jpg';
  const jpegQ = quality === 'low' ? 55 : 82;
  const downloadsDir = app.getPath('downloads');
  const safeName = `CustomBrowser-${mode === 'full' ? 'FullPage' : 'Capture'}-${Date.now()}.${ext}`;
  const dest = path.join(downloadsDir, safeName);

  try {
    let buffer;
    if (mode === 'full') {
      wc.debugger.attach('1.3');
      try {
        const res = await wc.debugger.sendCommand('Page.captureScreenshot', {
          format: quality === 'high' ? 'png' : 'jpeg',
          quality: quality === 'high' ? undefined : jpegQ,
          captureBeyondViewport: true,
          fromSurface: true,
        });
        buffer = Buffer.from(res.data, 'base64');
      } finally {
        try { wc.debugger.detach(); } catch {}
      }
    } else {
      const image = await wc.capturePage();
      buffer = quality === 'high' ? image.toPNG() : image.toJPEG(jpegQ);
    }

    await fs.promises.writeFile(dest, buffer);
    const bufStat = await fs.promises.stat(dest);
    const now = Date.now();

    downloads.unshift({
      id: `dl-${now}-${Math.random().toString(36).slice(2, 6)}`,
      filename: safeName,
      url: tab.displayUrl || 'New Tab',
      totalBytes: bufStat.size,
      receivedBytes: bufStat.size,
      speedBytesPerSec: bufStat.size,
      state: 'completed',
      savePath: dest,
      startedAt: now,
      completedAt: now,
      unread: true,
    });
    saveDownloads();
    broadcastToAllWindows('downloads:updated', downloads);
    showBrowserNotification('Screenshot Saved', safeName);
    return { ok: true, path: dest };
  } catch (err) {
    console.error('Capture failed:', err);
    return { ok: false, error: err.message };
  }
}

/* ---------------- Extensions & Browser Import ---------------- */

function readExtensionManifest(dirPath) {
  const manifestPath = path.join(dirPath, 'manifest.json');
  if (!fs.existsSync(manifestPath)) return null;
  try {
    const raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    let name = raw.name || path.basename(dirPath);
    if (name.startsWith('__MSG_')) {
      const msgKey = name.slice(6, -2);
      const localeCandidates = [
        path.join(dirPath, '_locales', 'en', 'messages.json'),
        path.join(dirPath, '_locales', 'en_US', 'messages.json'),
      ];
      for (const lp of localeCandidates) {
        if (fs.existsSync(lp)) {
          try {
            const msgs = JSON.parse(fs.readFileSync(lp, 'utf8'));
            const match = msgs[msgKey] || msgs[msgKey.toLowerCase()];
            if (match && match.message) {
              name = match.message;
              break;
            }
          } catch {}
        }
      }
    }
    return {
      name,
      version: raw.version || '1.0',
      description: raw.description && !raw.description.startsWith('__MSG_') ? raw.description : '',
      manifestVersion: raw.manifest_version || 3,
    };
  } catch {
    return null;
  }
}

async function loadExtensionEntry(entry) {
  if (!entry || !entry.path || !fs.existsSync(entry.path)) {
    return { ok: false, error: 'Extension folder not found on disk' };
  }
  try {
    const loaded = await session.defaultSession.extensions.loadExtension(entry.path, { allowFileAccess: true });
    entry.runtimeId = loaded.id;
    entry.name = loaded.name || entry.name;
    entry.version = loaded.version || entry.version;
    entry.error = '';
    return { ok: true, extension: entry };
  } catch (err) {
    entry.error = err.message || 'Failed to load extension';
    return { ok: false, error: entry.error };
  }
}

async function restoreSavedExtensions() {
  for (const ext of store.extensions) {
    if (ext.enabled) {
      const res = await loadExtensionEntry(ext);
      if (!res.ok) ext.enabled = false;
    }
  }
  saveExtensions();
}

async function installExtensionFromFolder(sourceDir, copyToUserData = false) {
  const meta = readExtensionManifest(sourceDir);
  if (!meta) return { ok: false, error: 'Selected folder does not contain a valid manifest.json' };

  let targetDir = path.resolve(sourceDir);
  if (copyToUserData) {
    const extRoot = path.join(app.getPath('userData'), 'extensions');
    const folderId = `${meta.name.replace(/[^a-zA-Z0-9_-]/g, '_')}-${Date.now()}`;
    targetDir = path.join(extRoot, folderId);
    await fs.promises.cp(sourceDir, targetDir, { recursive: true });
  }

  const existing = store.extensions.find((e) => path.resolve(e.path).toLowerCase() === targetDir.toLowerCase());
  if (existing) {
    existing.enabled = true;
    await loadExtensionEntry(existing);
    saveExtensions();
    broadcastToAllWindows('extensions:updated', store.extensions);
    return { ok: true, extension: existing };
  }

  const entry = {
    id: `ext-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: meta.name,
    version: meta.version,
    description: meta.description,
    path: targetDir,
    enabled: true,
    pinned: false,
    runtimeId: '',
    error: '',
  };

  const res = await loadExtensionEntry(entry);
  if (!res.ok) return res;

  store.extensions.unshift(entry);
  saveExtensions();
  broadcastToAllWindows('extensions:updated', store.extensions);
  showBrowserNotification('Extension Enabled', entry.name);
  return { ok: true, extension: entry };
}

function getBrowserSearchRoots() {
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
  const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');

  return [
    { id: 'chrome', name: 'Google Chrome', userDataDir: path.join(localAppData, 'Google', 'Chrome', 'User Data') },
    { id: 'edge', name: 'Microsoft Edge', userDataDir: path.join(localAppData, 'Microsoft', 'Edge', 'User Data') },
    { id: 'brave', name: 'Brave Browser', userDataDir: path.join(localAppData, 'BraveSoftware', 'Brave-Browser', 'User Data') },
    { id: 'vivaldi', name: 'Vivaldi', userDataDir: path.join(localAppData, 'Vivaldi', 'User Data') },
    { id: 'opera', name: 'Opera', userDataDir: path.join(appData, 'Opera Software', 'Opera Stable'), directProfile: true },
  ];
}

function scanBrowserProfileExtensions(profilePath) {
  const extRoot = path.join(profilePath, 'Extensions');
  if (!fs.existsSync(extRoot)) return [];
  const results = [];
  try {
    for (const extId of fs.readdirSync(extRoot)) {
      const idDir = path.join(extRoot, extId);
      if (!fs.statSync(idDir).isDirectory()) continue;
      const versions = fs.readdirSync(idDir).filter((v) => {
        const vPath = path.join(idDir, v);
        return fs.statSync(vPath).isDirectory() && fs.existsSync(path.join(vPath, 'manifest.json'));
      });
      if (versions.length === 0) continue;
      versions.sort();
      const latestPath = path.join(idDir, versions[versions.length - 1]);
      const meta = readExtensionManifest(latestPath);
      if (meta && !meta.name.toLowerCase().includes('google docs offline')) {
        results.push({ extId, name: meta.name, version: meta.version, path: latestPath });
      }
    }
  } catch {}
  return results;
}

function detectExternalBrowsers() {
  const detected = [];
  for (const browser of getBrowserSearchRoots()) {
    if (!fs.existsSync(browser.userDataDir)) continue;
    const profiles = [];
    if (browser.directProfile) {
      profiles.push({ name: 'Default', path: browser.userDataDir });
    } else {
      try {
        for (const ent of fs.readdirSync(browser.userDataDir, { withFileTypes: true })) {
          if (!ent.isDirectory()) continue;
          if (ent.name === 'Default' || /^Profile \d+$/i.test(ent.name)) {
            const pPath = path.join(browser.userDataDir, ent.name);
            if (
              fs.existsSync(path.join(pPath, 'Bookmarks')) ||
              fs.existsSync(path.join(pPath, 'History')) ||
              fs.existsSync(path.join(pPath, 'Extensions'))
            ) {
              profiles.push({ name: ent.name, path: pPath });
            }
          }
        }
      } catch {}
    }

    for (const profile of profiles) {
      const extList = scanBrowserProfileExtensions(profile.path);
      detected.push({
        key: `${browser.id}:${profile.name}`,
        browserName: browser.name,
        profileName: profile.name,
        profilePath: profile.path,
        hasBookmarks: fs.existsSync(path.join(profile.path, 'Bookmarks')),
        hasHistory: fs.existsSync(path.join(profile.path, 'History')),
        extensionsCount: extList.length,
        extensions: extList,
      });
    }
  }
  return detected;
}

function extractBookmarksFromNode(node, output) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'url' && node.url) output.push({ title: node.name || node.url, url: node.url });
  else if (Array.isArray(node.children)) {
    for (const child of node.children) extractBookmarksFromNode(child, output);
  }
}

function importBookmarksFromProfile(profilePath) {
  const bmFile = path.join(profilePath, 'Bookmarks');
  if (!fs.existsSync(bmFile)) return 0;
  try {
    const data = JSON.parse(fs.readFileSync(bmFile, 'utf8'));
    const extracted = [];
    if (data.roots) {
      for (const rootKey of Object.keys(data.roots)) extractBookmarksFromNode(data.roots[rootKey], extracted);
    }
    const existingUrls = new Set(store.bookmarks.map((b) => b.url));
    let added = 0;
    for (const item of extracted) {
      if (!existingUrls.has(item.url) && /^https?:/i.test(item.url)) {
        existingUrls.add(item.url);
        store.bookmarks.push({ id: `bm-imp-${Date.now()}-${added}`, title: item.title, url: item.url, favicon: '' });
        added++;
      }
    }
    if (added > 0) {
      saveBookmarks();
      broadcastToAllWindows('bookmarks:updated', store.bookmarks);
    }
    return added;
  } catch {
    return 0;
  }
}

function importHistoryFromProfile(profilePath) {
  const histFile = path.join(profilePath, 'History');
  if (!fs.existsSync(histFile)) return 0;
  const tempCopy = path.join(os.tmpdir(), `cb-hist-import-${Date.now()}.sqlite`);
  try {
    fs.copyFileSync(histFile, tempCopy);
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(tempCopy, { readOnly: true });
    const rows = db.prepare(`SELECT url, title, last_visit_time FROM urls WHERE url LIKE 'http%' ORDER BY last_visit_time DESC LIMIT 350`).all();
    db.close();

    const existingUrls = new Set(store.history.map((h) => h.url));
    let added = 0;
    const importedEntries = [];
    for (const row of rows) {
      if (!row.url || existingUrls.has(row.url)) continue;
      existingUrls.add(row.url);
      const unixMs = row.last_visit_time
        ? Math.max(0, Math.floor(Number(row.last_visit_time) / 1000 - 11644473600000))
        : Date.now();
      importedEntries.push({ id: `hist-imp-${Date.now()}-${added}`, title: row.title || row.url, url: row.url, visitedAt: unixMs || Date.now() });
      added++;
    }
    if (added > 0) {
      store.history = [...store.history, ...importedEntries].sort((a, b) => (b.visitedAt || 0) - (a.visitedAt || 0)).slice(0, 1000);
      saveHistory();
      broadcastToAllWindows('history:updated', store.history);
    }
    return added;
  } catch {
    return 0;
  } finally {
    try { if (fs.existsSync(tempCopy)) fs.unlinkSync(tempCopy); } catch {}
  }
}

async function importExtensionsFromProfile(profilePath) {
  const extList = scanBrowserProfileExtensions(profilePath);
  let added = 0;
  const failed = [];
  for (const ext of extList) {
    const res = await installExtensionFromFolder(ext.path, true);
    if (res.ok) added++;
    else failed.push(`${ext.name}: ${res.error}`);
  }
  return { added, failed };
}

/* ---------------- IPC Handlers ---------------- */

function registerIpcHandlers() {
  ipcMain.handle('chrome:get-initial-state', (event) => {
    const ctx = getContextFromSender(event.sender);
    return {
      isMaximized: ctx ? ctx.win.isMaximized() : false,
      isPrivate: ctx ? ctx.isPrivate : false,
      settings: store.settings,
      resolvedTheme: getResolvedTheme(),
      bookmarks: store.bookmarks,
      history: ctx?.isPrivate ? [] : store.history,
      downloads,
      extensions: store.extensions,
      blockedCount,
      tabs: ctx ? ctx.tabOrder.map((id) => ctx.tabs.get(id)).filter(Boolean).map(serializeTab) : [],
      activeTabId: ctx ? ctx.activeTabId : null,
      splitTabIds: ctx ? ctx.splitOrder || [] : [],
      workspaceId: ctx ? ctx.activeWorkspace || 'personal' : 'personal',
    };
  });

  ipcMain.handle('overlay:get-tab-grid-data', (event) => {
    const ctx = getContextFromSender(event.sender);
    return {
      tabs: ctx ? ctx.tabOrder.map((id) => ctx.tabs.get(id)).filter(Boolean).map(serializeTab) : [],
      activeTabId: ctx ? ctx.activeTabId : null,
      resolvedTheme: getResolvedTheme(),
    };
  });

  ipcMain.handle('overlay:get-zoom-data', (event) => {
    const ctx = getContextFromSender(event.sender);
    return {
      zoomPercent: ctx ? getActiveTabZoomPercent(ctx) : 100,
      resolvedTheme: getResolvedTheme(),
    };
  });

  ipcMain.handle('overlay:get-extensions-data', () => ({
    extensions: store.extensions,
    resolvedTheme: getResolvedTheme(),
  }));

  ipcMain.on('overlay:tab-grid-hover', (event, { open, anchorRect }) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    if (open) showTabGridOverlay(ctx, anchorRect);
    else hideTabGridOverlay(ctx, false);
  });

  ipcMain.on('overlay:tab-grid-keepalive', (event, keepOpen) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    if (keepOpen) {
      if (ctx.tabGridTimer) {
        clearTimeout(ctx.tabGridTimer);
        ctx.tabGridTimer = null;
      }
    } else {
      hideTabGridOverlay(ctx, false);
    }
  });

  ipcMain.on('overlay:zoom-hover', (event, { open, anchorRect }) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    if (open) showZoomBarOverlay(ctx, anchorRect);
    else hideZoomBarOverlay(ctx, false);
  });

  ipcMain.on('overlay:zoom-keepalive', (event, keepOpen) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    if (keepOpen) {
      if (ctx.zoomBarTimer) {
        clearTimeout(ctx.zoomBarTimer);
        ctx.zoomBarTimer = null;
      }
    } else {
      hideZoomBarOverlay(ctx, false);
    }
  });

  ipcMain.on('overlay:extensions-toggle', (event, anchorRect) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showExtPopover(ctx, anchorRect);
  });

  ipcMain.on('overlay:extensions-manage', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    hideExtPopover(ctx);
    createTab(ctx, buildExtensionsUrl(), { activate: true });
  });

  ipcMain.on('tab:open-extensions', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    hideExtPopover(ctx);
    createTab(ctx, buildExtensionsUrl(), { activate: true });
  });

  ipcMain.on('tab:open-ai', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) createTab(ctx, buildAiChatUrl(), { activate: true });
  });

  ipcMain.on('overlay:capture-open', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showCapturePopover(ctx);
  });

  ipcMain.on('overlay:capture-close', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) hideCapturePopover(ctx);
  });

  ipcMain.handle('page:capture-run', async (event, opts) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return { ok: false };
    hideCapturePopover(ctx);
    return performPageCapture(ctx, opts);
  });

  ipcMain.on('overlay:omnibox-query', (event, payload) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showOmniboxOverlay(ctx, payload || {});
  });

  ipcMain.on('overlay:omnibox-hide', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) hideOmniboxOverlay(ctx);
  });

  ipcMain.on('overlay:omnibox-nav', (event, { delta }) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx && ctx.omniboxVisible && !ctx.omniboxView.webContents.isDestroyed()) {
      ctx.omniboxView.webContents.send('overlay:omnibox-move', delta);
    }
  });

  ipcMain.on('overlay:omnibox-select', (event, url) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    hideOmniboxOverlay(ctx);
    const tab = ctx.tabs.get(ctx.activeTabId);
    if (tab && url) loadUrlInTab(ctx, tab, url);
    sendToWin(ctx, 'chrome:blur-url');
  });

  ipcMain.handle('import:detect-browsers', () => detectExternalBrowsers());

  ipcMain.handle('import:run', async (_e, { profilePath, includeBookmarks, includeHistory, includeExtensions }) => {
    if (!profilePath || !fs.existsSync(profilePath)) return { ok: false, error: 'Profile folder not found' };
    let bookmarksAdded = 0;
    let historyAdded = 0;
    let extensionsAdded = 0;
    let extensionErrors = [];

    if (includeBookmarks) bookmarksAdded = importBookmarksFromProfile(profilePath);
    if (includeHistory) historyAdded = importHistoryFromProfile(profilePath);
    if (includeExtensions) {
      const extRes = await importExtensionsFromProfile(profilePath);
      extensionsAdded = extRes.added;
      extensionErrors = extRes.failed;
    }
    showBrowserNotification('Import Complete', `${bookmarksAdded} bookmarks, ${historyAdded} history`);
    return { ok: true, bookmarksAdded, historyAdded, extensionsAdded, extensionErrors };
  });

  ipcMain.handle('extensions:load-unpacked', async (event) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return { ok: false, error: 'Window unavailable' };
    const picked = await dialog.showOpenDialog(ctx.win, {
      title: 'Select Unpacked Chrome Extension Folder (containing manifest.json)',
      properties: ['openDirectory'],
    });
    if (picked.canceled || !picked.filePaths.length) return { ok: false, canceled: true };
    return installExtensionFromFolder(picked.filePaths[0], false);
  });

  ipcMain.handle('extensions:install-detected', async (_e, extPath) => installExtensionFromFolder(extPath, true));

  ipcMain.handle('extensions:toggle', async (_e, { id, enabled }) => {
    const ext = store.extensions.find((e) => e.id === id);
    if (!ext) return { ok: false, error: 'Extension not found' };

    if (enabled) {
      ext.enabled = true;
      const res = await loadExtensionEntry(ext);
      if (!res.ok) ext.enabled = false;
      saveExtensions();
      broadcastToAllWindows('extensions:updated', store.extensions);
      for (const c of windowsById.values()) syncOverlaysState(c);
      return res;
    } else {
      ext.enabled = false;
      if (ext.runtimeId) {
        try { session.defaultSession.extensions.removeExtension(ext.runtimeId); } catch {}
        ext.runtimeId = '';
      }
      saveExtensions();
      broadcastToAllWindows('extensions:updated', store.extensions);
      for (const c of windowsById.values()) syncOverlaysState(c);
      return { ok: true };
    }
  });

  ipcMain.handle('extensions:toggle-pin', (_e, { id, pinned }) => {
    const ext = store.extensions.find((e) => e.id === id);
    if (!ext) return { ok: false };
    ext.pinned = Boolean(pinned);
    saveExtensions();
    broadcastToAllWindows('extensions:updated', store.extensions);
    for (const c of windowsById.values()) syncOverlaysState(c);
    return { ok: true, extension: ext };
  });

  ipcMain.on('extensions:activate', async (event, payload, maybeAnchor) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx || ctx.win.isDestroyed()) return;
    const extensionId = typeof payload === 'string' ? payload : (payload?.runtimeId || payload?.extensionId);
    const rawAnchor = (typeof payload === 'object' && payload?.anchorRect) ? payload.anchorRect : maybeAnchor;
    if (!extensionId) return;
    hideExtPopover(ctx);
    const { width } = ctx.win.getContentBounds();
    const anchorRect = rawAnchor && typeof rawAnchor.x === 'number'
      ? rawAnchor
      : { x: Math.max(20, width - 220), y: 8, width: 32, height: 32 };
    const tab = ctx.tabs.get(ctx.activeTabId);
    const tabId = tab && !tab.view.webContents.isDestroyed() ? tab.view.webContents.id : undefined;
    const ba = chromeExtensions?.api?.browserAction || chromeExtensions?.browserAction;
    if (ba && typeof ba.activateClick === 'function') {
      try {
        await ba.activateClick({
          extensionId,
          tabId,
          anchorRect,
          alignment: 'bottom-right',
        });
      } catch (err) {
        console.error('Extension activateClick failed:', err);
      }
    }
  });

  ipcMain.handle('extensions:remove', async (_e, id) => {
    const idx = store.extensions.findIndex((e) => e.id === id);
    if (idx === -1) return { ok: false };
    const ext = store.extensions[idx];
    if (ext.runtimeId) {
      try { session.defaultSession.extensions.removeExtension(ext.runtimeId); } catch {}
    }
    store.extensions.splice(idx, 1);
    saveExtensions();
    broadcastToAllWindows('extensions:updated', store.extensions);
    for (const c of windowsById.values()) syncOverlaysState(c);
    return { ok: true };
  });

  ipcMain.on('window:minimize', (event) => getContextFromSender(event.sender)?.win.minimize());
  ipcMain.on('window:maximize-toggle', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    if (ctx.win.isMaximized()) ctx.win.unmaximize();
    else ctx.win.maximize();
  });
  ipcMain.on('window:close', (event) => getContextFromSender(event.sender)?.win.close());
  ipcMain.on('window:new-private', () => createBrowserWindow({ isPrivate: true }));

  ipcMain.on('tab:create', (event, url) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) {
      createTab(ctx, url || buildNewTabUrl(ctx.isPrivate), { activate: true });
      hideTabGridOverlay(ctx, true);
    }
  });

  ipcMain.on('tab:open-help', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) createTab(ctx, buildHelpUrl(), { activate: true });
  });

  ipcMain.on('tab:translate-active', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    const tab = ctx.tabs.get(ctx.activeTabId);
    if (tab && tab.displayUrl && /^https?:/i.test(tab.displayUrl)) {
      createTab(ctx, `https://translate.google.com/translate?sl=auto&tl=en&u=${encodeURIComponent(tab.displayUrl)}`, { activate: true });
    } else {
      createTab(ctx, 'https://translate.google.com/', { activate: true });
    }
  });

  ipcMain.on('tab:lens-active', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showLensOverlay(ctx);
  });

  ipcMain.on('lens:submit-region', (_e, { rect, mode }) => {
    const ctx = getContextFromSender(_e.sender);
    if (!ctx || !ctx.lensCapturedImage || !rect) return;
    const b = getViewportBounds(ctx);
    const sz = ctx.lensCapturedImage.getSize();
    const sx = sz.width / Math.max(1, b.width);
    const sy = sz.height / Math.max(1, b.height);
    const cropped = ctx.lensCapturedImage.crop({
      x: Math.max(0, Math.round(rect.x * sx)),
      y: Math.max(0, Math.round(rect.y * sy)),
      width: Math.max(8, Math.round(rect.width * sx)),
      height: Math.max(8, Math.round(rect.height * sy)),
    });
    clipboard.writeImage(cropped);
    hideLensOverlay(ctx);
    if (mode === 'search') {
      createTab(ctx, 'https://www.google.com/?olud', { activate: true });
      showToastOverlay(ctx, 'Google Lens AI', 'Area copied! Press Ctrl+V in Google Lens');
    } else {
      showToastOverlay(ctx, 'Image Copied', 'Selected area copied to clipboard');
    }
  });

  ipcMain.on('lens:close', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) hideLensOverlay(ctx);
  });

  ipcMain.on('overlay:ai-toggle', (event, force) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    ctx.aiPanelOpen = typeof force === 'boolean' ? force : !ctx.aiPanelOpen;
    updateActiveViewBounds(ctx, true);
  });

  ipcMain.on('overlay:ai-fullpage', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    ctx.aiPanelOpen = false;
    updateActiveViewBounds(ctx, true);
    createTab(ctx, `file://${AI_CHAT_FILE.replace(/\\/g, '/')}`, { activate: true });
  });

  function switchWorkspace(ctx, wsId) {
    if (!ctx || !wsId || ctx.activeWorkspace === wsId) return;
    ctx.workspaces[ctx.activeWorkspace] = {
      tabs: new Map(ctx.tabs),
      tabOrder: [...ctx.tabOrder],
      activeTabId: ctx.activeTabId,
      splitOrder: Array.isArray(ctx.splitOrder) ? [...ctx.splitOrder] : [],
      splitTabId: ctx.splitTabId,
    };
    for (const tab of ctx.tabs.values()) {
      tab.view.setVisible(false);
    }
    ctx.activeWorkspace = wsId;
    const target = ctx.workspaces[wsId];
    if (target && target.tabOrder.length > 0) {
      ctx.tabs = target.tabs;
      ctx.tabOrder = target.tabOrder;
      ctx.activeTabId = target.activeTabId;
      ctx.splitOrder = Array.isArray(target.splitOrder) ? target.splitOrder : [];
      ctx.splitTabId = target.splitTabId || null;
      activateTab(ctx, ctx.activeTabId);
    } else {
      ctx.tabs = new Map();
      ctx.tabOrder = [];
      ctx.activeTabId = null;
      ctx.splitOrder = [];
      ctx.splitTabId = null;
      createTab(ctx, buildNewTabUrl(ctx.isPrivate), { activate: true });
    }
    sendToWin(ctx, 'workspace:changed', { workspaceId: wsId });
    showToastOverlay(ctx, 'Workspace', `Switched to ${wsId.charAt(0).toUpperCase() + wsId.slice(1)}`);
  }

  ipcMain.on('tab:split-toggle', (event, targetTabId) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) toggleSplitWithTab(ctx, targetTabId);
  });

  ipcMain.on('workspace:switch', (event, wsId) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) switchWorkspace(ctx, wsId);
  });

  ipcMain.on('overlay:workspace-menu', (event, anchorRect) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    const { width } = ctx.win.getContentBounds();
    const ax = anchorRect ? anchorRect.x : width - 190;
    const ay = anchorRect ? anchorRect.y + anchorRect.height + 6 : TOOLBAR_HEIGHT - 2;
    const wsDefs = [
      { id: 'personal', label: 'Personal', hex: '#3b82f6' },
      { id: 'work', label: 'Work', hex: '#8b5cf6' },
      { id: 'study', label: 'Study', hex: '#10b981' },
    ];
    showContextMenuOverlay(
      ctx,
      wsDefs.map((w) => ({
        label: ctx.activeWorkspace === w.id ? `${w.label}  ✓` : w.label,
        dotColor: w.hex,
        click: () => switchWorkspace(ctx, w.id),
      })),
      ax - 80,
      ay
    );
  });

  ipcMain.on('tab:split-swap', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx || !Array.isArray(ctx.splitOrder) || ctx.splitOrder.length !== 2) return;
    ctx.splitOrder = [ctx.splitOrder[1], ctx.splitOrder[0]];
    syncSplitState(ctx);
    updateActiveViewBounds(ctx, true);
    emitTabsState(ctx);
  });

  ipcMain.on('overlay:group-editor', (event, { groupId, anchorRect } = {}) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    let group = null;
    for (const id of ctx.tabOrder) {
      const t = ctx.tabs.get(id);
      if (t?.group?.id === groupId) {
        group = t.group;
        break;
      }
    }
    if (group) showGroupEditorOverlay(ctx, group, anchorRect);
  });

  ipcMain.on('overlay:group-editor-close', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) hideGroupEditorOverlay(ctx);
  });

  ipcMain.on('group:update-meta', (event, { groupId, name, color }) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx || !groupId) return;
    for (const id of ctx.tabOrder) {
      const t = ctx.tabs.get(id);
      if (t?.group?.id === groupId) {
        if (typeof name === 'string') t.group.name = name || 'Group';
        if (typeof color === 'string') t.group.color = color;
      }
    }
    emitTabsState(ctx);
  });

  ipcMain.on('group:action', (event, { groupId, action }) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx || !groupId) return;
    const memberIds = ctx.tabOrder.filter((id) => ctx.tabs.get(id)?.group?.id === groupId);
    if (action === 'toggle-collapse') {
      const first = ctx.tabs.get(memberIds[0]);
      const nextCollapsed = !first?.group?.collapsed;
      for (const id of memberIds) {
        const t = ctx.tabs.get(id);
        if (t?.group) t.group.collapsed = nextCollapsed;
      }
      emitTabsState(ctx);
    } else if (action === 'add-tab') {
      const lastId = memberIds[memberIds.length - 1];
      const first = ctx.tabs.get(memberIds[0]);
      createTab(ctx, buildNewTabUrl(ctx.isPrivate), {
        activate: true,
        insertAfterTabId: lastId,
        group: first?.group ? { ...first.group } : null,
      });
      hideGroupEditorOverlay(ctx);
    } else if (action === 'ungroup') {
      for (const id of memberIds) {
        const t = ctx.tabs.get(id);
        if (t) t.group = null;
      }
      hideGroupEditorOverlay(ctx);
      emitTabsState(ctx);
    } else if (action === 'delete') {
      hideGroupEditorOverlay(ctx);
      for (const id of [...memberIds]) closeTab(ctx, id);
    }
  });

  ipcMain.on('overlay:command-palette-open', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showCommandPaletteOverlay(ctx);
  });

  ipcMain.on('overlay:command-palette-close', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) hideCommandPaletteOverlay(ctx);
  });

  ipcMain.on('command-palette:run', (event, item) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx || !item) return;
    hideCommandPaletteOverlay(ctx);
    if (item.action === 'new-tab') createTab(ctx, buildNewTabUrl(ctx.isPrivate), { activate: true });
    else if (item.action === 'new-private') createBrowserWindow({ isPrivate: true });
    else if (item.action === 'split-toggle') toggleSplitWithTab(ctx, null);
    else if (item.action === 'split-swap') ipcMain.emit('tab:split-swap', { sender: ctx.win.webContents });
    else if (item.action === 'toggle-vertical-tabs') {
      store.settings.verticalTabs = !store.settings.verticalTabs;
      saveSettings();
      broadcastToAllWindows('settings:updated', store.settings);
      updateActiveViewBounds(ctx, true);
    } else if (item.action === 'toggle-force-dark') {
      store.settings.forceDarkWeb = !store.settings.forceDarkWeb;
      saveSettings();
      broadcastToAllWindows('settings:updated', store.settings);
      for (const c of windowsById.values()) for (const t of c.tabs.values()) applyForceDarkToTab(t);
    } else if (item.action === 'open-extensions') createTab(ctx, buildExtensionsUrl(), { activate: true });
    else if (item.action === 'open-ai') createTab(ctx, buildAiChatUrl(), { activate: true });
    else if (item.action === 'open-help') createTab(ctx, buildHelpUrl(), { activate: true });
    else if (item.action === 'reopen-tab') reopenLastClosedTab(ctx);
    else if (item.action === 'switch-tab' && item.tabId) activateTab(ctx, item.tabId);
    else if (item.action === 'open-url' && item.url) createTab(ctx, item.url, { activate: true });
  });

  ipcMain.on('tab:reorder', (event, { tabId, targetIndex }) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    const fromIdx = ctx.tabOrder.indexOf(tabId);
    if (fromIdx === -1 || targetIndex < 0 || targetIndex >= ctx.tabOrder.length || fromIdx === targetIndex) return;
    const [moved] = ctx.tabOrder.splice(fromIdx, 1);
    ctx.tabOrder.splice(targetIndex, 0, moved);
    emitTabsState(ctx);
  });

  ipcMain.on('tab:drop-outside', (event, { tabId, screenX, screenY }) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(tabId);
    if (!ctx || !tab) return;
    const targetUrl = tab.displayUrl || buildNewTabUrl(ctx.isPrivate);
    for (const other of windowsById.values()) {
      if (other.win.id === ctx.win.id || other.win.isDestroyed()) continue;
      const b = other.win.getBounds();
      if (screenX >= b.x && screenX <= b.x + b.width && screenY >= b.y && screenY <= b.y + 110) {
        createTab(other, targetUrl, { activate: true });
        other.win.focus();
        closeTab(ctx, tabId);
        return;
      }
    }
    if (ctx.tabOrder.length > 1) {
      createBrowserWindow({ isPrivate: ctx.isPrivate, initialUrl: targetUrl });
      closeTab(ctx, tabId);
    }
  });

  ipcMain.on('overlay:site-info-open', (event, anchorRect) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showSiteInfoOverlay(ctx, anchorRect);
  });

  ipcMain.handle('overlay:get-site-info', (event) => {
    const ctx = getContextFromSender(event.sender);
    return ctx ? getSiteInfoPayload(ctx) : {};
  });

  ipcMain.on('site:set-permission', (event, { origin, permission, allowed }) => {
    if (!origin || !permission) return;
    store.permissions = store.permissions || {};
    store.permissions[origin] = store.permissions[origin] || {};
    store.permissions[origin][permission] = Boolean(allowed);
    scheduleWriteJson(getDataFile('permissions.json'), store.permissions);
  });

  ipcMain.on('context-menu:run', (event, actionId) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    const fn = ctx.contextMenuActions?.get(actionId);
    hideContextMenuOverlay(ctx);
    if (typeof fn === 'function') fn();
  });

  ipcMain.on('context-menu:close', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) hideContextMenuOverlay(ctx);
  });

  ipcMain.on('tab:cast-devices', () => {
    shell.openExternal('ms-settings:connecteddevices').catch(() => {});
  });

  ipcMain.on('tab:reopen-closed', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) reopenLastClosedTab(ctx);
  });

  ipcMain.on('tab:activate', (event, tabId) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) activateTab(ctx, tabId);
  });

  ipcMain.on('tab:close', (event, tabId) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) closeTab(ctx, tabId);
  });

  ipcMain.on('tab:toggle-mute', (event, tabId) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(tabId);
    if (tab && !tab.view.webContents.isDestroyed()) {
      tab.view.webContents.setAudioMuted(!tab.view.webContents.isAudioMuted());
      emitTabsState(ctx);
    }
  });

  ipcMain.on('tab:context-menu', (event, tabId) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;

    const pt = screen.getCursorScreenPoint();
    const wb = ctx.win.getBounds();
    const cx = pt.x - wb.x;
    const cy = pt.y - wb.y;

    if (tabId === '__strip__' || tabId === '__header__') {
      showContextMenuOverlay(ctx, [
        { label: 'New Tab', shortcut: 'Ctrl+T', click: () => createTab(ctx, buildNewTabUrl(ctx.isPrivate), { activate: true }) },
        { label: 'Reopen Closed Tab', shortcut: 'Ctrl+Shift+T', enabled: ctx.closedTabsStack.length > 0, click: () => reopenLastClosedTab(ctx) },
        { type: 'separator' },
        { label: 'Extensions Manager', click: () => createTab(ctx, buildExtensionsUrl(), { activate: true }) },
        { label: 'Command Palette', shortcut: 'Ctrl+K', click: () => showCommandPaletteOverlay(ctx) },
        { type: 'separator' },
        {
          label: store.settings.verticalTabs ? 'Switch to Horizontal Tabs' : 'Switch to Vertical Tabs',
          click: () => {
            store.settings.verticalTabs = !store.settings.verticalTabs;
            saveSettings();
            broadcastToAllWindows('settings:updated', store.settings);
            updateActiveViewBounds(ctx, true);
          },
        },
        {
          label: ctx.layoutState.tabsCollapsed ? 'Expand Tab Bar' : 'Collapse Tab Bar',
          click: () => {
            ctx.layoutState.tabsCollapsed = !ctx.layoutState.tabsCollapsed;
            updateActiveViewBounds(ctx, true);
          },
        },
        { type: 'separator' },
        { label: 'Close Window', shortcut: 'Alt+F4', danger: true, click: () => ctx.win.close() },
      ], cx, cy);
      return;
    }

    const tab = ctx.tabs.get(tabId);
    if (!tab) return;

    const isMuted = !tab.view.webContents.isDestroyed() && tab.view.webContents.isAudioMuted();
    const inSplit = Array.isArray(ctx.splitOrder) && ctx.splitOrder.includes(tab.id);
    const items = [
      { label: 'New Tab', shortcut: 'Ctrl+T', click: () => createTab(ctx, buildNewTabUrl(ctx.isPrivate), { activate: true }) },
      { label: 'Reload', shortcut: 'Ctrl+R', click: () => reloadTab(tab) },
      { label: 'Reopen Closed Tab', shortcut: 'Ctrl+Shift+T', enabled: ctx.closedTabsStack.length > 0, click: () => reopenLastClosedTab(ctx) },
      {
        label: 'Duplicate Tab',
        click: () => createTab(ctx, tab.displayUrl || buildNewTabUrl(ctx.isPrivate), { activate: true, insertAfterTabId: tab.id, group: tab.group }),
      },
      {
        label: inSplit ? 'Exit Split View' : 'Split View with Active',
        enabled: tab.id !== ctx.activeTabId || inSplit,
        click: () => toggleSplitWithTab(ctx, tab.id),
      },
      { type: 'separator' },
      ...GROUP_COLORS.slice(0, 4).map((c) => ({
        label: `Group: ${c.name}`,
        dotColor: c.hex,
        click: () => {
          tab.group = { id: `grp-${++groupCounter}`, name: c.name, color: c.hex, collapsed: false };
          emitTabsState(ctx);
        },
      })),
      ...(tab.group
        ? [
            {
              label: 'Edit Group Tag / Color...',
              click: () => showGroupEditorOverlay(ctx, tab.group, { x: cx, y: cy, width: 40, height: 24 }),
            },
            {
              label: 'Remove from Group',
              click: () => {
                tab.group = null;
                emitTabsState(ctx);
              },
            },
          ]
        : []),
      { type: 'separator' },
      {
        label: tab.isPinned ? 'Unpin Tab' : 'Pin Tab',
        click: () => {
          tab.isPinned = !tab.isPinned;
          sortPinnedFirst(ctx);
        },
      },
      {
        label: isMuted ? 'Unmute Site' : 'Mute Site',
        click: () => {
          if (!tab.view.webContents.isDestroyed()) {
            tab.view.webContents.setAudioMuted(!isMuted);
            emitTabsState(ctx);
          }
        },
      },
      { label: 'Close Tab', shortcut: 'Ctrl+W', danger: true, click: () => closeTab(ctx, tabId) },
    ];
    showContextMenuOverlay(ctx, items, cx, cy);
  });

  ipcMain.on('nav:go', (event, input) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    hideOmniboxOverlay(ctx);
    const tab = ctx.tabs.get(ctx.activeTabId);
    if (tab) loadUrlInTab(ctx, tab, input);
  });

  ipcMain.on('nav:back', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (tab && tab.canGoBack) tab.view.webContents.goBack();
  });

  ipcMain.on('nav:forward', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (tab && tab.canGoForward) tab.view.webContents.goForward();
  });

  ipcMain.on('nav:reload', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (tab) reloadTab(tab);
  });

  ipcMain.on('nav:stop', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (tab && !tab.view.webContents.isDestroyed()) tab.view.webContents.stop();
  });

  ipcMain.on('nav:home', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (ctx && tab) {
      const target = store.settings.startupMode === 'google' ? store.settings.homepage : buildNewTabUrl(ctx.isPrivate);
      loadUrlInTab(ctx, tab, target);
    }
  });

  ipcMain.on('nav:zoom', (event, action) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (!ctx || !tab || tab.view.webContents.isDestroyed()) return;
    if (action === 'in') setTabZoom(ctx, tab, tab.view.webContents.getZoomFactor() + 0.1);
    else if (action === 'out') setTabZoom(ctx, tab, tab.view.webContents.getZoomFactor() - 0.1);
    else {
      setTabZoom(ctx, tab, 1.0);
      hideZoomBarOverlay(ctx, true);
    }
  });

  ipcMain.on('layout:update', (event, partial) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return;
    if (typeof partial.sidebarOpen === 'boolean') ctx.layoutState.sidebarOpen = partial.sidebarOpen;
    if (typeof partial.leftSidebarWidth === 'number' && partial.leftSidebarWidth >= 200) {
      ctx.layoutState.leftSidebarWidth = Math.round(partial.leftSidebarWidth);
    }
    if (typeof partial.rightPanelOpen === 'boolean') ctx.layoutState.rightPanelOpen = partial.rightPanelOpen;
    if (typeof partial.tabsCollapsed === 'boolean') {
      ctx.layoutState.tabsCollapsed = partial.tabsCollapsed;
      if (!ctx.isPrivate) {
        store.settings.tabsCollapsed = partial.tabsCollapsed;
        saveSettings();
      }
      if (!partial.tabsCollapsed) hideTabGridOverlay(ctx, true);
    }
    if (typeof partial.findBarOpen === 'boolean') {
      ctx.layoutState.findBarOpen = partial.findBarOpen;
      if (!partial.findBarOpen) {
        const tab = ctx.tabs.get(ctx.activeTabId);
        if (tab && !tab.view.webContents.isDestroyed()) tab.view.webContents.stopFindInPage('clearSelection');
      }
    }
    updateActiveViewBounds(ctx, true);
  });

  ipcMain.on('find:query', (event, { text, forward, findNext }) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (!ctx || !tab || tab.view.webContents.isDestroyed()) return;
    if (!text) {
      tab.lastFindRequestId = 0;
      tab.view.webContents.stopFindInPage('clearSelection');
      if (ctx.findView && !ctx.findView.webContents.isDestroyed()) {
        ctx.findView.webContents.send('find:result', { activeMatchOrdinal: 0, matches: 0 });
      }
      return;
    }
    tab.lastFindRequestId = tab.view.webContents.findInPage(text, {
      forward: forward !== false,
      findNext: Boolean(findNext),
    });
  });

  ipcMain.on('overlay:find-open', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showFindOverlay(ctx);
  });

  ipcMain.on('overlay:find-close', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) hideFindOverlay(ctx);
  });

  ipcMain.on('overlay:translate-open', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showTranslateOverlay(ctx);
  });

  ipcMain.on('overlay:translate-close', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) hideTranslateOverlay(ctx);
  });

  ipcMain.handle('page:translate-run', async (event, targetLang) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx || !targetLang) return { ok: false };
    return translateActivePageInPlace(ctx, targetLang);
  });

  ipcMain.handle('page:translate-reset', async (event) => {
    const ctx = getContextFromSender(event.sender);
    if (!ctx) return { ok: false };
    return resetActivePageTranslation(ctx);
  });

  ipcMain.on('overlay:toast-show', (event, { title, body }) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showToastOverlay(ctx, title, body);
  });

  ipcMain.on('overlay:tooltip-show', (event, payload) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) showTooltipOverlay(ctx, payload || {});
  });

  ipcMain.on('overlay:tooltip-hide', (event) => {
    const ctx = getContextFromSender(event.sender);
    if (ctx) hideTooltipOverlay(ctx);
  });

  ipcMain.on('page:reader-toggle', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (ctx && tab) toggleReaderModeInTab(ctx, tab);
  });

  ipcMain.on('page:pip-toggle', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (ctx && tab) togglePipInTab(ctx, tab);
  });

  ipcMain.on('page:copy-clean-url', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (!ctx || !tab || !tab.displayUrl) return;
    let clean = tab.displayUrl;
    try {
      const u = new URL(clean);
      ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'].forEach((k) =>
        u.searchParams.delete(k)
      );
      clean = u.toString();
    } catch {}
    clipboard.writeText(clean);
    showToastOverlay(ctx, 'Link Copied', clean);
  });

  ipcMain.on('bookmarks:toggle', (_e, item) => {
    if (!item || !item.url) return;
    const existingIdx = store.bookmarks.findIndex((b) => b.url === item.url);
    if (existingIdx !== -1) {
      store.bookmarks.splice(existingIdx, 1);
    } else {
      store.bookmarks.unshift({ id: `bm-${Date.now()}`, title: item.title || item.url, url: item.url, favicon: item.favicon || '' });
      showBrowserNotification('Bookmark Saved', item.title || item.url);
    }
    saveBookmarks();
    broadcastToAllWindows('bookmarks:updated', store.bookmarks);
  });

  ipcMain.on('bookmarks:add', (_e, item) => {
    if (!item || !item.url) return;
    const resolved = resolveInputToUrl(item.url);
    if (!store.bookmarks.some((b) => b.url === resolved)) {
      store.bookmarks.unshift({ id: `bm-${Date.now()}`, title: (item.title || '').trim() || resolved, url: resolved, favicon: item.favicon || '' });
      saveBookmarks();
      broadcastToAllWindows('bookmarks:updated', store.bookmarks);
      showBrowserNotification('Bookmark Added', item.title || resolved);
    }
  });

  ipcMain.on('bookmarks:remove', (_e, id) => {
    store.bookmarks = store.bookmarks.filter((b) => b.id !== id);
    saveBookmarks();
    broadcastToAllWindows('bookmarks:updated', store.bookmarks);
  });

  ipcMain.on('history:clear', () => {
    store.history = [];
    saveHistory();
    broadcastToAllWindows('history:updated', store.history);
    showBrowserNotification('History Cleared', 'Browsing history removed');
  });

  ipcMain.on('downloads:open', (event, savePath) => {
    if (!savePath || !fs.existsSync(savePath)) return;
    const ext = path.extname(savePath).toLowerCase();
    const ctx = getContextFromSender(event.sender);
    if (ctx && BROWSER_VIEWABLE_EXTS.has(ext)) {
      createTab(ctx, `file://${savePath.replace(/\\/g, '/')}`, { activate: true });
    } else {
      shell.openPath(savePath);
    }
  });

  ipcMain.on('downloads:show', (_e, savePath) => {
    if (savePath && fs.existsSync(savePath)) shell.showItemInFolder(savePath);
  });

  ipcMain.on('downloads:mark-read', (_e, id) => {
    let changed = false;
    for (const dl of downloads) {
      if (!id || dl.id === id) {
        if (dl.unread) {
          dl.unread = false;
          changed = true;
        }
      }
    }
    if (changed) {
      saveDownloads();
      broadcastToAllWindows('downloads:updated', downloads);
    }
  });

  ipcMain.on('downloads:delete-all', () => {
    downloads.length = 0;
    saveDownloads();
    broadcastToAllWindows('downloads:updated', downloads);
  });

  ipcMain.on('settings:update', (event, nextSettings) => {
    const prevTheme = store.settings.theme;
    const prevEngine = store.settings.searchEngine;
    const prevTop = store.settings.alwaysOnTop;
    const prevDevtoolsMode = store.settings.devtoolsMode;
    const prevForceDark = store.settings.forceDarkWeb;

    store.settings = { ...store.settings, ...nextSettings };
    saveSettings();
    broadcastToAllWindows('settings:updated', store.settings);

    if (store.settings.forceDarkWeb !== prevForceDark) {
      for (const ctx of windowsById.values()) {
        for (const tab of ctx.tabs.values()) applyForceDarkToTab(tab);
      }
    }

    if (store.settings.alwaysOnTop !== prevTop) {
      for (const ctx of windowsById.values()) {
        if (!ctx.win.isDestroyed()) ctx.win.setAlwaysOnTop(Boolean(store.settings.alwaysOnTop));
      }
    }

    if (store.settings.devtoolsMode !== prevDevtoolsMode) {
      const ctx = getContextFromSender(event.sender);
      const tab = ctx?.tabs.get(ctx.activeTabId);
      if (tab && !tab.view.webContents.isDestroyed() && tab.view.webContents.isDevToolsOpened()) {
        tab.view.webContents.closeDevTools();
        setImmediate(() => openTabDevTools(tab));
      }
    }

    if (store.settings.theme !== prevTheme) {
      applyThemeToAllWindows();
    } else if (store.settings.searchEngine !== prevEngine) {
      for (const ctx of windowsById.values()) {
        for (const tab of ctx.tabs.values()) {
          if (tab.isNewTab) loadUrlInTab(ctx, tab, buildNewTabUrl(ctx.isPrivate));
        }
      }
    }
  });

  ipcMain.on('devtools:toggle', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (tab && !tab.view.webContents.isDestroyed()) {
      if (tab.view.webContents.isDevToolsOpened()) tab.view.webContents.closeDevTools();
      else openTabDevTools(tab);
    }
  });

  ipcMain.on('page:print', (event) => {
    const ctx = getContextFromSender(event.sender);
    const tab = ctx?.tabs.get(ctx.activeTabId);
    if (tab && !tab.view.webContents.isDestroyed()) tab.view.webContents.print();
  });

  ipcMain.on('clipboard:copy', (_e, text) => {
    if (text) clipboard.writeText(String(text));
  });

  ipcMain.on('data:clear-cache', async () => {
    await session.defaultSession.clearCache();
    await session.defaultSession.clearStorageData({ storages: ['cookies', 'localstorage'] });
    showBrowserNotification('Data Cleared', 'Cache and cookies cleared');
  });
}

/* ---------------- BrowserWindow Creation ---------------- */

function makeHighlightBarView() {
  const view = new WebContentsView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  view.setBackgroundColor('#2563eb');
  view.setVisible(false);
  return view;
}

function createBrowserWindow({ isPrivate = false, initialUrl = '' } = {}) {
  const resolved = getResolvedTheme();
  const win = new BrowserWindow({
    width: 1320,
    height: 840,
    minWidth: 720,
    minHeight: 460,
    title: 'Prizm',
    frame: false,
    backgroundColor: isPrivate ? '#171324' : resolved === 'dark' ? '#1c1d22' : '#ffffff',
    icon: path.join(__dirname, 'assets', 'icon.ico'),
    alwaysOnTop: Boolean(store.settings.alwaysOnTop),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  const ctx = {
    id: win.id,
    win,
    isPrivate,
    privateSession: isPrivate ? session.fromPartition(`private-${Date.now()}-${win.id}`, { cache: false }) : null,
    tabs: new Map(),
    tabOrder: [],
    closedTabsStack: [],
    activeTabId: null,
    emitScheduled: false,
    resizeTimer: null,
    lastViewBoundsKey: '',
    layoutState: {
      sidebarOpen: false,
      leftSidebarWidth: LEFT_SIDEBAR_WIDTH,
      rightPanelOpen: false,
      findBarOpen: false,
      tabsCollapsed: isPrivate ? false : Boolean(store.settings.tabsCollapsed),
    },
    tabGridView: makeOverlayView(TAB_GRID_FILE),
    zoomBarView: makeOverlayView(ZOOM_BAR_FILE),
    omniboxView: makeOverlayView(OMNIBOX_FILE),
    extPopoverView: makeOverlayView(EXT_POPOVER_FILE),
    capturePopoverView: makeOverlayView(CAPTURE_POPOVER_FILE),
    findView: makeOverlayView(FIND_BAR_FILE),
    translateView: makeOverlayView(TRANSLATE_BAR_FILE),
    toastView: makeOverlayView(TOAST_FILE),
    tooltipView: makeOverlayView(TOOLTIP_FILE),
    aiPanelView: makeOverlayView(AI_PANEL_FILE),
    linkPreviewView: makeOverlayView(LINK_PREVIEW_FILE),
    siteInfoView: makeOverlayView(SITE_INFO_FILE),
    contextMenuView: makeOverlayView(CONTEXT_MENU_FILE),
    lensView: makeOverlayView(LENS_OVERLAY_FILE),
    groupEditorView: makeOverlayView(GROUP_EDITOR_FILE),
    commandPaletteView: makeOverlayView(COMMAND_PALETTE_FILE),
    splitHighlightView: makeHighlightBarView(),
    workspaces: {},
    activeWorkspace: 'personal',
    splitTabId: null,
    aiPanelOpen: false,
    tabGridTimer: null,
    zoomBarTimer: null,
    toastTimer: null,
    tabGridVisible: false,
    zoomBarVisible: false,
    omniboxVisible: false,
    extPopoverVisible: false,
    capturePopoverVisible: false,
    findVisible: false,
    translateVisible: false,
    toastVisible: false,
    linkPreviewVisible: false,
    siteInfoVisible: false,
    contextMenuVisible: false,
    lensVisible: false,
    groupEditorVisible: false,
    commandPaletteVisible: false,
    splitOrder: [],
  };

  windowsById.set(win.id, ctx);
  win.loadFile(path.join(__dirname, 'renderer', 'chrome.html'));
  win.webContents.on('before-input-event', createShortcutHandler(ctx));

  win.on('resize', () => {
    hideAllOverlays(ctx);
    if (ctx.resizeTimer) clearTimeout(ctx.resizeTimer);
    ctx.resizeTimer = setTimeout(() => {
      ctx.resizeTimer = null;
      updateActiveViewBounds(ctx);
    }, 10);
  });

  win.on('blur', () => hideAllOverlays(ctx));
  win.on('maximize', () => {
    updateActiveViewBounds(ctx, true);
    sendToWin(ctx, 'window:maximized-changed', true);
  });
  win.on('unmaximize', () => {
    updateActiveViewBounds(ctx, true);
    sendToWin(ctx, 'window:maximized-changed', false);
  });

  win.webContents.once('did-finish-load', () => {
    const startupUrl = initialUrl
      ? initialUrl
      : isPrivate
      ? buildNewTabUrl(true)
      : store.settings.startupMode === 'google'
      ? store.settings.homepage
      : buildNewTabUrl(false);
    createTab(ctx, startupUrl, { activate: true });
  });

  win.on('closed', () => {
    flushPendingWritesSync();
    for (const v of [
      ctx.tabGridView,
      ctx.zoomBarView,
      ctx.omniboxView,
      ctx.extPopoverView,
      ctx.capturePopoverView,
      ctx.findView,
      ctx.translateView,
      ctx.toastView,
      ctx.tooltipView,
      ctx.aiPanelView,
      ctx.linkPreviewView,
      ctx.siteInfoView,
      ctx.contextMenuView,
      ctx.lensView,
      ctx.groupEditorView,
      ctx.commandPaletteView,
      ctx.splitHighlightView,
    ]) {
      if (v && !v.webContents.isDestroyed()) v.webContents.close();
    }
    ctx.tabs.clear();
    ctx.tabOrder.length = 0;
    windowsById.delete(win.id);
  });

  return ctx;
}

async function translateChunk(text, targetLang) {
  const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
    targetLang
  )}&dt=t&q=${encodeURIComponent(text)}`;
  const res = await net.fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const translated = Array.isArray(data?.[0]) ? data[0].map((part) => part?.[0] || '').join('') : text;
  return { translated, detected: data?.[2] || '' };
}

async function translateActivePageInPlace(ctx, targetLang) {
  const tab = ctx.tabs.get(ctx.activeTabId);
  if (!tab || tab.view.webContents.isDestroyed()) return { ok: false };
  const wc = tab.view.webContents;
  try {
    const texts = await wc.executeJavaScript(`(() => {
      if (!window.__cbOrigNodes) {
        window.__cbOrigNodes = [];
        const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            const p = node.parentElement;
            if (!p) return NodeFilter.FILTER_REJECT;
            const tag = p.tagName;
            if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'CODE' || tag === 'PRE') {
              return NodeFilter.FILTER_REJECT;
            }
            if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_ACCEPT;
          }
        });
        let n;
        while ((n = walker.nextNode())) {
          window.__cbOrigNodes.push({ node: n, orig: n.nodeValue });
        }
      }
      return window.__cbOrigNodes.slice(0, 300).map((item) => item.orig);
    })()`);

    if (!Array.isArray(texts) || texts.length === 0) return { ok: true, detected: 'auto' };

    const SEP = '\n[[CB_SEP]]\n';
    const translatedList = new Array(texts.length);
    let detectedLang = '';

    for (let i = 0; i < texts.length; ) {
      let batch = [];
      let chars = 0;
      const start = i;
      while (i < texts.length && batch.length < 25 && chars + texts[i].length < 1800) {
        batch.push(texts[i]);
        chars += texts[i].length + SEP.length;
        i++;
      }
      const { translated, detected } = await translateChunk(batch.join(SEP), targetLang);
      if (!detectedLang && detected) detectedLang = detected;
      const parts = translated.split(/\s*\[\[CB_SEP\]\]\s*/);
      for (let j = 0; j < batch.length; j++) {
        translatedList[start + j] = parts[j] !== undefined ? parts[j] : batch[j];
      }
    }

    await wc.executeJavaScript(`((arr) => {
      if (!window.__cbOrigNodes) return;
      for (let i = 0; i < arr.length && i < window.__cbOrigNodes.length; i++) {
        if (arr[i] != null) window.__cbOrigNodes[i].node.nodeValue = arr[i];
      }
    })(${JSON.stringify(translatedList)})`);

    tab.isTranslated = true;
    tab.translatedFrom = detectedLang || 'auto';
    showToastOverlay(ctx, 'Page Translated', `Translated to ${targetLang.toUpperCase()}`);
    return { ok: true, detected: tab.translatedFrom };
  } catch (err) {
    showToastOverlay(ctx, 'Translate Error', err.message || 'Could not translate page');
    return { ok: false };
  }
}

async function resetActivePageTranslation(ctx) {
  const tab = ctx.tabs.get(ctx.activeTabId);
  if (!tab || tab.view.webContents.isDestroyed()) return { ok: false };
  await tab.view.webContents.executeJavaScript(`(() => {
    if (!window.__cbOrigNodes) return;
    for (const item of window.__cbOrigNodes) {
      item.node.nodeValue = item.orig;
    }
  })()`);
  tab.isTranslated = false;
  showToastOverlay(ctx, 'Translate', 'Restored original page');
  return { ok: true };
}

async function toggleReaderModeInTab(ctx, tab) {
  if (!tab || tab.view.webContents.isDestroyed() || tab.isNewTab || tab.displayUrl.startsWith('browser://')) {
    showToastOverlay(ctx, 'Reader Mode', 'Open an article or webpage first');
    return;
  }
  const isDark = getResolvedTheme() === 'dark';
  const active = await tab.view.webContents.executeJavaScript(`((isDark) => {
    const existing = document.getElementById('__cb-reader-overlay');
    if (existing) {
      existing.remove();
      document.documentElement.style.overflow = '';
      return false;
    }
    const article = document.querySelector('article, main, [role="main"]') || document.body;
    const blocks = Array.from(article.querySelectorAll('h1, h2, h3, p, li, blockquote'))
      .map((el) => ({ tag: el.tagName.toLowerCase(), text: el.innerText.trim() }))
      .filter((b) => b.text.length > 20)
      .slice(0, 120);
    const wrap = document.createElement('div');
    wrap.id = '__cb-reader-overlay';
    wrap.style.cssText = 'position:fixed;inset:0;z-index:2147483646;overflow-y:auto;padding:48px 24px;' +
      (isDark ? 'background:#16181d;color:#eceff4;' : 'background:#faf8f5;color:#1b1d22;') +
      'font-family:Georgia,serif;line-height:1.75;';
    const inner = document.createElement('div');
    inner.style.cssText = 'max-width:680px;margin:0 auto;';
    const h1 = document.createElement('h1');
    h1.textContent = document.title;
    h1.style.cssText = 'font-size:30px;line-height:1.25;margin-bottom:24px;font-family:system-ui,sans-serif;';
    inner.appendChild(h1);
    blocks.forEach((b) => {
      const node = document.createElement(b.tag === 'li' ? 'p' : b.tag);
      node.textContent = (b.tag === 'li' ? '• ' : '') + b.text;
      node.style.cssText = b.tag.startsWith('h') ? 'font-size:21px;margin:22px 0 10px;font-family:system-ui,sans-serif;' : 'font-size:18px;margin-bottom:16px;';
      inner.appendChild(node);
    });
    wrap.appendChild(inner);
    document.body.appendChild(wrap);
    document.documentElement.style.overflow = 'hidden';
    return true;
  })(${JSON.stringify(isDark)})`);
  showToastOverlay(ctx, 'Reader Mode', active ? 'Reader view enabled' : 'Reader view closed');
}

async function togglePipInTab(ctx, tab) {
  if (!tab || tab.view.webContents.isDestroyed()) return;
  const result = await tab.view.webContents.executeJavaScript(`(async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        return 'exited';
      }
      const videos = Array.from(document.querySelectorAll('video')).filter((v) => v.readyState >= 1 || v.src);
      const vid = videos.find((v) => !v.paused) || videos[0];
      if (!vid) return 'none';
      vid.removeAttribute('disablePictureInPicture');
      await vid.requestPictureInPicture();
      return 'entered';
    } catch (e) {
      return 'error:' + (e.message || 'failed');
    }
  })()`);
  if (result === 'entered') showToastOverlay(ctx, 'Picture-in-Picture', 'Video popped out');
  else if (result === 'exited') showToastOverlay(ctx, 'Picture-in-Picture', 'Returned to tab');
  else showToastOverlay(ctx, 'Picture-in-Picture', 'No playable video found on this page');
}

app.whenReady().then(async () => {
  app.setAppUserModelId('com.prizm.browser');
  loadStore();
  store.permissions = readJsonFile(getDataFile('permissions.json'), {});

  // Strip Electron/CustomBrowser tokens from User-Agent so sites like ChatGPT work cleanly
  const cleanUa = session.defaultSession.getUserAgent().replace(/\sElectron\/[^\s]+/g, '').replace(/\sCustomBrowser\/[^\s]+/g, '');
  session.defaultSession.setUserAgent(cleanUa);

  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    try {
      const origin = new URL(webContents.getURL()).origin;
      const saved = store.permissions?.[origin]?.[permission];
      if (typeof saved === 'boolean') return callback(saved);
    } catch {}
    callback(true);
  });

  ElectronChromeExtensions.handleCRXProtocol(session.defaultSession);
  chromeExtensions = new ElectronChromeExtensions({
    session: session.defaultSession,
    createTab(details) {
      const focused = BrowserWindow.getFocusedWindow();
      const ctx = focused ? windowsById.get(focused.id) : Array.from(windowsById.values())[0];
      if (!ctx) return null;
      const tabId = createTab(ctx, details.url || '', { activate: details.active !== false });
      const tab = ctx.tabs.get(tabId);
      return tab ? [tab.view.webContents, ctx.win] : null;
    },
    selectTab(wc) {
      for (const ctx of windowsById.values()) {
        for (const [id, tab] of ctx.tabs.entries()) {
          if (tab.view.webContents === wc) {
            activateTab(ctx, id);
            return;
          }
        }
      }
    },
    removeTab(wc) {
      for (const ctx of windowsById.values()) {
        for (const [id, tab] of ctx.tabs.entries()) {
          if (tab.view.webContents === wc) {
            closeTab(ctx, id);
            return;
          }
        }
      }
    },
    createWindow(details) {
      const ctx = createBrowserWindow({
        isPrivate: Boolean(details?.incognito),
        initialUrl: Array.isArray(details?.url) ? details.url[0] : details?.url || '',
      });
      return ctx.win;
    },
  });

  setupPrivacyShield();
  setupDownloads();
  await restoreSavedExtensions();
  registerIpcHandlers();
  createBrowserWindow({ isPrivate: false });

  nativeTheme.on('updated', () => {
    if (store.settings.theme === 'system') applyThemeToAllWindows();
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createBrowserWindow({ isPrivate: false });
  });
});

app.on('before-quit', () => flushPendingWritesSync());
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
