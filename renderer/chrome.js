(() => {
  const api = window.browserAPI;

  const state = {
    tabs: [],
    activeTabId: null,
    splitTabIds: [],
    activeWorkspace: 'personal',
    bookmarks: [],
    history: [],
    downloads: [],
    extensions: [],
    detectedBrowsers: [],
    settings: {},
    resolvedTheme: 'light',
    blockedCount: 0,
    sidebarOpen: false,
    activeSidebarPanel: 'bookmarks',
    rightPanelOpen: false,
    activeSettingsSection: 'general',
    findBarOpen: false,
    tabsCollapsed: false,
    selectedImportPath: '',
    expandedDownloadIds: new Set(),
  };

  const tabNodeMap = new Map();

  const el = {
    btnSidebar: document.getElementById('btn-sidebar'),
    sidebarUnreadDot: document.getElementById('sidebar-unread-dot'),
    btnBack: document.getElementById('btn-back'),
    btnForward: document.getElementById('btn-forward'),
    urlHitbox: document.getElementById('url-hitbox'),
    urlForm: document.getElementById('url-form'),
    btnUrlReload: document.getElementById('btn-url-reload'),
    btnAiChat: document.getElementById('btn-ai-chat'),
    urlSiteFavicon: document.getElementById('url-site-favicon'),
    urlGlobeIcon: document.getElementById('url-globe-icon'),
    urlInput: document.getElementById('url-input'),
    btnUrlMic: document.getElementById('btn-url-mic'),
    btnUrlAction: document.getElementById('btn-url-action'),
    btnCollapseTabs: document.getElementById('btn-collapse-tabs'),
    zoomCluster: document.getElementById('zoom-cluster'),
    btnZoomIndicator: document.getElementById('btn-zoom-indicator'),
    zoomBadgeText: document.getElementById('zoom-badge-text'),
    btnZoomInlineReset: document.getElementById('btn-zoom-inline-reset'),
    btnExtensions: document.getElementById('btn-extensions'),
    pinnedExtActions: document.getElementById('pinned-ext-actions'),
    extActiveCount: document.getElementById('ext-active-count'),
    privateBadge: document.getElementById('private-badge'),
    btnBookmark: document.getElementById('btn-bookmark'),
    btnSettings: document.getElementById('btn-settings'),
    settingsUnreadDot: document.getElementById('settings-unread-dot'),
    btnWorkspace: document.getElementById('btn-workspace'),
    wsHeaderDot: document.getElementById('ws-header-dot'),
    wsHeaderLabel: document.getElementById('ws-header-label'),
    btnWinMin: document.getElementById('btn-win-min'),
    btnWinMax: document.getElementById('btn-win-max'),
    iconMax: document.getElementById('icon-max'),
    iconRestore: document.getElementById('icon-restore'),
    btnWinClose: document.getElementById('btn-win-close'),
    tabStrip: document.getElementById('tab-strip'),
    tabsContainer: document.getElementById('tabs-container'),
    btnNewTab: document.getElementById('btn-new-tab'),
    loadingBar: document.getElementById('loading-bar'),
    leftSidebar: document.getElementById('left-sidebar'),
    sidebarSegmented: document.getElementById('sidebar-segmented'),
    sidebarPill: document.getElementById('sidebar-pill'),
    downloadsTabBadge: document.getElementById('downloads-tab-badge'),
    rightPanel: document.getElementById('right-panel'),
    settingsSegmented: document.getElementById('settings-segmented'),
    settingsPill: document.getElementById('settings-pill'),
    shieldPillBadge: document.getElementById('shield-pill-badge'),
    bookmarksList: document.getElementById('bookmarks-list'),
    historyList: document.getElementById('history-list'),
    downloadsList: document.getElementById('downloads-list'),
    historySearch: document.getElementById('history-search'),
    btnAddBookmarkSidebar: document.getElementById('btn-add-bookmark-sidebar'),
    btnToggleNewBookmark: document.getElementById('btn-toggle-new-bookmark'),
    newBookmarkForm: document.getElementById('new-bookmark-form'),
    newBmTitle: document.getElementById('new-bm-title'),
    newBmUrl: document.getElementById('new-bm-url'),
    btnCancelNewBm: document.getElementById('btn-cancel-new-bm'),
    btnClearHistory: document.getElementById('btn-clear-history'),
    btnDeleteAllDownloads: document.getElementById('btn-delete-all-downloads'),
    settingHomepage: document.getElementById('setting-homepage'),
    btnSaveHomepage: document.getElementById('btn-save-homepage'),
    settingAdblock: document.getElementById('setting-adblock'),
    settingAlwaysTop: document.getElementById('setting-always-top'),
    settingVerticalTabs: document.getElementById('setting-vertical-tabs'),
    settingForceDark: document.getElementById('setting-force-dark'),
    verticalTabsList: document.getElementById('vertical-tabs-list'),
    btnVtNewTab: document.getElementById('btn-vt-new-tab'),
    btnVtToggleHorizontal: document.getElementById('btn-vt-toggle-horizontal'),
    btnAiFullpage: document.getElementById('btn-ai-fullpage'),
    aiSidebarFrame: document.getElementById('ai-sidebar-frame'),
    zoomValue: document.getElementById('zoom-value'),
    btnZoomOut: document.getElementById('btn-zoom-out'),
    btnZoomIn: document.getElementById('btn-zoom-in'),
    btnZoomReset: document.getElementById('btn-zoom-reset'),
    btnActionHome: document.getElementById('btn-action-home'),
    btnActionIncognito: document.getElementById('btn-action-incognito'),
    btnActionExtensions: document.getElementById('btn-action-extensions'),
    btnActionScreenshot: document.getElementById('btn-action-screenshot'),
    btnActionTranslate: document.getElementById('btn-action-translate'),
    btnActionLens: document.getElementById('btn-action-lens'),
    btnActionPalette: document.getElementById('btn-action-palette'),
    btnActionCast: document.getElementById('btn-action-cast'),
    btnActionFind: document.getElementById('btn-action-find'),
    btnActionSplit: document.getElementById('btn-action-split'),
    btnActionReader: document.getElementById('btn-action-reader'),
    btnActionPip: document.getElementById('btn-action-pip'),
    btnActionMute: document.getElementById('btn-action-mute'),
    btnActionCopyUrl: document.getElementById('btn-action-copy-url'),
    btnActionPrint: document.getElementById('btn-action-print'),
    btnActionDevtools: document.getElementById('btn-action-devtools'),
    btnActionHelp: document.getElementById('btn-action-help'),
    btnActionClearData: document.getElementById('btn-action-clear-data'),
    btnRescanBrowsers: document.getElementById('btn-rescan-browsers'),
    impBookmarks: document.getElementById('imp-bookmarks'),
    impHistory: document.getElementById('imp-history'),
    impExtensions: document.getElementById('imp-extensions'),
    impBookmarksStatus: document.getElementById('imp-bookmarks-status'),
    impHistoryStatus: document.getElementById('imp-history-status'),
    impExtensionsStatus: document.getElementById('imp-extensions-status'),
    btnRunImport: document.getElementById('btn-run-import'),
    importResult: document.getElementById('import-result'),
  };

  const GLOBE_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 3a14 14 0 0 0 0 18 14 14 0 0 0 0-18"/><path d="M3.6 9h16.8M3.6 15h16.8"/></svg>';

  const OPEN_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';

  const FOLDER_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>';

  const COPY_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';

  function getActiveTab() {
    return state.tabs.find((t) => t.id === state.activeTabId) || null;
  }

  function faviconUrlFor(url) {
    try {
      const u = new URL(url);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(u.hostname)}&sz=32`;
      }
    } catch {
      // ignore
    }
    return '';
  }

  function createSiteIconElement(primaryFavicon, url) {
    const wrap = document.createElement('span');
    wrap.className = 'item-icon-wrap';
    const src = primaryFavicon || faviconUrlFor(url);
    if (src) {
      const img = document.createElement('img');
      img.src = src;
      img.alt = '';
      img.onerror = () => {
        wrap.innerHTML = GLOBE_SVG;
      };
      wrap.appendChild(img);
    } else {
      wrap.innerHTML = GLOBE_SVG;
    }
    return wrap;
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.resolvedTheme || 'light');
    document.querySelectorAll('.theme-chip').forEach((chip) => {
      chip.classList.toggle('active', chip.dataset.themeChoice === (state.settings.theme || 'light'));
    });
  }

  function positionSegmentedPill(container, pillEl, activeBtn) {
    if (!container || !pillEl || !activeBtn) return;
    const width = activeBtn.offsetWidth;
    const offset = activeBtn.offsetLeft;
    if (width > 0) {
      pillEl.style.width = `${width}px`;
      pillEl.style.transform = `translateX(${offset}px)`;
    }
  }

  function closeAllCustomSelects(exceptEl = null) {
    document.querySelectorAll('.custom-select').forEach((cs) => {
      if (cs !== exceptEl) {
        cs.classList.remove('open');
        cs.querySelector('.custom-select-menu').classList.add('hidden');
      }
    });
  }

  function setupCustomSelect(containerId, onSelect) {
    const container = document.getElementById(containerId);
    if (!container) return null;
    const trigger = container.querySelector('.custom-select-trigger');
    const menu = container.querySelector('.custom-select-menu');
    const labelEl = container.querySelector('.cs-label');

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !container.classList.contains('open');
      closeAllCustomSelects(container);
      container.classList.toggle('open', willOpen);
      menu.classList.toggle('hidden', !willOpen);
    });

    const bindOptionClicks = () => {
      menu.querySelectorAll('.cs-option').forEach((opt) => {
        opt.addEventListener('click', (e) => {
          e.stopPropagation();
          setValue(opt.dataset.value, true);
          closeAllCustomSelects();
        });
      });
    };

    const setValue = (val, fireCallback = false) => {
      let matchedText = '';
      menu.querySelectorAll('.cs-option').forEach((opt) => {
        const isSel = opt.dataset.value === val;
        opt.classList.toggle('selected', isSel);
        if (isSel) matchedText = opt.textContent;
      });
      if (matchedText) labelEl.textContent = matchedText;
      if (fireCallback && onSelect) onSelect(val);
    };

    bindOptionClicks();
    return { container, menu, labelEl, setValue, bindOptionClicks };
  }

  let ddSearchEngine;
  let ddStartup;
  let ddDevtoolsMode;
  let ddImportSource;

  function syncLayout() {
    const isVertical = Boolean(state.settings.verticalTabs);
    const effectiveCollapsed = state.tabsCollapsed || isVertical;
    el.tabStrip.classList.toggle('collapsed', effectiveCollapsed);
    el.btnCollapseTabs.classList.toggle('active-toggle', state.tabsCollapsed);
    el.btnCollapseTabs.querySelector('.icon-collapse').classList.toggle('hidden', state.tabsCollapsed);
    el.btnCollapseTabs.querySelector('.icon-expand').classList.toggle('hidden', !state.tabsCollapsed);

    const isAiPanel = state.sidebarOpen && state.activeSidebarPanel === 'ai';
    el.leftSidebar.classList.toggle('hidden', !state.sidebarOpen);
    el.leftSidebar.classList.toggle('ai-wide', isAiPanel);
    el.rightPanel.classList.toggle('hidden', !state.rightPanelOpen);

    el.leftSidebar.classList.toggle('tabs-collapsed', effectiveCollapsed);
    el.rightPanel.classList.toggle('tabs-collapsed', effectiveCollapsed);

    el.btnSidebar.classList.toggle('active-toggle', state.sidebarOpen && !isAiPanel);
    el.btnAiChat.classList.toggle('active-toggle', isAiPanel);
    el.btnSettings.classList.toggle('active-toggle', state.rightPanelOpen);

    if (state.sidebarOpen) {
      requestAnimationFrame(() => {
        const activeBtn = el.sidebarSegmented.querySelector('.segmented-btn.active');
        positionSegmentedPill(el.sidebarSegmented, el.sidebarPill, activeBtn);
      });
    }

    if (state.rightPanelOpen) {
      requestAnimationFrame(() => {
        const activeBtn = el.settingsSegmented.querySelector('.segmented-btn.active');
        positionSegmentedPill(el.settingsSegmented, el.settingsPill, activeBtn);
      });
    }

    const leftWidth = state.sidebarOpen ? (el.leftSidebar.offsetWidth || (isAiPanel ? Math.max(340, Math.round(window.innerWidth * 0.30)) : 292)) : 0;

    api.updateLayout({
      sidebarOpen: state.sidebarOpen,
      leftSidebarWidth: leftWidth,
      rightPanelOpen: state.rightPanelOpen,
      findBarOpen: state.findBarOpen,
      tabsCollapsed: state.tabsCollapsed,
    });
  }

  function syncUrlRightButton(active) {
    const hasText = Boolean(el.urlInput.value.trim());
    const isLoading = Boolean(active && active.isLoading);
    const showClear = hasText || isLoading;
    el.btnUrlAction.classList.toggle('hidden', !showClear);
    el.btnUrlMic.classList.toggle('hidden', showClear);
  }

  function renderActiveTabControls() {
    const active = getActiveTab();
    if (!active) return;

    el.btnBack.disabled = !active.canGoBack;
    el.btnForward.disabled = !active.canGoForward;
    el.btnUrlReload.classList.toggle('loading', Boolean(active.isLoading));
    el.loadingBar.classList.toggle('hidden', !active.isLoading);

    if (active.favicon && !active.isNewTab) {
      el.urlSiteFavicon.src = active.favicon;
      el.urlSiteFavicon.classList.remove('hidden');
      el.urlGlobeIcon.classList.add('hidden');
      el.urlSiteFavicon.onerror = () => {
        el.urlSiteFavicon.classList.add('hidden');
        el.urlGlobeIcon.classList.remove('hidden');
      };
    } else {
      el.urlSiteFavicon.classList.add('hidden');
      el.urlGlobeIcon.classList.remove('hidden');
    }

    const zoom = active.zoomPercent || 100;
    const isZoomed = zoom !== 100;
    el.zoomValue.textContent = `${zoom}%`;
    el.zoomCluster.classList.toggle('hidden', !isZoomed);
    el.btnZoomIndicator.classList.toggle('zoomed', isZoomed);
    el.zoomBadgeText.classList.toggle('hidden', !isZoomed);
    el.zoomBadgeText.textContent = `${zoom}%`;
    el.btnZoomInlineReset.classList.toggle('hidden', !isZoomed);

    if (document.activeElement !== el.urlInput) {
      el.urlInput.value = active.url || '';
    }
    syncUrlRightButton(active);

    const engineName = state.settings.searchEngine || 'google';
    const capitalizedEngine = engineName.charAt(0).toUpperCase() + engineName.slice(1);
    el.urlInput.placeholder = active.isIncognito
      ? `Private • Search ${capitalizedEngine} or type a URL`
      : `Search ${capitalizedEngine} or type a URL`;

    const isSecure = /^https:\/\//i.test(active.url || '');
    el.btnUrlReload.classList.toggle('secure', isSecure);

    const isBookmarked = Boolean(
      active.url && state.bookmarks.some((b) => b.url === active.url)
    );
    el.btnBookmark.classList.toggle('bookmarked', isBookmarked);
    el.btnBookmark.title = isBookmarked ? 'Remove bookmark' : 'Bookmark this page';
  }

  function buildTabElement(tab) {
    const pill = document.createElement('div');
    pill.className = 'tab-pill';
    pill.dataset.tabId = tab.id;

    const groupDot = document.createElement('span');
    groupDot.className = 'tab-group-dot hidden';
    pill.appendChild(groupDot);

    const iconSlot = document.createElement('span');
    iconSlot.className = 'tab-icon-slot';
    pill.appendChild(iconSlot);

    const titleSpan = document.createElement('span');
    titleSpan.className = 'tab-title';
    pill.appendChild(titleSpan);

    const audioBtn = document.createElement('button');
    audioBtn.className = 'tab-audio-btn hidden';
    audioBtn.type = 'button';
    audioBtn.title = 'Mute / Unmute';
    audioBtn.innerHTML =
      '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="2.5 6 5.5 6 9 3 9 13 5.5 10 2.5 10"/><path d="M11.5 5.5a3.5 3.5 0 0 1 0 5"/></svg>';
    audioBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      api.toggleTabMute(tab.id);
    });
    pill.appendChild(audioBtn);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'tab-close-btn';
    closeBtn.type = 'button';
    closeBtn.title = 'Close tab';
    closeBtn.innerHTML = '&times;';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      api.closeTab(tab.id);
    });
    pill.appendChild(closeBtn);

    pill.addEventListener('click', () => {
      if (tab.id !== state.activeTabId) api.activateTab(tab.id);
    });

    pill.addEventListener('auxclick', (e) => {
      if (e.button === 1) {
        e.preventDefault();
        api.closeTab(tab.id);
      }
    });

    pill.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      api.openTabContextMenu(tab.id);
    });

    // Tab Drag-and-Drop (reorder horizontally or tear-off/attach across windows)
    pill.addEventListener('mousedown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const startX = e.clientX;
      const startY = e.clientY;
      let dragging = false;

      const onMove = (me) => {
        const dx = me.clientX - startX;
        const dy = me.clientY - startY;
        if (!dragging && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
          dragging = true;
          pill.classList.add('dragging');
        }
        if (!dragging) return;
        const stripRect = el.tabsContainer.getBoundingClientRect();
        if (Math.abs(me.clientY - (stripRect.top + stripRect.height / 2)) <= 54) {
          const pills = Array.from(el.tabsContainer.querySelectorAll('.tab-pill'));
          for (let i = 0; i < pills.length; i++) {
            const p = pills[i];
            if (p === pill) continue;
            const r = p.getBoundingClientRect();
            if (me.clientX >= r.left && me.clientX <= r.right) {
              api.reorderTab(tab.id, i);
              break;
            }
          }
        }
      };

      const onUp = (ue) => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        if (!dragging) return;
        pill.classList.remove('dragging');
        const stripRect = el.tabsContainer.getBoundingClientRect();
        if (Math.abs(ue.clientY - (stripRect.top + stripRect.height / 2)) > 56) {
          api.dropTabOutside(tab.id, ue.screenX, ue.screenY);
        }
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    });

    return pill;
  }

  function updateTabElement(pill, tab) {
    pill.classList.toggle('active', tab.id === state.activeTabId);
    pill.classList.toggle('pinned', Boolean(tab.isPinned));
    pill.style.setProperty('--tab-accent-rgb', tab.accentRgb || '86, 130, 239');
    pill.style.setProperty('--tab-accent-rgb2', tab.accentRgb2 || tab.accentRgb || '0, 72, 255');
    pill.title = tab.group ? `[${tab.group.name}] ${tab.title || 'New Tab'}` : (tab.title || 'New Tab');

    const groupDot = pill.querySelector('.tab-group-dot');
    if (groupDot) {
      groupDot.classList.toggle('hidden', !tab.group);
      if (tab.group) groupDot.style.background = tab.group.color;
    }

    const titleSpan = pill.querySelector('.tab-title');
    if (titleSpan.textContent !== (tab.title || 'New Tab')) {
      titleSpan.textContent = tab.title || 'New Tab';
    }

    const audioBtn = pill.querySelector('.tab-audio-btn');
    const showAudio = Boolean(tab.isAudible || tab.isMuted);
    audioBtn.classList.toggle('hidden', !showAudio);
    audioBtn.title = tab.isMuted ? 'Unmute site' : 'Mute site';
    audioBtn.style.opacity = tab.isMuted ? '0.45' : '1';

    const iconSlot = pill.querySelector('.tab-icon-slot');
    const firstChar = (tab.title || 'N').trim().charAt(0).toUpperCase() || 'N';
    const nextStateKey = tab.isLoading ? 'loading' : tab.favicon ? `img:${tab.favicon}` : `char:${firstChar}`;

    if (iconSlot.dataset.stateKey !== nextStateKey) {
      iconSlot.dataset.stateKey = nextStateKey;
      iconSlot.innerHTML = '';
      if (tab.isLoading) {
        const spinner = document.createElement('span');
        spinner.className = 'tab-spinner';
        iconSlot.appendChild(spinner);
      } else if (tab.favicon) {
        const img = document.createElement('img');
        img.className = 'tab-favicon';
        img.src = tab.favicon;
        img.alt = '';
        img.onerror = () => {
          iconSlot.dataset.stateKey = `char:${firstChar}`;
          iconSlot.innerHTML = `<span class="tab-favicon-fallback">${firstChar}</span>`;
        };
        iconSlot.appendChild(img);
      } else {
        const badge = document.createElement('span');
        badge.className = 'tab-favicon-fallback';
        badge.textContent = firstChar;
        iconSlot.appendChild(badge);
      }
    }
  }

  function renderTabs() {
    const currentIds = new Set(state.tabs.map((t) => t.id));
    for (const [id, node] of tabNodeMap.entries()) {
      if (!currentIds.has(id)) {
        node.remove();
        tabNodeMap.delete(id);
      }
    }

    el.tabsContainer.innerHTML = '';

    const splitSet = state.splitTabIds.length === 2 ? new Set(state.splitTabIds) : null;
    const splitTabs = splitSet
      ? state.splitTabIds.map((id) => state.tabs.find((t) => t.id === id)).filter(Boolean)
      : [];
    let splitRendered = false;

    const groupCounts = new Map();
    for (const t of state.tabs) {
      if (t.group) groupCounts.set(t.group.id, (groupCounts.get(t.group.id) || 0) + 1);
    }
    const renderedGroupChips = new Set();

    state.tabs.forEach((tab) => {
      let node = tabNodeMap.get(tab.id);
      if (!node) {
        node = buildTabElement(tab);
        tabNodeMap.set(tab.id, node);
      }
      updateTabElement(node, tab);

      // Render unified Split View pill when encountering first split tab
      if (splitTabs.length === 2 && splitSet.has(tab.id)) {
        if (!splitRendered) {
          splitRendered = true;
          const wrap = document.createElement('div');
          wrap.className = 'tab-split-wrap';
          const n0 = tabNodeMap.get(splitTabs[0].id) || buildTabElement(splitTabs[0]);
          const n1 = tabNodeMap.get(splitTabs[1].id) || buildTabElement(splitTabs[1]);
          tabNodeMap.set(splitTabs[0].id, n0);
          tabNodeMap.set(splitTabs[1].id, n1);
          updateTabElement(n0, splitTabs[0]);
          updateTabElement(n1, splitTabs[1]);

          const swapBtn = document.createElement('button');
          swapBtn.type = 'button';
          swapBtn.className = 'tab-split-swap';
          swapBtn.dataset.tip = 'Swap Split Panes';
          swapBtn.innerHTML =
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/></svg>';
          swapBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            api.swapSplitTabs();
          });

          wrap.appendChild(n0);
          wrap.appendChild(swapBtn);
          wrap.appendChild(n1);
          el.tabsContainer.appendChild(wrap);
        }
        return;
      }

      // Render collapsible Tab Group header chip once per group
      if (tab.group) {
        if (!renderedGroupChips.has(tab.group.id)) {
          renderedGroupChips.add(tab.group.id);
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'tab-group-chip';
          chip.style.setProperty('--grp-color', tab.group.color || '#3b82f6');
          chip.innerHTML = `<span></span><span class="tab-group-count">${groupCounts.get(tab.group.id) || 1}</span>`;
          chip.firstElementChild.textContent = tab.group.name || 'Group';
          chip.addEventListener('click', () => {
            api.groupAction({ groupId: tab.group.id, action: 'toggle-collapse' });
          });
          chip.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            api.openGroupEditor(tab.group.id, getRect(chip));
          });
          el.tabsContainer.appendChild(chip);
        }
        if (tab.group.collapsed) return;
      }

      el.tabsContainer.appendChild(node);
    });

    // Always keep Left Sidebar -> Tabs vertical list synced
    if (el.verticalTabsList) {
      el.verticalTabsList.innerHTML = '';
      for (const tab of state.tabs) {
        const item = document.createElement('div');
        item.className = `vt-item${tab.id === state.activeTabId ? ' active' : ''}`;
        const dot = tab.group
          ? `<span style="width:7px;height:7px;border-radius:50%;background:${tab.group.color};flex-shrink:0;"></span>`
          : '';
        const fav = tab.favicon
          ? `<img src="${tab.favicon}" alt="" onerror="this.style.display='none'" />`
          : '';
        const splitTag = splitSet && splitSet.has(tab.id)
          ? '<span style="font-size:9px;padding:1px 5px;border-radius:5px;background:rgba(86,130,239,0.2);color:#5682ef;">Split</span>'
          : '';
        item.innerHTML = `${dot}${fav}<span class="vt-item-title"></span>${splitTag}<button class="vt-close" type="button">&times;</button>`;
        item.querySelector('.vt-item-title').textContent = tab.title || 'New Tab';
        item.querySelector('.vt-close').addEventListener('click', (e) => {
          e.stopPropagation();
          api.closeTab(tab.id);
        });
        item.addEventListener('click', () => api.activateTab(tab.id));
        item.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          api.openTabContextMenu(tab.id);
        });
        el.verticalTabsList.appendChild(item);
      }
    }

    renderActiveTabControls();
  }

  function renderBookmarks() {
    el.bookmarksList.innerHTML = '';
    if (state.bookmarks.length === 0) {
      el.bookmarksList.innerHTML = '<div class="empty-state">No bookmarks saved yet.</div>';
      return;
    }

    for (const bm of state.bookmarks) {
      const row = document.createElement('div');
      row.className = 'list-item';

      const mainRow = document.createElement('div');
      mainRow.className = 'list-item-row';
      mainRow.appendChild(createSiteIconElement(bm.favicon, bm.url));

      const info = document.createElement('div');
      info.className = 'list-item-info';
      info.innerHTML = '<div class="list-item-title"></div><div class="list-item-sub"></div>';
      info.querySelector('.list-item-title').textContent = bm.title || bm.url;
      info.querySelector('.list-item-sub').textContent = bm.url;
      mainRow.appendChild(info);

      const delBtn = document.createElement('button');
      delBtn.className = 'item-action-btn';
      delBtn.title = 'Remove bookmark';
      delBtn.innerHTML = '&times;';
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        api.removeBookmark(bm.id);
      });
      mainRow.appendChild(delBtn);

      row.appendChild(mainRow);
      row.addEventListener('click', () => api.navigate(bm.url));
      el.bookmarksList.appendChild(row);
    }
  }

  function renderHistory() {
    const query = (el.historySearch.value || '').trim().toLowerCase();
    const filtered = query
      ? state.history.filter(
          (h) =>
            (h.title || '').toLowerCase().includes(query) ||
            (h.url || '').toLowerCase().includes(query)
        )
      : state.history;

    el.historyList.innerHTML = '';
    if (filtered.length === 0) {
      el.historyList.innerHTML = '<div class="empty-state">No history entries found.</div>';
      return;
    }

    for (const item of filtered.slice(0, 140)) {
      const row = document.createElement('div');
      row.className = 'list-item';

      const mainRow = document.createElement('div');
      mainRow.className = 'list-item-row';
      mainRow.appendChild(createSiteIconElement('', item.url));

      const info = document.createElement('div');
      info.className = 'list-item-info';
      info.innerHTML = '<div class="list-item-title"></div><div class="list-item-sub"></div>';
      info.querySelector('.list-item-title').textContent = item.title || item.url;
      info.querySelector('.list-item-sub').textContent = item.url;
      mainRow.appendChild(info);

      row.appendChild(mainRow);
      row.addEventListener('click', () => api.navigate(item.url));
      el.historyList.appendChild(row);
    }
  }

  function formatBytes(bytes) {
    if (!bytes) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB'];
    let val = bytes;
    let idx = 0;
    while (val >= 1024 && idx < units.length - 1) {
      val /= 1024;
      idx++;
    }
    return `${val.toFixed(idx === 0 ? 0 : 1)} ${units[idx]}`;
  }

  function formatTime(ts) {
    if (!ts) return '—';
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function updateDownloadBadges() {
    const unreadCount = state.downloads.filter((d) => d.unread).length;
    el.settingsUnreadDot.classList.toggle('hidden', unreadCount === 0);
    el.downloadsTabBadge.classList.toggle('hidden', unreadCount === 0);
    el.downloadsTabBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
  }

  function renderDownloads() {
    updateDownloadBadges();
    el.downloadsList.innerHTML = '';

    if (state.downloads.length === 0) {
      el.downloadsList.innerHTML = '<div class="empty-state">No downloads yet.</div>';
      return;
    }

    for (const dl of state.downloads) {
      const isExpanded = state.expandedDownloadIds.has(dl.id);
      const row = document.createElement('div');
      row.className = `list-item${dl.unread ? ' unread' : ''}`;

      const mainRow = document.createElement('div');
      mainRow.className = 'list-item-row';

      const iconWrap = document.createElement('span');
      iconWrap.className = 'item-icon-wrap';
      iconWrap.innerHTML =
        `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>${dl.unread ? '<span class="dl-unread-dot"></span>' : ''}`;
      mainRow.appendChild(iconWrap);

      const statusText =
        dl.state === 'completed'
          ? `Completed • ${formatBytes(dl.totalBytes || dl.receivedBytes)}`
          : dl.state === 'progressing'
          ? `${formatBytes(dl.receivedBytes)}${dl.totalBytes ? ` / ${formatBytes(dl.totalBytes)}` : ''} • ${formatBytes(dl.speedBytesPerSec || 0)}/s`
          : dl.state;

      const info = document.createElement('div');
      info.className = 'list-item-info';
      info.innerHTML = '<div class="list-item-title"></div><div class="list-item-sub"></div>';
      info.querySelector('.list-item-title').textContent = dl.filename;
      info.querySelector('.list-item-sub').textContent = statusText;
      mainRow.appendChild(info);

      if (dl.state === 'completed' && dl.savePath) {
        const actions = document.createElement('div');
        actions.className = 'item-actions-group';

        const openBtn = document.createElement('button');
        openBtn.className = 'item-action-btn';
        openBtn.title = 'Open file';
        openBtn.innerHTML = OPEN_SVG;
        openBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          api.markDownloadsRead(dl.id);
          api.openDownload(dl.savePath);
        });

        const folderBtn = document.createElement('button');
        folderBtn.className = 'item-action-btn';
        folderBtn.title = 'Show in Folder';
        folderBtn.innerHTML = FOLDER_SVG;
        folderBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          api.markDownloadsRead(dl.id);
          api.showDownloadInFolder(dl.savePath);
        });

        actions.appendChild(openBtn);
        actions.appendChild(folderBtn);
        mainRow.appendChild(actions);
      }

      row.appendChild(mainRow);

      // Expandable Details Drawer (click or >2s hover)
      const details = document.createElement('div');
      details.className = `dl-details${isExpanded ? '' : ' hidden'}`;
      const speedStr = dl.speedBytesPerSec ? `${formatBytes(dl.speedBytesPerSec)}/s` : '—';
      details.innerHTML = `
        <div class="dl-detail-url-row">
          <span class="dl-detail-url"></span>
          <button type="button" class="item-action-btn btn-dl-open-link" title="Open source in new tab">${OPEN_SVG}</button>
          <button type="button" class="item-action-btn btn-dl-copy-link" title="Copy download URL">${COPY_SVG}</button>
        </div>
        <div class="dl-meta-grid">
          <span>Speed: <strong>${speedStr}</strong></span>
          <span>Size: <strong>${formatBytes(dl.totalBytes || dl.receivedBytes)}</strong></span>
          <span>Started: <strong>${formatTime(dl.startedAt)}</strong></span>
          <span>Finished: <strong>${formatTime(dl.completedAt)}</strong></span>
        </div>
      `;
      details.querySelector('.dl-detail-url').textContent = dl.url || 'Local capture';
      details.querySelector('.btn-dl-open-link').addEventListener('click', (e) => {
        e.stopPropagation();
        if (dl.url && /^https?:/i.test(dl.url)) api.createTab(dl.url);
      });
      details.querySelector('.btn-dl-copy-link').addEventListener('click', (e) => {
        e.stopPropagation();
        if (dl.url) {
          api.copyText(dl.url);
          showSettingsFeedback('Download URL copied');
        }
      });
      row.appendChild(details);

      // Click expands/collapses details and marks as read
      row.addEventListener('click', () => {
        if (dl.unread) api.markDownloadsRead(dl.id);
        if (state.expandedDownloadIds.has(dl.id)) {
          state.expandedDownloadIds.delete(dl.id);
          details.classList.add('hidden');
        } else {
          state.expandedDownloadIds.add(dl.id);
          details.classList.remove('hidden');
        }
      });

      // Hover >= 2.2s reveals details automatically
      let hoverTimer = null;
      row.addEventListener('mouseenter', () => {
        hoverTimer = setTimeout(() => {
          state.expandedDownloadIds.add(dl.id);
          details.classList.remove('hidden');
          if (dl.unread) api.markDownloadsRead(dl.id);
        }, 2200);
      });
      row.addEventListener('mouseleave', () => {
        if (hoverTimer) {
          clearTimeout(hoverTimer);
          hoverTimer = null;
        }
      });

      el.downloadsList.appendChild(row);
    }
  }

  function renderExtensions() {
    const activeCount = (state.extensions || []).filter((e) => e.enabled).length;
    el.extActiveCount.classList.toggle('hidden', activeCount === 0);
    el.extActiveCount.textContent = String(activeCount);

    el.pinnedExtActions.innerHTML = '';
    for (const ext of state.extensions || []) {
      if (!ext.pinned || !ext.enabled || !ext.runtimeId) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pinned-ext-btn';
      btn.dataset.tip = ext.name;
      const img = document.createElement('img');
      img.src = `crx://extension-icon/${ext.runtimeId}/32/2`;
      img.alt = ext.name;
      img.onerror = () => {
        btn.innerHTML = `<span style="font-size:11px;font-weight:700;">${ext.name.charAt(0).toUpperCase()}</span>`;
      };
      btn.appendChild(img);
      btn.addEventListener('click', () => {
        api.activateExtensionAction(ext.runtimeId, getRect(btn));
      });
      el.pinnedExtActions.appendChild(btn);
    }
  }

  function renderDetectedBrowsers() {
    if (!ddImportSource) return;
    ddImportSource.menu.innerHTML = '';

    if (!state.detectedBrowsers || state.detectedBrowsers.length === 0) {
      ddImportSource.labelEl.textContent = 'No browser profiles found';
      state.selectedImportPath = '';
      el.btnRunImport.disabled = true;
      updateImportProfileMeta();
      return;
    }

    el.btnRunImport.disabled = false;
    state.detectedBrowsers.forEach((b, i) => {
      const opt = document.createElement('button');
      opt.type = 'button';
      opt.className = 'cs-option';
      opt.dataset.value = b.profilePath;
      opt.textContent = `${b.browserName} (${b.profileName})`;
      ddImportSource.menu.appendChild(opt);
      if (i === 0 && !state.selectedImportPath) {
        state.selectedImportPath = b.profilePath;
      }
    });
    ddImportSource.bindOptionClicks();
    ddImportSource.setValue(state.selectedImportPath || state.detectedBrowsers[0].profilePath, false);
    updateImportProfileMeta();
  }

  function updateImportProfileMeta() {
    const prof = state.detectedBrowsers.find((b) => b.profilePath === state.selectedImportPath);
    if (!prof) {
      el.impBookmarksStatus.textContent = '';
      el.impHistoryStatus.textContent = '';
      el.impExtensionsStatus.textContent = '';
      return;
    }
    el.impBookmarks.disabled = !prof.hasBookmarks;
    el.impHistory.disabled = !prof.hasHistory;
    el.impExtensions.disabled = prof.extensionsCount === 0;
    el.impBookmarksStatus.textContent = prof.hasBookmarks ? 'Ready' : 'None';
    el.impHistoryStatus.textContent = prof.hasHistory ? 'Ready' : 'None';
    el.impExtensionsStatus.textContent = prof.extensionsCount > 0 ? `${prof.extensionsCount}` : 'None';
  }

  async function scanExternalBrowsers() {
    state.detectedBrowsers = await api.detectExternalBrowsers();
    renderDetectedBrowsers();
    renderExtensions();
  }

  function renderSettings() {
    if (ddSearchEngine) ddSearchEngine.setValue(state.settings.searchEngine || 'google');
    if (ddStartup) ddStartup.setValue(state.settings.startupMode || 'newtab');
    if (ddDevtoolsMode) ddDevtoolsMode.setValue(state.settings.devtoolsMode || 'right');
    el.settingHomepage.value = state.settings.homepage || 'https://www.google.com';
    el.settingAdblock.checked = state.settings.adBlockEnabled !== false;
    el.settingAlwaysTop.checked = Boolean(state.settings.alwaysOnTop);
    if (el.settingVerticalTabs) el.settingVerticalTabs.checked = Boolean(state.settings.verticalTabs);
    if (el.settingForceDark) el.settingForceDark.checked = Boolean(state.settings.forceDarkWeb);
    el.shieldPillBadge.textContent = `${state.blockedCount}`;
    applyTheme();
  }

  function renderWorkspaceHeader(wsId) {
    state.activeWorkspace = wsId || 'personal';
    const colors = { personal: '#3b82f6', work: '#8b5cf6', study: '#10b981' };
    el.wsHeaderDot.style.background = colors[state.activeWorkspace] || '#3b82f6';
    el.wsHeaderLabel.textContent = state.activeWorkspace.charAt(0).toUpperCase() + state.activeWorkspace.slice(1);
  }

  function setMaximizeIcon(isMaximized) {
    el.iconMax.classList.toggle('hidden', isMaximized);
    el.iconRestore.classList.toggle('hidden', !isMaximized);
    el.btnWinMax.dataset.tip = isMaximized ? 'Restore' : 'Maximize';
  }

  function showSettingsFeedback(message) {
    api.showToast('Prizm', message);
  }

  function switchSidebarTab(panelName, persist = true) {
    state.activeSidebarPanel = panelName;
    el.sidebarSegmented.querySelectorAll('.segmented-btn').forEach((btn) => {
      const isActive = btn.dataset.panel === panelName;
      btn.classList.toggle('active', isActive);
      if (isActive) positionSegmentedPill(el.sidebarSegmented, el.sidebarPill, btn);
    });
    document.getElementById('panel-tabs').classList.toggle('hidden', panelName !== 'tabs');
    document.getElementById('panel-ai').classList.toggle('hidden', panelName !== 'ai');
    document.getElementById('panel-bookmarks').classList.toggle('hidden', panelName !== 'bookmarks');

    if (panelName === 'ai' && el.aiSidebarFrame && el.aiSidebarFrame.getAttribute('src') === 'about:blank') {
      el.aiSidebarFrame.src = 'pages/ai-chat/index.html';
    }
    if (state.sidebarOpen) syncLayout();

    if (persist) {
      api.updateSettings({ activeSidebarPanel: panelName });
    }
  }

  function switchSettingsSection(sectionName) {
    state.activeSettingsSection = sectionName;
    closeAllCustomSelects();
    el.settingsSegmented.querySelectorAll('.segmented-btn').forEach((btn) => {
      const isActive = btn.dataset.section === sectionName;
      btn.classList.toggle('active', isActive);
      if (isActive) positionSegmentedPill(el.settingsSegmented, el.settingsPill, btn);
    });
    document.getElementById('section-general').classList.toggle('hidden', sectionName !== 'general');
    document.getElementById('section-downloads').classList.toggle('hidden', sectionName !== 'downloads');
    document.getElementById('section-history').classList.toggle('hidden', sectionName !== 'history');

    if (sectionName === 'general' && state.detectedBrowsers.length === 0) {
      scanExternalBrowsers();
    }
  }

  function openFindBar() {
    state.findBarOpen = true;
    api.openFindOverlay();
  }

  function closeFindBar() {
    state.findBarOpen = false;
    api.closeFindOverlay();
  }

  function getRect(node) {
    const r = node.getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
  }

  function bindEvents() {
    document.addEventListener('click', () => closeAllCustomSelects());

    ddSearchEngine = setupCustomSelect('dd-search-engine', (val) => {
      api.updateSettings({ searchEngine: val });
      showSettingsFeedback('Search engine updated');
    });
    ddStartup = setupCustomSelect('dd-startup', (val) => {
      api.updateSettings({ startupMode: val });
      showSettingsFeedback('Startup updated');
    });
    ddDevtoolsMode = setupCustomSelect('dd-devtools-mode', (val) => {
      api.updateSettings({ devtoolsMode: val });
      showSettingsFeedback('Inspect dock updated');
    });
    ddImportSource = setupCustomSelect('dd-import-source', (val) => {
      state.selectedImportPath = val;
      updateImportProfileMeta();
    });

    window.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey) {
          e.preventDefault();
          api.zoom(e.deltaY < 0 ? 'in' : 'out');
        }
      },
      { passive: false }
    );

    el.btnWinMin.addEventListener('click', () => api.minimizeWindow());
    el.btnWinMax.addEventListener('click', () => api.toggleMaximizeWindow());
    el.btnWinClose.addEventListener('click', () => api.closeWindow());

    el.btnSidebar.addEventListener('click', () => {
      if (state.sidebarOpen && state.activeSidebarPanel === 'ai') {
        switchSidebarTab('tabs');
      } else {
        state.sidebarOpen = !state.sidebarOpen;
        if (state.sidebarOpen && state.activeSidebarPanel === 'ai') {
          switchSidebarTab('tabs');
        }
      }
      syncLayout();
    });

    el.btnExtensions.addEventListener('click', () => {
      api.toggleExtensionsPopover(getRect(el.btnExtensions));
    });

    el.btnSettings.addEventListener('click', () => {
      state.rightPanelOpen = !state.rightPanelOpen;
      syncLayout();
    });

    el.btnWorkspace.addEventListener('click', () => {
      api.openWorkspaceMenu(getRect(el.btnWorkspace));
    });

    el.btnBack.addEventListener('click', () => api.goBack());
    el.btnForward.addEventListener('click', () => api.goForward());
    el.btnNewTab.addEventListener('click', () => api.createTab(''));

    el.btnUrlReload.addEventListener('click', (e) => {
      e.stopPropagation();
      api.openSiteInfo(getRect(el.btnUrlReload));
    });

    el.btnAiChat.addEventListener('click', () => {
      if (state.sidebarOpen && state.activeSidebarPanel === 'ai') {
        state.sidebarOpen = false;
      } else {
        state.sidebarOpen = true;
        switchSidebarTab('ai', false);
      }
      syncLayout();
    });

    el.btnAiFullpage.addEventListener('click', () => {
      state.sidebarOpen = false;
      syncLayout();
      api.openAiFullPage();
    });

    el.btnCollapseTabs.addEventListener('click', () => {
      const anchorRect = el.btnCollapseTabs.getBoundingClientRect();
      const targetX = anchorRect.left + anchorRect.width / 2;
      const targetY = anchorRect.top + anchorRect.height / 2;
      const nodes = Array.from(el.tabsContainer.children);

      if (!state.tabsCollapsed) {
        // Animate every tab/group gliding smoothly into the collapse button
        nodes.forEach((node, i) => {
          const r = node.getBoundingClientRect();
          const dx = targetX - (r.left + r.width / 2);
          const dy = targetY - (r.top + r.height / 2);
          node.style.transitionDelay = `${Math.min(i * 18, 90)}ms`;
          node.style.transform = `translate(${dx}px, ${dy}px) scale(0.18)`;
          node.style.opacity = '0';
        });
        setTimeout(() => {
          state.tabsCollapsed = true;
          syncLayout();
          nodes.forEach((n) => {
            n.style.transitionDelay = '';
            n.style.transform = '';
            n.style.opacity = '';
          });
        }, 230);
      } else {
        state.tabsCollapsed = false;
        syncLayout();
        // Start tabs at collapse button origin, then fan out cleanly into the row
        requestAnimationFrame(() => {
          const expandedNodes = Array.from(el.tabsContainer.children);
          expandedNodes.forEach((node) => {
            const r = node.getBoundingClientRect();
            const dx = targetX - (r.left + r.width / 2);
            const dy = targetY - (r.top + r.height / 2);
            node.style.transition = 'none';
            node.style.transform = `translate(${dx}px, ${dy}px) scale(0.18)`;
            node.style.opacity = '0';
          });
          void el.tabsContainer.offsetWidth;
          requestAnimationFrame(() => {
            expandedNodes.forEach((node, i) => {
              node.style.transition = '';
              node.style.transitionDelay = `${Math.min(i * 22, 110)}ms`;
              node.style.transform = 'translate(0, 0) scale(1)';
              node.style.opacity = '1';
            });
            setTimeout(() => {
              expandedNodes.forEach((n) => { n.style.transitionDelay = ''; });
            }, 340);
          });
        });
      }
    });

    el.btnCollapseTabs.addEventListener('mouseenter', () => {
      if (state.tabsCollapsed) api.hoverTabGridOverlay(true, getRect(el.btnCollapseTabs));
    });

    el.btnCollapseTabs.addEventListener('mouseleave', () => {
      if (state.tabsCollapsed) api.hoverTabGridOverlay(false);
    });

    el.btnZoomIndicator.addEventListener('mouseenter', () => {
      api.hoverZoomOverlay(true, getRect(el.zoomCluster));
    });
    el.btnZoomIndicator.addEventListener('mouseleave', () => {
      api.hoverZoomOverlay(false);
    });
    el.btnZoomIndicator.addEventListener('click', () => {
      api.hoverZoomOverlay(true, getRect(el.zoomCluster));
    });
    el.btnZoomInlineReset.addEventListener('click', () => api.zoom('reset'));

    el.urlHitbox.addEventListener('mousedown', (e) => {
      if (
        e.target === el.btnUrlAction ||
        el.btnUrlAction.contains(e.target) ||
        e.target === el.btnUrlReload ||
        el.btnUrlReload.contains(e.target)
      ) {
        return;
      }
      if (document.activeElement !== el.urlInput) {
        e.preventDefault();
        el.urlInput.focus();
        el.urlInput.select();
      }
    });

    el.urlForm.addEventListener('submit', (e) => {
      e.preventDefault();
      api.hideOmnibox();
      api.navigate(el.urlInput.value);
      el.urlInput.blur();
    });

    el.urlInput.addEventListener('focus', () => el.urlInput.select());
    el.urlInput.addEventListener('input', () => {
      const q = el.urlInput.value;
      syncUrlRightButton(getActiveTab());
      if (q.trim()) api.queryOmnibox(q, getRect(el.urlHitbox));
      else api.hideOmnibox();
    });
    el.urlInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        api.moveOmniboxSelection(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        api.moveOmniboxSelection(-1);
      } else if (e.key === 'Escape') {
        api.hideOmnibox();
      }
    });
    el.urlInput.addEventListener('blur', () => {
      setTimeout(() => api.hideOmnibox(), 120);
      const active = getActiveTab();
      if (active) el.urlInput.value = active.url || '';
    });

    el.btnUrlAction.addEventListener('click', () => {
      const active = getActiveTab();
      if (active && active.isLoading) {
        api.stop();
      } else {
        el.urlInput.value = '';
        api.hideOmnibox();
        el.urlInput.focus();
        syncUrlRightButton(getActiveTab());
      }
    });

    // Speech-to-Text Voice Search with Auto Language Detection
    let activeRec = null;
    el.btnUrlMic.addEventListener('click', () => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        api.showToast('Voice Search', 'Speech recognition unavailable in this runtime');
        return;
      }
      if (activeRec) {
        activeRec.stop();
        activeRec = null;
        el.btnUrlMic.classList.remove('listening');
        return;
      }
      const rec = new SR();
      rec.lang = navigator.language || '';
      rec.interimResults = true;
      rec.maxAlternatives = 1;
      activeRec = rec;
      el.btnUrlMic.classList.add('listening');
      el.urlInput.focus();
      api.showToast('Voice Search', 'Listening... Speak now');

      rec.onresult = (event) => {
        const transcript = Array.from(event.results).map((r) => r[0].transcript).join('');
        el.urlInput.value = transcript;
        syncUrlRightButton(getActiveTab());
        if (event.results[event.results.length - 1].isFinal) {
          api.navigate(transcript);
          el.urlInput.blur();
        }
      };
      rec.onerror = (err) => {
        el.btnUrlMic.classList.remove('listening');
        activeRec = null;
        api.showToast('Voice Search', err.error === 'network' ? 'Voice service unavailable offline' : `Mic error: ${err.error}`);
      };
      rec.onend = () => {
        el.btnUrlMic.classList.remove('listening');
        activeRec = null;
      };
      rec.start();
    });

    el.tabStrip.addEventListener('contextmenu', (e) => {
      if (e.target === el.tabStrip || e.target.classList.contains('tab-strip-drag-spacer')) {
        e.preventDefault();
        api.openTabContextMenu('__strip__');
      }
    });

    // Drop any link or text onto Tabs strip to open link or search
    el.tabStrip.addEventListener('dragenter', (e) => {
      e.preventDefault();
      el.tabStrip.classList.add('drag-over');
    });
    el.tabStrip.addEventListener('dragover', (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy';
      el.tabStrip.classList.add('drag-over');
    });
    el.tabStrip.addEventListener('dragleave', (e) => {
      if (!el.tabStrip.contains(e.relatedTarget)) {
        el.tabStrip.classList.remove('drag-over');
      }
    });
    el.tabStrip.addEventListener('drop', (e) => {
      e.preventDefault();
      el.tabStrip.classList.remove('drag-over');
      const dropped = (e.dataTransfer?.getData('text/uri-list') || e.dataTransfer?.getData('text/plain') || '').trim();
      if (dropped) {
        api.createTab(dropped);
      }
    });

    el.btnVtNewTab.addEventListener('click', () => api.createTab(''));
    el.btnVtToggleHorizontal.addEventListener('click', () => {
      state.settings.verticalTabs = !state.settings.verticalTabs;
      if (el.settingVerticalTabs) el.settingVerticalTabs.checked = state.settings.verticalTabs;
      api.updateSettings({ verticalTabs: state.settings.verticalTabs });
      syncLayout();
      renderTabs();
    });

    el.btnBookmark.addEventListener('click', () => {
      const active = getActiveTab();
      if (active && active.url) {
        api.toggleBookmark({ title: active.title, url: active.url, favicon: active.favicon });
      }
    });

    el.btnAddBookmarkSidebar.addEventListener('click', () => {
      const active = getActiveTab();
      if (active && active.url) {
        api.toggleBookmark({ title: active.title, url: active.url, favicon: active.favicon });
      }
    });

    el.btnToggleNewBookmark.addEventListener('click', () => {
      el.newBookmarkForm.classList.toggle('hidden');
      if (!el.newBookmarkForm.classList.contains('hidden')) el.newBmTitle.focus();
    });
    el.btnCancelNewBm.addEventListener('click', () => {
      el.newBookmarkForm.classList.add('hidden');
      el.newBmTitle.value = '';
      el.newBmUrl.value = '';
    });
    el.newBookmarkForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!el.newBmUrl.value.trim()) return;
      api.addBookmark({ title: el.newBmTitle.value, url: el.newBmUrl.value });
      el.newBookmarkForm.classList.add('hidden');
      el.newBmTitle.value = '';
      el.newBmUrl.value = '';
    });

    el.sidebarSegmented.querySelectorAll('.segmented-btn').forEach((btn) => {
      btn.addEventListener('click', () => switchSidebarTab(btn.dataset.panel, true));
    });

    el.settingsSegmented.querySelectorAll('.segmented-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        switchSettingsSection(btn.dataset.section);
        syncLayout();
      });
    });

    el.historySearch.addEventListener('input', renderHistory);
    el.btnClearHistory.addEventListener('click', () => api.clearHistory());
    el.btnDeleteAllDownloads.addEventListener('click', () => {
      state.expandedDownloadIds.clear();
      api.deleteAllDownloads();
    });

    // Settings controls
    document.querySelectorAll('.theme-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        api.updateSettings({ theme: chip.dataset.themeChoice });
        showSettingsFeedback(`Theme: ${chip.textContent.trim()}`);
      });
    });

    el.btnSaveHomepage.addEventListener('click', () => {
      const hp = el.settingHomepage.value.trim() || 'https://www.google.com';
      api.updateSettings({ homepage: hp });
      showSettingsFeedback('Homepage saved');
    });
    el.settingAdblock.addEventListener('change', () => {
      api.updateSettings({ adBlockEnabled: el.settingAdblock.checked });
    });
    el.settingAlwaysTop.addEventListener('change', () => {
      api.updateSettings({ alwaysOnTop: el.settingAlwaysTop.checked });
    });
    el.settingVerticalTabs.addEventListener('change', () => {
      state.settings.verticalTabs = el.settingVerticalTabs.checked;
      api.updateSettings({ verticalTabs: el.settingVerticalTabs.checked });
      if (state.settings.verticalTabs) {
        state.sidebarOpen = true;
        switchSidebarTab('tabs', false);
      }
      syncLayout();
      renderTabs();
    });
    el.settingForceDark.addEventListener('change', () => {
      api.updateSettings({ forceDarkWeb: el.settingForceDark.checked });
      showSettingsFeedback(el.settingForceDark.checked ? 'Force Dark enabled' : 'Force Dark disabled');
    });

    el.btnZoomOut.addEventListener('click', () => api.zoom('out'));
    el.btnZoomIn.addEventListener('click', () => api.zoom('in'));
    el.btnZoomReset.addEventListener('click', () => api.zoom('reset'));

    el.btnActionHome.addEventListener('click', () => api.goHome());
    el.btnActionIncognito.addEventListener('click', () => api.openPrivateWindow());
    el.btnActionExtensions.addEventListener('click', () => api.openExtensionsPage());
    el.btnActionScreenshot.addEventListener('click', () => api.openCaptureDialog());
    el.btnActionTranslate.addEventListener('click', () => api.openTranslateOverlay());
    el.btnActionLens.addEventListener('click', () => api.lensActiveTab());
    el.btnActionPalette.addEventListener('click', () => api.openCommandPalette());
    el.btnActionCast.addEventListener('click', () => api.openCastDevices());
    el.btnActionFind.addEventListener('click', openFindBar);
    el.btnActionSplit.addEventListener('click', () => api.toggleSplitView());
    el.btnActionReader.addEventListener('click', () => api.toggleReaderMode());
    el.btnActionPip.addEventListener('click', () => api.togglePictureInPicture());
    el.btnActionMute.addEventListener('click', () => {
      if (state.activeTabId) api.toggleTabMute(state.activeTabId);
    });
    el.btnActionCopyUrl.addEventListener('click', () => api.copyCleanUrl());
    el.btnActionPrint.addEventListener('click', () => api.printPage());
    el.btnActionDevtools.addEventListener('click', () => api.toggleDevTools());
    el.btnActionHelp.addEventListener('click', () => api.openHelpTab());
    el.btnActionClearData.addEventListener('click', () => {
      api.clearCacheAndCookies();
      showSettingsFeedback('Data cleared');
    });

    // Browser Import
    el.btnRescanBrowsers.addEventListener('click', scanExternalBrowsers);

    el.btnRunImport.addEventListener('click', async () => {
      const profilePath = state.selectedImportPath;
      if (!profilePath) return;
      el.btnRunImport.disabled = true;
      el.btnRunImport.textContent = 'Importing...';
      try {
        const res = await api.runBrowserImport({
          profilePath,
          includeBookmarks: el.impBookmarks.checked && !el.impBookmarks.disabled,
          includeHistory: el.impHistory.checked && !el.impHistory.disabled,
          includeExtensions: el.impExtensions.checked && !el.impExtensions.disabled,
        });
        el.importResult.classList.remove('hidden');
        if (res.ok) {
          el.importResult.textContent = `Imported ${res.bookmarksAdded} bookmarks, ${res.historyAdded} history, ${res.extensionsAdded} extensions.`;
        } else {
          el.importResult.textContent = res.error || 'Import failed';
        }
      } finally {
        el.btnRunImport.disabled = false;
        el.btnRunImport.textContent = 'Import Data';
      }
    });

    // IPC Subscriptions
    api.onTabsUpdated(({ tabs, activeTabId, splitTabIds }) => {
      state.tabs = tabs;
      state.activeTabId = activeTabId;
      if (Array.isArray(splitTabIds)) state.splitTabIds = splitTabIds;
      renderTabs();
    });

    api.onSplitChanged(({ splitTabIds }) => {
      state.splitTabIds = Array.isArray(splitTabIds) ? splitTabIds : [];
      renderTabs();
    });

    api.onWorkspaceChanged(({ workspaceId }) => {
      renderWorkspaceHeader(workspaceId);
    });

    api.onBrowserNotify(({ title, body }) => {
      showSettingsFeedback(`${title}: ${body}`);
    });

    api.onMaximizedChanged(setMaximizeIcon);
    api.onThemeChanged(({ theme, resolvedTheme }) => {
      state.settings.theme = theme;
      state.resolvedTheme = resolvedTheme;
      applyTheme();
    });
    api.onBookmarksUpdated((bookmarks) => {
      state.bookmarks = bookmarks;
      renderBookmarks();
      renderActiveTabControls();
    });
    api.onHistoryUpdated((history) => {
      state.history = history;
      renderHistory();
    });
    api.onDownloadsUpdated((downloads) => {
      state.downloads = downloads;
      renderDownloads();
    });
    api.onExtensionsUpdated((extensions) => {
      state.extensions = extensions;
      renderExtensions();
    });
    api.onBlockedCount((count) => {
      state.blockedCount = count;
      el.shieldPillBadge.textContent = `${count}`;
    });
    api.onSettingsUpdated((settings) => {
      state.settings = settings;
      renderSettings();
      renderActiveTabControls();
    });
    api.onFocusUrl(() => {
      el.urlInput.focus();
      el.urlInput.select();
    });
    api.onBlurUrl(() => {
      el.urlInput.blur();
    });
    api.onOpenExtensionsPanel(() => {
      api.openExtensionsPage();
    });
    api.onToggleFind(() => {
      if (state.findBarOpen) closeFindBar();
      else openFindBar();
    });
    api.onCloseFind(closeFindBar);
  }

  function setupTooltips() {
    let tipTimer = null;
    let currentTarget = null;
    document.addEventListener('mouseover', (e) => {
      const target = e.target.closest('[data-tip]');
      if (!target || target === currentTarget) return;
      currentTarget = target;
      clearTimeout(tipTimer);
      const text = target.getAttribute('data-tip');
      if (!text) return;
      tipTimer = setTimeout(() => {
        if (currentTarget === target) {
          api.showTooltip({ text, rect: getRect(target) });
        }
      }, 260);
    });
    document.addEventListener('mouseout', (e) => {
      if (!currentTarget) return;
      const related = e.relatedTarget;
      if (!related || !currentTarget.contains(related)) {
        currentTarget = null;
        clearTimeout(tipTimer);
        api.hideTooltip();
      }
    });
    document.addEventListener('mousedown', () => {
      currentTarget = null;
      clearTimeout(tipTimer);
      api.hideTooltip();
    });
  }

  async function init() {
    bindEvents();
    setupTooltips();
    const initial = await api.getInitialState();
    state.tabs = initial.tabs || [];
    state.activeTabId = initial.activeTabId;
    state.bookmarks = initial.bookmarks || [];
    state.history = initial.history || [];
    state.downloads = initial.downloads || [];
    state.extensions = initial.extensions || [];
    state.settings = initial.settings || {};
    state.resolvedTheme = initial.resolvedTheme || 'light';
    state.blockedCount = initial.blockedCount || 0;
    state.tabsCollapsed = Boolean(state.settings.tabsCollapsed);

    const rawPanel = state.settings.activeSidebarPanel;
    const lastPanel = ['tabs', 'ai', 'bookmarks'].includes(rawPanel) ? rawPanel : 'bookmarks';
    switchSidebarTab(lastPanel, false);
    el.privateBadge.classList.toggle('hidden', !initial.isPrivate);
    renderWorkspaceHeader(initial.workspaceId || 'personal');
    if (Array.isArray(initial.splitTabIds)) state.splitTabIds = initial.splitTabIds;

    setMaximizeIcon(Boolean(initial.isMaximized));
    syncLayout();
    renderSettings();
    renderTabs();
    renderBookmarks();
    renderHistory();
    renderDownloads();
    renderExtensions();
  }

  init();
})();
