const { contextBridge, ipcRenderer } = require('electron');

try {
  if (
    typeof location !== 'undefined' &&
    location.protocol === 'file:' &&
    (location.pathname.endsWith('/chrome.html') || location.pathname.endsWith('/extensions-menu.html'))
  ) {
    const { injectBrowserAction } = require('electron-chrome-extensions/browser-action');
    injectBrowserAction();
  }
} catch {}

function subscribe(channel, callback) {
  const listener = (_event, data) => callback(data);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld('browserAPI', {
  getInitialState: () => ipcRenderer.invoke('chrome:get-initial-state'),

  // Window controls
  minimizeWindow: () => ipcRenderer.send('window:minimize'),
  toggleMaximizeWindow: () => ipcRenderer.send('window:maximize-toggle'),
  closeWindow: () => ipcRenderer.send('window:close'),
  openPrivateWindow: () => ipcRenderer.send('window:new-private'),

  // Tabs & Navigation
  createTab: (url) => ipcRenderer.send('tab:create', url),
  openHelpTab: () => ipcRenderer.send('tab:open-help'),
  openExtensionsPage: () => ipcRenderer.send('tab:open-extensions'),
  translateActiveTab: () => ipcRenderer.send('tab:translate-active'),
  lensActiveTab: () => ipcRenderer.send('tab:lens-active'),
  openCastDevices: () => ipcRenderer.send('tab:cast-devices'),
  reopenClosedTab: () => ipcRenderer.send('tab:reopen-closed'),
  activateTab: (tabId) => ipcRenderer.send('tab:activate', tabId),
  closeTab: (tabId) => ipcRenderer.send('tab:close', tabId),
  toggleTabMute: (tabId) => ipcRenderer.send('tab:toggle-mute', tabId),
  openTabContextMenu: (tabId) => ipcRenderer.send('tab:context-menu', tabId),
  navigate: (input) => ipcRenderer.send('nav:go', input),
  goBack: () => ipcRenderer.send('nav:back'),
  goForward: () => ipcRenderer.send('nav:forward'),
  reload: () => ipcRenderer.send('nav:reload'),
  stop: () => ipcRenderer.send('nav:stop'),
  goHome: () => ipcRenderer.send('nav:home'),
  zoom: (action) => ipcRenderer.send('nav:zoom', action),

  // Layout, Find & Floating Overlays
  updateLayout: (partial) => ipcRenderer.send('layout:update', partial),
  findInPage: (payload) => ipcRenderer.send('find:query', payload),
  openFindOverlay: () => ipcRenderer.send('overlay:find-open'),
  closeFindOverlay: () => ipcRenderer.send('overlay:find-close'),
  openTranslateOverlay: () => ipcRenderer.send('overlay:translate-open'),
  closeTranslateOverlay: () => ipcRenderer.send('overlay:translate-close'),
  runPageTranslate: (targetLang) => ipcRenderer.invoke('page:translate-run', targetLang),
  resetPageTranslate: () => ipcRenderer.invoke('page:translate-reset'),
  showToast: (title, body) => ipcRenderer.send('overlay:toast-show', { title, body }),
  showTooltip: (payload) => ipcRenderer.send('overlay:tooltip-show', payload),
  hideTooltip: () => ipcRenderer.send('overlay:tooltip-hide'),
  toggleReaderMode: () => ipcRenderer.send('page:reader-toggle'),
  togglePictureInPicture: () => ipcRenderer.send('page:pip-toggle'),
  copyCleanUrl: () => ipcRenderer.send('page:copy-clean-url'),
  toggleAiPanel: (force) => ipcRenderer.send('overlay:ai-toggle', force),
  openAiFullPage: () => ipcRenderer.send('overlay:ai-fullpage'),
  toggleSplitView: () => ipcRenderer.send('tab:split-toggle'),
  swapSplitTabs: () => ipcRenderer.send('tab:split-swap'),
  switchWorkspace: (wsId) => ipcRenderer.send('workspace:switch', wsId),
  openWorkspaceMenu: (anchorRect) => ipcRenderer.send('overlay:workspace-menu', anchorRect),
  openGroupEditor: (groupId, anchorRect) => ipcRenderer.send('overlay:group-editor', { groupId, anchorRect }),
  closeGroupEditor: () => ipcRenderer.send('overlay:group-editor-close'),
  updateGroupMeta: (payload) => ipcRenderer.send('group:update-meta', payload),
  groupAction: (payload) => ipcRenderer.send('group:action', payload),
  openCommandPalette: () => ipcRenderer.send('overlay:command-palette-open'),
  closeCommandPalette: () => ipcRenderer.send('overlay:command-palette-close'),
  runCommandPaletteItem: (item) => ipcRenderer.send('command-palette:run', item),
  reorderTab: (tabId, targetIndex) => ipcRenderer.send('tab:reorder', { tabId, targetIndex }),
  dropTabOutside: (tabId, screenX, screenY) => ipcRenderer.send('tab:drop-outside', { tabId, screenX, screenY }),
  openSiteInfo: (anchorRect) => ipcRenderer.send('overlay:site-info-open', anchorRect),
  getSiteInfoData: () => ipcRenderer.invoke('overlay:get-site-info'),
  setSitePermission: (payload) => ipcRenderer.send('site:set-permission', payload),
  runContextMenuAction: (actionId) => ipcRenderer.send('context-menu:run', actionId),
  closeContextMenu: () => ipcRenderer.send('context-menu:close'),
  submitLensRegion: (payload) => ipcRenderer.send('lens:submit-region', payload),
  closeLensOverlay: () => ipcRenderer.send('lens:close'),
  hoverTabGridOverlay: (open, anchorRect) => ipcRenderer.send('overlay:tab-grid-hover', { open, anchorRect }),
  keepTabGridAlive: (keepOpen) => ipcRenderer.send('overlay:tab-grid-keepalive', keepOpen),
  getTabGridData: () => ipcRenderer.invoke('overlay:get-tab-grid-data'),
  hoverZoomOverlay: (open, anchorRect) => ipcRenderer.send('overlay:zoom-hover', { open, anchorRect }),
  keepZoomAlive: (keepOpen) => ipcRenderer.send('overlay:zoom-keepalive', keepOpen),
  getZoomData: () => ipcRenderer.invoke('overlay:get-zoom-data'),
  toggleExtensionsPopover: (anchorRect) => ipcRenderer.send('overlay:extensions-toggle', anchorRect),
  openManageExtensions: () => ipcRenderer.send('overlay:extensions-manage'),
  getExtensionsData: () => ipcRenderer.invoke('overlay:get-extensions-data'),
  openCaptureDialog: () => ipcRenderer.send('overlay:capture-open'),
  closeCaptureDialog: () => ipcRenderer.send('overlay:capture-close'),
  runPageCapture: (opts) => ipcRenderer.invoke('page:capture-run', opts),
  queryOmnibox: (query, anchorRect) => ipcRenderer.send('overlay:omnibox-query', { query, anchorRect }),
  hideOmnibox: () => ipcRenderer.send('overlay:omnibox-hide'),
  moveOmniboxSelection: (delta) => ipcRenderer.send('overlay:omnibox-nav', { delta }),
  selectOmniboxUrl: (url) => ipcRenderer.send('overlay:omnibox-select', url),

  // Bookmarks, History, Downloads, Settings, Tools
  toggleBookmark: (item) => ipcRenderer.send('bookmarks:toggle', item),
  addBookmark: (item) => ipcRenderer.send('bookmarks:add', item),
  removeBookmark: (id) => ipcRenderer.send('bookmarks:remove', id),
  clearHistory: () => ipcRenderer.send('history:clear'),
  openDownload: (savePath) => ipcRenderer.send('downloads:open', savePath),
  showDownloadInFolder: (savePath) => ipcRenderer.send('downloads:show', savePath),
  markDownloadsRead: (id) => ipcRenderer.send('downloads:mark-read', id),
  deleteAllDownloads: () => ipcRenderer.send('downloads:delete-all'),
  copyText: (text) => ipcRenderer.send('clipboard:copy', text),
  updateSettings: (settings) => ipcRenderer.send('settings:update', settings),
  toggleDevTools: () => ipcRenderer.send('devtools:toggle'),
  printPage: () => ipcRenderer.send('page:print'),
  clearCacheAndCookies: () => ipcRenderer.send('data:clear-cache'),

  // Extensions & Browser Data Import
  loadUnpackedExtension: () => ipcRenderer.invoke('extensions:load-unpacked'),
  installDetectedExtension: (extPath) => ipcRenderer.invoke('extensions:install-detected', extPath),
  toggleExtension: (id, enabled) => ipcRenderer.invoke('extensions:toggle', { id, enabled }),
  toggleExtensionPin: (id, pinned) => ipcRenderer.invoke('extensions:toggle-pin', { id, pinned }),
  activateExtensionAction: (runtimeId, anchorRect) => ipcRenderer.send('extensions:activate', { runtimeId, anchorRect }),
  removeExtension: (id) => ipcRenderer.invoke('extensions:remove', id),
  detectExternalBrowsers: () => ipcRenderer.invoke('import:detect-browsers'),
  runBrowserImport: (payload) => ipcRenderer.invoke('import:run', payload),

  // Events from main process
  onTabsUpdated: (cb) => subscribe('tabs:updated', cb),
  onBrowserNotify: (cb) => subscribe('browser:notify', cb),
  onMaximizedChanged: (cb) => subscribe('window:maximized-changed', cb),
  onThemeChanged: (cb) => subscribe('theme:changed', cb),
  onBookmarksUpdated: (cb) => subscribe('bookmarks:updated', cb),
  onHistoryUpdated: (cb) => subscribe('history:updated', cb),
  onDownloadsUpdated: (cb) => subscribe('downloads:updated', cb),
  onExtensionsUpdated: (cb) => subscribe('extensions:updated', cb),
  onBlockedCount: (cb) => subscribe('privacy:blocked-count', cb),
  onSettingsUpdated: (cb) => subscribe('settings:updated', cb),
  onFindResult: (cb) => subscribe('find:result', cb),
  onFocusUrl: (cb) => subscribe('chrome:focus-url', cb),
  onBlurUrl: (cb) => subscribe('chrome:blur-url', cb),
  onOpenExtensionsPanel: (cb) => subscribe('chrome:open-extensions-panel', cb),
  onToggleFind: (cb) => subscribe('chrome:toggle-find', cb),
  onCloseFind: (cb) => subscribe('chrome:close-find', cb),
  onTabGridData: (cb) => subscribe('overlay:tab-grid-data', cb),
  onTabGridAnimate: (cb) => subscribe('overlay:tab-grid-animate', cb),
  onZoomData: (cb) => subscribe('overlay:zoom-data', cb),
  onExtensionsData: (cb) => subscribe('overlay:extensions-data', cb),
  onCaptureTheme: (cb) => subscribe('overlay:capture-theme', cb),
  onOmniboxData: (cb) => subscribe('overlay:omnibox-data', cb),
  onOmniboxMove: (cb) => subscribe('overlay:omnibox-move', cb),
  onFindFocus: (cb) => subscribe('overlay:find-focus', cb),
  onTranslateState: (cb) => subscribe('overlay:translate-state', cb),
  onToastData: (cb) => subscribe('overlay:toast-data', cb),
  onTooltipData: (cb) => subscribe('overlay:tooltip-data', cb),
  onLinkPreview: (cb) => subscribe('overlay:link-preview', cb),
  onSiteInfoData: (cb) => subscribe('overlay:site-info-data', cb),
  onContextMenuData: (cb) => subscribe('overlay:context-menu-data', cb),
  onLensData: (cb) => subscribe('overlay:lens-data', cb),
  onGroupEditorData: (cb) => subscribe('overlay:group-editor-data', cb),
  onCommandPaletteData: (cb) => subscribe('overlay:command-palette-data', cb),
  onWorkspaceChanged: (cb) => subscribe('workspace:changed', cb),
  onSplitChanged: (cb) => subscribe('split:changed', cb),
});
