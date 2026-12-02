(function (root) {
  'use strict';

  var STORAGE_KEY = 'agenda_a4_prefs_v2';
  var LEGACY_STORAGE_KEY = 'agenda_a4_prefs_v1';
  var PX_PER_MM = 96 / 25.4;

  var app = root.AgendaApp || {};
  var themesMod = app.themes;
  var calendarMod = app.calendar;
  var pdfMod = app.pdfEngine;
  var previewMod = app.preview;

  function createDefaultConfig() {
    return {
      agendaType: 'settimanale-6',
      duplexMode: 'fronte-retro',
      bindingMargin: 15,
      startMinutes: 450,
      endMinutes: 1200,
      stepMinutes: 15,
      companyName: '',
      companySubtitle: '',
      headerTitle: 'Agenda Appuntamenti',
      theme: 'blu',
      customColors: themesMod.getDefaultCustomColors('blu'),
      fontFamily: 'sans',
      dayNameSize: 8.0,
      dayNumSize: 13,
      dayNameUppercase: true,
      dayHeaderLayout: 'stacked',
      dayHeaderAlign: 'left',
      timeSize: 'medium',
      timeBold: true,
      timePosition: 'inline',
      showHolidays: true,
      showWeekNumber: true,
      alternateHours: true,
      showNotes: false
    };
  }

  var state = {
    preset: 'next-4-weeks',
    startDate: '',
    endDate: '',
    config: createDefaultConfig(),
    viewMode: 'spread',
    showBindingGuide: true,
    navIndex: 0,
    zoom: 0.62,
    autoFit: true,
    aligned: null,
    pages: [],
    spreads: []
  };

  var dom = {};
  var toastTimer = null;

  function loadSavedPrefs() {
    try {
      if (!root.localStorage) return;
      var raw =
        root.localStorage.getItem(STORAGE_KEY) ||
        root.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (!raw) return;
      var saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;

      var cfg = state.config;
      if (calendarMod.AGENDA_TYPES[saved.agendaType]) {
        cfg.agendaType = saved.agendaType;
      }
      if (saved.duplexMode === 'fronte-retro' || saved.duplexMode === 'libro') {
        cfg.duplexMode = saved.duplexMode;
      }
      if ([9, 15, 20].indexOf(Number(saved.bindingMargin)) !== -1) {
        cfg.bindingMargin = Number(saved.bindingMargin);
      }
      if (isFinite(Number(saved.startMinutes))) {
        cfg.startMinutes = Number(saved.startMinutes);
      }
      if (isFinite(Number(saved.endMinutes))) {
        cfg.endMinutes = Number(saved.endMinutes);
      }
      if (cfg.endMinutes <= cfg.startMinutes) {
        cfg.startMinutes = 450;
        cfg.endMinutes = 1200;
      }
      if ([15, 30, 60].indexOf(Number(saved.stepMinutes)) !== -1) {
        cfg.stepMinutes = Number(saved.stepMinutes);
      }
      if (typeof saved.companyName === 'string') cfg.companyName = saved.companyName;
      if (typeof saved.companySubtitle === 'string') cfg.companySubtitle = saved.companySubtitle;
      if (typeof saved.headerTitle === 'string') cfg.headerTitle = saved.headerTitle;

      if (themesMod.THEMES[saved.theme]) {
        cfg.theme = saved.theme;
        cfg.customColors = themesMod.getDefaultCustomColors(saved.theme);
      }
      if (saved.customColors && typeof saved.customColors === 'object') {
        var keys = ['primary', 'dayName', 'dayNum', 'times', 'holiday', 'grid'];
        for (var i = 0; i < keys.length; i++) {
          var k = keys[i];
          if (
            typeof saved.customColors[k] === 'string' &&
            /^#[0-9a-fA-F]{6}$/.test(saved.customColors[k])
          ) {
            cfg.customColors[k] = saved.customColors[k];
          }
        }
      }

      if (themesMod.FONT_FAMILIES[saved.fontFamily]) {
        cfg.fontFamily = saved.fontFamily;
      }
      if (isFinite(Number(saved.dayNameSize))) {
        cfg.dayNameSize = Math.max(6.5, Math.min(11.5, Number(saved.dayNameSize)));
      }
      if (isFinite(Number(saved.dayNumSize))) {
        cfg.dayNumSize = Math.max(10, Math.min(18, Number(saved.dayNumSize)));
      }
      if (typeof saved.dayNameUppercase === 'boolean') {
        cfg.dayNameUppercase = saved.dayNameUppercase;
      }
      if (
        saved.dayHeaderLayout === 'stacked' ||
        saved.dayHeaderLayout === 'inline-day-first' ||
        saved.dayHeaderLayout === 'inline-num-first'
      ) {
        cfg.dayHeaderLayout = saved.dayHeaderLayout;
      }
      if (
        saved.dayHeaderAlign === 'left' ||
        saved.dayHeaderAlign === 'center' ||
        saved.dayHeaderAlign === 'right'
      ) {
        cfg.dayHeaderAlign = saved.dayHeaderAlign;
      }
      if (themesMod.TIME_SIZE_PRESETS[saved.timeSize]) {
        cfg.timeSize = saved.timeSize;
      }
      if (typeof saved.timeBold === 'boolean') cfg.timeBold = saved.timeBold;
      if (saved.timePosition === 'inline' || saved.timePosition === 'column') {
        cfg.timePosition = saved.timePosition;
      }

      if (typeof saved.showHolidays === 'boolean') cfg.showHolidays = saved.showHolidays;
      if (typeof saved.showWeekNumber === 'boolean') cfg.showWeekNumber = saved.showWeekNumber;
      if (typeof saved.alternateHours === 'boolean') cfg.alternateHours = saved.alternateHours;
      if (typeof saved.showNotes === 'boolean') cfg.showNotes = saved.showNotes;
      if (saved.viewMode === 'spread' || saved.viewMode === 'single') {
        state.viewMode = saved.viewMode;
      }
      if (typeof saved.showBindingGuide === 'boolean') {
        state.showBindingGuide = saved.showBindingGuide;
      }
    } catch (err) {
      // Ignore storage errors
    }
  }

  function savePrefs() {
    try {
      if (!root.localStorage) return;
      var payload = Object.assign({}, state.config, {
        viewMode: state.viewMode,
        showBindingGuide: state.showBindingGuide
      });
      root.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      // Ignore storage errors
    }
  }

  function cacheDom() {
    dom.brandSubtitle = document.getElementById('brand-subtitle');
    dom.agendaTypeGrid = document.getElementById('agenda-type-grid');
    dom.presetButtons = document.getElementById('preset-buttons');
    dom.btnPresetYearCurr = document.getElementById('btn-preset-year-curr');
    dom.btnPresetYearNext = document.getElementById('btn-preset-year-next');
    dom.inputStartDate = document.getElementById('input-start-date');
    dom.inputEndDate = document.getElementById('input-end-date');
    dom.periodSummary = document.getElementById('period-summary');

    dom.inputCompanyName = document.getElementById('input-company-name');
    dom.inputCompanySubtitle = document.getElementById('input-company-subtitle');
    dom.inputTitle = document.getElementById('input-title');

    dom.duplexButtons = document.querySelectorAll('.duplex-card');
    dom.selectBinding = document.getElementById('select-binding');
    dom.selectStartTime = document.getElementById('select-start-time');
    dom.selectEndTime = document.getElementById('select-end-time');
    dom.selectStep = document.getElementById('select-step');
    dom.slotMetrics = document.getElementById('slot-metrics');
    dom.timePosGroup = document.getElementById('time-pos-group');

    dom.selectFontFamily = document.getElementById('select-font-family');
    dom.dayHeaderLayoutGroup = document.getElementById('day-header-layout-group');
    dom.dayHeaderAlignGroup = document.getElementById('day-header-align-group');
    dom.rangeDayNameSize = document.getElementById('range-day-name-size');
    dom.valDayNameSize = document.getElementById('val-day-name-size');
    dom.rangeDayNumSize = document.getElementById('range-day-num-size');
    dom.valDayNumSize = document.getElementById('val-day-num-size');
    dom.timeSizeGroup = document.getElementById('time-size-group');
    dom.chkDayUpper = document.getElementById('chk-day-upper');
    dom.chkTimeBold = document.getElementById('chk-time-bold');

    dom.themeSwatches = document.getElementById('theme-swatches');
    dom.btnResetColors = document.getElementById('btn-reset-colors');
    dom.colorPrimary = document.getElementById('color-primary');
    dom.colorDayName = document.getElementById('color-day-name');
    dom.colorDayNum = document.getElementById('color-day-num');
    dom.colorTimes = document.getElementById('color-times');
    dom.colorHoliday = document.getElementById('color-holiday');
    dom.colorGrid = document.getElementById('color-grid');

    dom.chkHolidays = document.getElementById('chk-holidays');
    dom.chkWeekNum = document.getElementById('chk-week-num');
    dom.chkAltHours = document.getElementById('chk-alt-hours');
    dom.chkNotes = document.getElementById('chk-notes');
    dom.btnResetAll = document.getElementById('btn-reset-all');

    dom.btnDownloadPdf = document.getElementById('btn-download-pdf');
    dom.btnPrintDirect = document.getElementById('btn-print-direct');

    dom.btnViewSpread = document.getElementById('btn-view-spread');
    dom.btnViewSingle = document.getElementById('btn-view-single');
    dom.btnBindingGuide = document.getElementById('btn-binding-guide');
    dom.btnPrev = document.getElementById('btn-prev');
    dom.btnNext = document.getElementById('btn-next');
    dom.selectNav = document.getElementById('select-nav');

    dom.btnZoomOut = document.getElementById('btn-zoom-out');
    dom.btnZoomIn = document.getElementById('btn-zoom-in');
    dom.btnZoomFit = document.getElementById('btn-zoom-fit');
    dom.zoomLabel = document.getElementById('zoom-label');

    dom.previewViewport = document.getElementById('preview-viewport');
    dom.previewStage = document.getElementById('preview-stage');
    dom.printContainer = document.getElementById('print-container');
    dom.toast = document.getElementById('toast');
  }

  function populateTimeOptions() {
    var startOpts = [];
    for (var m1 = 360; m1 <= 720; m1 += 30) {
      startOpts.push(
        '<option value="' + m1 + '">' + themesMod.formatMinutes(m1) + '</option>'
      );
    }
    dom.selectStartTime.innerHTML = startOpts.join('');

    var endOpts = [];
    for (var m2 = 780; m2 <= 1380; m2 += 30) {
      endOpts.push(
        '<option value="' + m2 + '">' + themesMod.formatMinutes(m2) + '</option>'
      );
    }
    dom.selectEndTime.innerHTML = endOpts.join('');
  }

  function initDatesAndYears() {
    var now = new Date();
    var currYear = now.getFullYear();
    dom.btnPresetYearCurr.textContent = 'Anno ' + currYear;
    dom.btnPresetYearNext.textContent = 'Anno ' + (currYear + 1);

    var range = calendarMod.computePresetRange('next-4-weeks', now);
    state.startDate = range.startIso;
    state.endDate = range.endIso;
  }

  function syncControlsFromState() {
    var cfg = state.config;
    var typeInfo = calendarMod.getAgendaTypeInfo(cfg.agendaType);

    dom.brandSubtitle.textContent =
      typeInfo.name +
      ' · ' +
      themesMod.formatMinutes(cfg.startMinutes) +
      '–' +
      themesMod.formatMinutes(cfg.endMinutes) +
      ' · ' +
      (cfg.duplexMode === 'libro' ? 'A Libro' : 'Fronte/Retro');

    var typeBtns = dom.agendaTypeGrid.querySelectorAll('.type-card');
    for (var a = 0; a < typeBtns.length; a++) {
      var activeType = typeBtns[a].getAttribute('data-agenda-type') === cfg.agendaType;
      typeBtns[a].classList.toggle('active', activeType);
      typeBtns[a].setAttribute('aria-pressed', activeType ? 'true' : 'false');
    }

    dom.inputStartDate.value = state.startDate;
    dom.inputEndDate.value = state.endDate;

    var presetBtns = dom.presetButtons.querySelectorAll('.preset-btn');
    for (var i = 0; i < presetBtns.length; i++) {
      presetBtns[i].classList.toggle(
        'active',
        presetBtns[i].getAttribute('data-preset') === state.preset
      );
    }

    dom.inputCompanyName.value = cfg.companyName;
    dom.inputCompanySubtitle.value = cfg.companySubtitle;
    dom.inputTitle.value = cfg.headerTitle;

    for (var d = 0; d < dom.duplexButtons.length; d++) {
      var btn = dom.duplexButtons[d];
      var isActive = btn.getAttribute('data-duplex') === cfg.duplexMode;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    }

    dom.selectBinding.value = String(cfg.bindingMargin);
    dom.selectStartTime.value = String(cfg.startMinutes);
    dom.selectEndTime.value = String(cfg.endMinutes);
    dom.selectStep.value = String(cfg.stepMinutes);

    var posBtns = dom.timePosGroup.querySelectorAll('.seg-btn');
    for (var p = 0; p < posBtns.length; p++) {
      posBtns[p].classList.toggle(
        'active',
        posBtns[p].getAttribute('data-time-pos') === cfg.timePosition
      );
    }

    dom.selectFontFamily.value = cfg.fontFamily;

    var layBtns = dom.dayHeaderLayoutGroup.querySelectorAll('.seg-btn');
    for (var l = 0; l < layBtns.length; l++) {
      layBtns[l].classList.toggle(
        'active',
        layBtns[l].getAttribute('data-day-layout') === cfg.dayHeaderLayout
      );
    }

    var alBtns = dom.dayHeaderAlignGroup.querySelectorAll('.seg-btn');
    for (var al = 0; al < alBtns.length; al++) {
      alBtns[al].classList.toggle(
        'active',
        alBtns[al].getAttribute('data-day-align') === cfg.dayHeaderAlign
      );
    }

    dom.rangeDayNameSize.value = String(cfg.dayNameSize);
    dom.valDayNameSize.textContent =
      cfg.dayNameSize.toFixed(1).replace('.', ',') + ' pt';
    dom.rangeDayNumSize.value = String(cfg.dayNumSize);
    dom.valDayNumSize.textContent = cfg.dayNumSize + ' pt';

    var sizeBtns = dom.timeSizeGroup.querySelectorAll('.seg-btn');
    for (var s = 0; s < sizeBtns.length; s++) {
      sizeBtns[s].classList.toggle(
        'active',
        sizeBtns[s].getAttribute('data-time-size') === cfg.timeSize
      );
    }

    dom.chkDayUpper.checked = cfg.dayNameUppercase;
    dom.chkTimeBold.checked = cfg.timeBold;

    var themeBtns = dom.themeSwatches.querySelectorAll('.theme-chip');
    for (var t = 0; t < themeBtns.length; t++) {
      themeBtns[t].classList.toggle(
        'active',
        themeBtns[t].getAttribute('data-theme') === cfg.theme
      );
    }

    dom.colorPrimary.value = cfg.customColors.primary;
    dom.colorDayName.value = cfg.customColors.dayName;
    dom.colorDayNum.value = cfg.customColors.dayNum;
    dom.colorTimes.value = cfg.customColors.times;
    dom.colorHoliday.value = cfg.customColors.holiday;
    dom.colorGrid.value = cfg.customColors.grid;

    dom.chkHolidays.checked = cfg.showHolidays;
    dom.chkWeekNum.checked = cfg.showWeekNumber;
    dom.chkAltHours.checked = cfg.alternateHours;
    dom.chkNotes.checked = cfg.showNotes;

    dom.btnViewSpread.classList.toggle('active', state.viewMode === 'spread');
    dom.btnViewSingle.classList.toggle('active', state.viewMode === 'single');

    dom.btnBindingGuide.classList.toggle('active', state.showBindingGuide);
    dom.btnBindingGuide.setAttribute(
      'aria-pressed',
      state.showBindingGuide ? 'true' : 'false'
    );

    var resolved = themesMod.resolveTheme(cfg);
    document.documentElement.style.setProperty('--accent', resolved.primary);
    document.documentElement.style.setProperty('--accent-soft', resolved.headerBg);
  }

  function recomputeDocument() {
    state.aligned = calendarMod.alignPeriodToWeeks(
      state.startDate,
      state.endDate,
      state.config.agendaType
    );
    state.pages = calendarMod.buildDocumentPages(
      state.aligned.weeks,
      state.config
    );
    state.spreads = calendarMod.buildSpreads(
      state.pages,
      state.config.duplexMode
    );

    var maxNav =
      state.viewMode === 'spread'
        ? Math.max(0, state.spreads.length - 1)
        : Math.max(0, state.pages.length - 1);
    if (state.navIndex > maxNav) {
      state.navIndex = maxNav;
    }
  }

  function getDisplayedPages() {
    if (state.viewMode === 'spread') {
      var sp = state.spreads[state.navIndex];
      return sp ? sp.pages : [];
    }
    var pg = state.pages[state.navIndex];
    return pg ? [pg] : [];
  }

  function computeFitZoom() {
    var vw = dom.previewViewport.clientWidth;
    var vh = dom.previewViewport.clientHeight;
    if (!vw || !vh) return 0.62;

    var shown = getDisplayedPages();
    var cols = Math.max(1, shown.length);
    var availW = Math.max(240, vw - 64 - (cols - 1) * 24);
    var availH = Math.max(260, vh - 86);

    var sheetWpx = 210 * PX_PER_MM * cols;
    var sheetHpx = 297 * PX_PER_MM;

    var scaleW = availW / sheetWpx;
    var scaleH = availH / sheetHpx;
    var best = Math.min(scaleW, scaleH);
    best = Math.max(0.28, Math.min(1.1, best));
    return Math.round(best * 50) / 50;
  }

  function applyZoom(zoomVal) {
    state.zoom = Math.max(0.25, Math.min(1.4, zoomVal));
    document.documentElement.style.setProperty(
      '--sheet-scale',
      state.zoom.toFixed(3)
    );
    dom.zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
  }

  function renderSummaryAndMetrics() {
    var aligned = state.aligned;
    var weeksCount = aligned.weeks.length;
    var pagesCount = state.pages.length;
    var sheetsCount = Math.ceil(pagesCount / 2);

    var warnHtml = aligned.wasCapped
      ? '<div class="summary-card-warn">Periodo limitato a ' +
        aligned.maxWeeks +
        ' settimane per mantenere istantanea la creazione del PDF.</div>'
      : '';

    var extras =
      state.config.duplexMode === 'libro' ? ' (incl. Copertina e Note)' : '';

    dom.periodSummary.innerHTML =
      '<div class="summary-card-range">' +
      aligned.periodLabel +
      '</div>' +
      '<div class="summary-card-meta">' +
      weeksCount +
      (weeksCount === 1 ? ' settimana' : ' settimane') +
      ' · ' +
      pagesCount +
      ' pagine A4 · ' +
      sheetsCount +
      (sheetsCount === 1 ? ' foglio fronte/retro' : ' fogli fronte/retro') +
      extras +
      '</div>' +
      warnHtml;

    var sampleLayout = themesMod.computeLayout(state.config, 1, 3);
    var rowStr = sampleLayout.rowH.toFixed(1).replace('.', ',');
    dom.slotMetrics.textContent =
      sampleLayout.slotCount + ' riquadri · ' + rowStr + ' mm ciascuno';
  }

  function renderNavDropdown() {
    var options = [];
    if (state.viewMode === 'spread') {
      for (var i = 0; i < state.spreads.length; i++) {
        options.push(
          '<option value="' +
            i +
            '"' +
            (i === state.navIndex ? ' selected' : '') +
            '>' +
            state.spreads[i].label +
            '</option>'
        );
      }
    } else {
      for (var p = 0; p < state.pages.length; p++) {
        var pg = state.pages[p];
        var lbl =
          'Pag. ' + pg.pageNumber + ' / ' + pg.totalPages + ' · ' + pg.sideLabel;
        if (pg.week) {
          lbl += ' (Sett. ' + pg.week.isoWeek + ')';
        }
        options.push(
          '<option value="' +
            p +
            '"' +
            (p === state.navIndex ? ' selected' : '') +
            '>' +
            lbl +
            '</option>'
        );
      }
    }
    dom.selectNav.innerHTML = options.join('');

    var maxIdx =
      state.viewMode === 'spread'
        ? state.spreads.length - 1
        : state.pages.length - 1;
    dom.btnPrev.disabled = state.navIndex <= 0;
    dom.btnNext.disabled = state.navIndex >= maxIdx;
  }

  function renderStage() {
    var shown = getDisplayedPages();
    if (state.autoFit) {
      applyZoom(computeFitZoom());
    } else {
      applyZoom(state.zoom);
    }

    var cards = [];
    for (var i = 0; i < shown.length; i++) {
      cards.push(
        previewMod.renderPreviewPageCard(shown[i], state.config, {
          showBindingGuide: state.showBindingGuide
        })
      );
    }
    dom.previewStage.innerHTML = cards.join('');
  }

  function refreshAll() {
    syncControlsFromState();
    recomputeDocument();
    renderSummaryAndMetrics();
    renderNavDropdown();
    renderStage();
    savePrefs();
  }

  function showToast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      dom.toast.classList.remove('visible');
    }, 3200);
  }

  function populatePrintContainer() {
    if (!state.pages || state.pages.length === 0) return;
    dom.printContainer.innerHTML = previewMod.renderPrintPagesHtml(
      state.pages,
      state.config
    );
  }

  function clearPrintContainer() {
    dom.printContainer.innerHTML = '';
  }

  function handleDownloadPdf() {
    if (!state.pages || state.pages.length === 0) return;
    dom.btnDownloadPdf.disabled = true;
    try {
      var res = pdfMod.generateAgendaPdf(state.pages, state.config);
      var slug = state.config.agendaType.replace(/[^a-z0-9-]/gi, '');
      var filename =
        'Agenda_A4_' +
        slug +
        '_' +
        state.aligned.alignedStartIso +
        '_' +
        state.aligned.alignedEndIso +
        '.pdf';

      var url = URL.createObjectURL(res.blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 2000);

      showToast('PDF pronto: ' + filename + ' (' + res.pageCount + ' pagine)');
    } catch (err) {
      showToast('Errore nella generazione del PDF');
      if (root.console && root.console.error) {
        root.console.error(err);
      }
    } finally {
      dom.btnDownloadPdf.disabled = false;
    }
  }

  function handleDirectPrint() {
    populatePrintContainer();
    setTimeout(function () {
      root.print();
    }, 40);
  }

  function stepNav(delta) {
    var maxIdx =
      state.viewMode === 'spread'
        ? state.spreads.length - 1
        : state.pages.length - 1;
    var next = Math.max(0, Math.min(maxIdx, state.navIndex + delta));
    if (next !== state.navIndex) {
      state.navIndex = next;
      renderNavDropdown();
      renderStage();
    }
  }

  function bindEvents() {
    dom.agendaTypeGrid.addEventListener('click', function (e) {
      var btn = e.target.closest('.type-card');
      if (!btn) return;
      var nextType = btn.getAttribute('data-agenda-type');
      if (nextType && nextType !== state.config.agendaType) {
        state.config.agendaType = nextType;
        state.navIndex = 0;
        refreshAll();
      }
    });

    dom.presetButtons.addEventListener('click', function (e) {
      var btn = e.target.closest('.preset-btn');
      if (!btn) return;
      var preset = btn.getAttribute('data-preset');
      var range = calendarMod.computePresetRange(preset, new Date());
      state.preset = preset;
      state.startDate = range.startIso;
      state.endDate = range.endIso;
      state.navIndex = 0;
      refreshAll();
    });

    function onManualDateChange() {
      var s = dom.inputStartDate.value;
      var en = dom.inputEndDate.value;
      if (!s || !en) return;
      state.preset = 'custom';
      state.startDate = s;
      state.endDate = en;
      state.navIndex = 0;
      refreshAll();
    }

    dom.inputStartDate.addEventListener('change', onManualDateChange);
    dom.inputEndDate.addEventListener('change', onManualDateChange);

    dom.inputCompanyName.addEventListener('input', function () {
      state.config.companyName = this.value;
      renderStage();
      savePrefs();
    });

    dom.inputCompanySubtitle.addEventListener('input', function () {
      state.config.companySubtitle = this.value;
      renderStage();
      savePrefs();
    });

    dom.inputTitle.addEventListener('input', function () {
      state.config.headerTitle = this.value;
      renderStage();
      savePrefs();
    });

    for (var i = 0; i < dom.duplexButtons.length; i++) {
      dom.duplexButtons[i].addEventListener('click', function () {
        var mode = this.getAttribute('data-duplex');
        if (mode !== state.config.duplexMode) {
          state.config.duplexMode = mode;
          state.navIndex = 0;
          refreshAll();
        }
      });
    }

    dom.selectBinding.addEventListener('change', function () {
      state.config.bindingMargin = Number(this.value);
      refreshAll();
    });

    dom.selectStartTime.addEventListener('change', function () {
      var val = Number(this.value);
      state.config.startMinutes = val;
      if (state.config.endMinutes <= val) {
        state.config.endMinutes = Math.min(1380, val + 60);
      }
      refreshAll();
    });

    dom.selectEndTime.addEventListener('change', function () {
      var val = Number(this.value);
      state.config.endMinutes = val;
      if (state.config.startMinutes >= val) {
        state.config.startMinutes = Math.max(360, val - 60);
      }
      refreshAll();
    });

    dom.selectStep.addEventListener('change', function () {
      state.config.stepMinutes = Number(this.value);
      refreshAll();
    });

    dom.timePosGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      var pos = btn.getAttribute('data-time-pos');
      if (pos && pos !== state.config.timePosition) {
        state.config.timePosition = pos;
        refreshAll();
      }
    });

    dom.selectFontFamily.addEventListener('change', function () {
      state.config.fontFamily = this.value;
      refreshAll();
    });

    dom.dayHeaderLayoutGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      var val = btn.getAttribute('data-day-layout');
      if (val && val !== state.config.dayHeaderLayout) {
        state.config.dayHeaderLayout = val;
        refreshAll();
      }
    });

    dom.dayHeaderAlignGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      var val = btn.getAttribute('data-day-align');
      if (val && val !== state.config.dayHeaderAlign) {
        state.config.dayHeaderAlign = val;
        refreshAll();
      }
    });

    dom.rangeDayNameSize.addEventListener('input', function () {
      state.config.dayNameSize = Number(this.value);
      dom.valDayNameSize.textContent =
        state.config.dayNameSize.toFixed(1).replace('.', ',') + ' pt';
      renderSummaryAndMetrics();
      renderStage();
      savePrefs();
    });

    dom.rangeDayNumSize.addEventListener('input', function () {
      state.config.dayNumSize = Number(this.value);
      dom.valDayNumSize.textContent = state.config.dayNumSize + ' pt';
      renderSummaryAndMetrics();
      renderStage();
      savePrefs();
    });

    dom.timeSizeGroup.addEventListener('click', function (e) {
      var btn = e.target.closest('.seg-btn');
      if (!btn) return;
      var sz = btn.getAttribute('data-time-size');
      if (sz && sz !== state.config.timeSize) {
        state.config.timeSize = sz;
        refreshAll();
      }
    });

    dom.chkDayUpper.addEventListener('change', function () {
      state.config.dayNameUppercase = this.checked;
      refreshAll();
    });

    dom.chkTimeBold.addEventListener('change', function () {
      state.config.timeBold = this.checked;
      refreshAll();
    });

    dom.themeSwatches.addEventListener('click', function (e) {
      var btn = e.target.closest('.theme-chip');
      if (!btn) return;
      var themeId = btn.getAttribute('data-theme');
      state.config.theme = themeId;
      state.config.customColors = themesMod.getDefaultCustomColors(themeId);
      refreshAll();
    });

    function bindColorInput(el, key) {
      el.addEventListener('input', function () {
        state.config.customColors[key] = this.value;
        var resolved = themesMod.resolveTheme(state.config);
        document.documentElement.style.setProperty('--accent', resolved.primary);
        document.documentElement.style.setProperty('--accent-soft', resolved.headerBg);
        renderStage();
        savePrefs();
      });
    }

    bindColorInput(dom.colorPrimary, 'primary');
    bindColorInput(dom.colorDayName, 'dayName');
    bindColorInput(dom.colorDayNum, 'dayNum');
    bindColorInput(dom.colorTimes, 'times');
    bindColorInput(dom.colorHoliday, 'holiday');
    bindColorInput(dom.colorGrid, 'grid');

    dom.btnResetColors.addEventListener('click', function () {
      state.config.customColors = themesMod.getDefaultCustomColors(state.config.theme);
      refreshAll();
      showToast('Colori del tema ripristinati');
    });

    dom.chkHolidays.addEventListener('change', function () {
      state.config.showHolidays = this.checked;
      refreshAll();
    });
    dom.chkWeekNum.addEventListener('change', function () {
      state.config.showWeekNumber = this.checked;
      refreshAll();
    });
    dom.chkAltHours.addEventListener('change', function () {
      state.config.alternateHours = this.checked;
      refreshAll();
    });
    dom.chkNotes.addEventListener('change', function () {
      state.config.showNotes = this.checked;
      refreshAll();
    });

    dom.btnResetAll.addEventListener('click', function () {
      state.config = createDefaultConfig();
      state.viewMode = 'spread';
      state.showBindingGuide = true;
      state.navIndex = 0;
      initDatesAndYears();
      state.preset = 'next-4-weeks';
      refreshAll();
      showToast('Tutte le impostazioni ripristinate ai valori predefiniti');
    });

    dom.btnViewSpread.addEventListener('click', function () {
      if (state.viewMode !== 'spread') {
        state.viewMode = 'spread';
        state.navIndex = Math.floor(state.navIndex / 2);
        refreshAll();
      }
    });

    dom.btnViewSingle.addEventListener('click', function () {
      if (state.viewMode !== 'single') {
        var firstShown = getDisplayedPages()[0];
        state.viewMode = 'single';
        state.navIndex = firstShown ? firstShown.pageNumber - 1 : 0;
        refreshAll();
      }
    });

    dom.btnBindingGuide.addEventListener('click', function () {
      state.showBindingGuide = !state.showBindingGuide;
      refreshAll();
    });

    dom.btnPrev.addEventListener('click', function () {
      stepNav(-1);
    });
    dom.btnNext.addEventListener('click', function () {
      stepNav(1);
    });
    dom.selectNav.addEventListener('change', function () {
      state.navIndex = Number(this.value) || 0;
      renderNavDropdown();
      renderStage();
    });

    dom.btnZoomOut.addEventListener('click', function () {
      state.autoFit = false;
      applyZoom(state.zoom - 0.08);
    });
    dom.btnZoomIn.addEventListener('click', function () {
      state.autoFit = false;
      applyZoom(state.zoom + 0.08);
    });
    dom.btnZoomFit.addEventListener('click', function () {
      state.autoFit = true;
      applyZoom(computeFitZoom());
    });

    dom.btnDownloadPdf.addEventListener('click', handleDownloadPdf);
    dom.btnPrintDirect.addEventListener('click', handleDirectPrint);

    root.addEventListener('beforeprint', populatePrintContainer);
    root.addEventListener('afterprint', clearPrintContainer);

    root.addEventListener('resize', function () {
      if (state.autoFit) {
        applyZoom(computeFitZoom());
      }
    });

    document.addEventListener('keydown', function (e) {
      var tag = e.target && e.target.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepNav(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepNav(1);
      }
    });
  }

  function init() {
    cacheDom();
    populateTimeOptions();
    loadSavedPrefs();
    initDatesAndYears();
    bindEvents();
    refreshAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
