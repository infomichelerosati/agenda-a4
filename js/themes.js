(function (root) {
  'use strict';

  var THEMES = {
    blu: {
      id: 'blu',
      name: 'Blu Notte',
      swatch: '#1e3a5f',
      primary: '#1e3a5f',
      primaryText: '#ffffff',
      headerBg: '#f3f6fa',
      accentText: '#1e3a5f',
      holidayBg: '#eef3f9',
      holidayText: '#9a3412',
      altRowBg: '#f8fafc',
      borderOuter: '#1e3a5f',
      borderHour: '#94a3b8',
      borderHalf: '#cbd5e1',
      borderQuarter: '#e2e8f0',
      timeHourText: '#0f172a',
      timeSubText: '#475569',
      mutedText: '#64748b',
      paperBg: '#ffffff'
    },
    grafite: {
      id: 'grafite',
      name: 'Grafite B/N',
      swatch: '#1f2937',
      primary: '#1f2937',
      primaryText: '#ffffff',
      headerBg: '#f3f4f6',
      accentText: '#111827',
      holidayBg: '#ebebed',
      holidayText: '#111827',
      altRowBg: '#f7f7f8',
      borderOuter: '#111827',
      borderHour: '#6b7280',
      borderHalf: '#9ca3af',
      borderQuarter: '#d1d5db',
      timeHourText: '#111827',
      timeSubText: '#374151',
      mutedText: '#4b5563',
      paperBg: '#ffffff'
    },
    salvia: {
      id: 'salvia',
      name: 'Salvia',
      swatch: '#264d43',
      primary: '#264d43',
      primaryText: '#ffffff',
      headerBg: '#f2f7f5',
      accentText: '#264d43',
      holidayBg: '#eaf3f0',
      holidayText: '#9a3412',
      altRowBg: '#f7faf9',
      borderOuter: '#264d43',
      borderHour: '#94a8a2',
      borderHalf: '#c5d3ce',
      borderQuarter: '#e0e9e6',
      timeHourText: '#132a24',
      timeSubText: '#425e56',
      mutedText: '#5e766f',
      paperBg: '#ffffff'
    },
    bordeaux: {
      id: 'bordeaux',
      name: 'Bordeaux',
      swatch: '#6b2138',
      primary: '#6b2138',
      primaryText: '#ffffff',
      headerBg: '#faf3f5',
      accentText: '#6b2138',
      holidayBg: '#f6eaee',
      holidayText: '#881337',
      altRowBg: '#fcf8f9',
      borderOuter: '#6b2138',
      borderHour: '#b89aa3',
      borderHalf: '#d8c5cb',
      borderQuarter: '#ece1e4',
      timeHourText: '#2d1019',
      timeSubText: '#63434d',
      mutedText: '#7a5c65',
      paperBg: '#ffffff'
    },
    indaco: {
      id: 'indaco',
      name: 'Indaco',
      swatch: '#3730a3',
      primary: '#3730a3',
      primaryText: '#ffffff',
      headerBg: '#f3f4ff',
      accentText: '#3730a3',
      holidayBg: '#eef0ff',
      holidayText: '#b45309',
      altRowBg: '#f8f9ff',
      borderOuter: '#3730a3',
      borderHour: '#9da3c7',
      borderHalf: '#cbd0e6',
      borderQuarter: '#e4e7f4',
      timeHourText: '#1e1b4b',
      timeSubText: '#4c4f7a',
      mutedText: '#676b94',
      paperBg: '#ffffff'
    },
    terra: {
      id: 'terra',
      name: 'Terra Calda',
      swatch: '#7c4a27',
      primary: '#7c4a27',
      primaryText: '#ffffff',
      headerBg: '#faf5f0',
      accentText: '#7c4a27',
      holidayBg: '#f5ece4',
      holidayText: '#9a3412',
      altRowBg: '#fcf9f6',
      borderOuter: '#7c4a27',
      borderHour: '#b89f8d',
      borderHalf: '#d8c8bc',
      borderQuarter: '#ece3dc',
      timeHourText: '#331d0e',
      timeSubText: '#664c3a',
      mutedText: '#7d6554',
      paperBg: '#ffffff'
    }
  };

  var FONT_FAMILIES = {
    sans: {
      id: 'sans',
      label: 'Sans-serif (Helvetica)',
      css: 'Helvetica, Arial, sans-serif',
      pdfRegular: 'Helvetica',
      pdfBold: 'Helvetica-Bold',
      pdfOblique: 'Helvetica-Oblique'
    },
    serif: {
      id: 'serif',
      label: 'Serif (Times)',
      css: "'Times New Roman', Times, Georgia, serif",
      pdfRegular: 'Times-Roman',
      pdfBold: 'Times-Bold',
      pdfOblique: 'Times-Italic'
    },
    mono: {
      id: 'mono',
      label: 'Monospace (Courier)',
      css: "'Courier New', Courier, monospace",
      pdfRegular: 'Courier',
      pdfBold: 'Courier-Bold',
      pdfOblique: 'Courier-Oblique'
    }
  };

  var TIME_SIZE_PRESETS = {
    small: { hour: 6.8, half: 6.0, quarter: 5.5 },
    medium: { hour: 7.6, half: 6.6, quarter: 6.0 },
    large: { hour: 8.6, half: 7.4, quarter: 6.7 }
  };

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatMinutes(totalMinutes) {
    var h = Math.floor(totalMinutes / 60);
    var m = totalMinutes % 60;
    return pad2(h) + ':' + pad2(m);
  }

  function isValidHex(hex) {
    return typeof hex === 'string' && /^#[0-9a-fA-F]{6}$/.test(hex.trim());
  }

  function parseHex(hex) {
    var h = hex.slice(1);
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16)
    ];
  }

  function mixHexWithWhite(hex, whiteRatio) {
    if (!isValidHex(hex)) return hex;
    var rgb = parseHex(hex);
    var r = Math.round(rgb[0] + (255 - rgb[0]) * whiteRatio);
    var g = Math.round(rgb[1] + (255 - rgb[1]) * whiteRatio);
    var b = Math.round(rgb[2] + (255 - rgb[2]) * whiteRatio);
    return (
      '#' +
      ('0' + r.toString(16)).slice(-2) +
      ('0' + g.toString(16)).slice(-2) +
      ('0' + b.toString(16)).slice(-2)
    );
  }

  function getTheme(themeId) {
    return THEMES[themeId] || THEMES.blu;
  }

  function getFontFamily(fontId) {
    return FONT_FAMILIES[fontId] || FONT_FAMILIES.sans;
  }

  function getDefaultCustomColors(themeId) {
    var base = getTheme(themeId);
    return {
      primary: base.primary,
      dayName: base.accentText,
      dayNum: base.timeHourText,
      times: base.timeHourText,
      holiday: base.holidayText,
      grid: base.borderHour
    };
  }

  /**
   * Resolves active color palette by merging a preset theme with optional user overrides.
   */
  function resolveTheme(config) {
    var cfg = config || {};
    var base = getTheme(cfg.theme);
    var cc = cfg.customColors || {};

    var resolved = {};
    for (var k in base) {
      if (Object.prototype.hasOwnProperty.call(base, k)) {
        resolved[k] = base[k];
      }
    }

    // Separate dayNumText so day numbers can have their own color independent of time labels
    resolved.dayNumText = base.timeHourText;

    if (isValidHex(cc.primary) && cc.primary.toLowerCase() !== base.primary.toLowerCase()) {
      resolved.primary = cc.primary;
      resolved.borderOuter = cc.primary;
      resolved.headerBg = mixHexWithWhite(cc.primary, 0.92);
      resolved.altRowBg = mixHexWithWhite(cc.primary, 0.965);
    }

    if (isValidHex(cc.dayName)) {
      resolved.accentText = cc.dayName;
    }

    if (isValidHex(cc.dayNum)) {
      resolved.dayNumText = cc.dayNum;
    }

    if (isValidHex(cc.times) && cc.times.toLowerCase() !== base.timeHourText.toLowerCase()) {
      resolved.timeHourText = cc.times;
      resolved.timeSubText = mixHexWithWhite(cc.times, 0.25);
    }

    if (isValidHex(cc.holiday) && cc.holiday.toLowerCase() !== base.holidayText.toLowerCase()) {
      resolved.holidayText = cc.holiday;
      resolved.holidayBg = mixHexWithWhite(cc.holiday, 0.90);
    }

    if (isValidHex(cc.grid) && cc.grid.toLowerCase() !== base.borderHour.toLowerCase()) {
      resolved.borderHour = cc.grid;
      resolved.borderHalf = mixHexWithWhite(cc.grid, 0.35);
      resolved.borderQuarter = mixHexWithWhite(cc.grid, 0.62);
    }

    return resolved;
  }

  function buildTimeSlots(startMinutes, endMinutes, stepMinutes) {
    var start = Number(startMinutes);
    var end = Number(endMinutes);
    var step = Number(stepMinutes);

    if (!isFinite(start)) start = 450;
    if (!isFinite(end)) end = 1200;
    if (!isFinite(step) || step <= 0) step = 15;
    if (end <= start) end = start + step;

    var slots = [];
    for (var m = start; m <= end; m += step) {
      var hour = Math.floor(m / 60);
      var minute = m % 60;
      slots.push({
        minutes: m,
        hour: hour,
        minute: minute,
        label: formatMinutes(m),
        isHour: minute === 0,
        isHalf: minute === 30,
        isQuarter: minute === 15 || minute === 45,
        hourBlockAlt: hour % 2 === 0
      });
    }
    return slots;
  }

  function clamp(val, min, max, fallback) {
    var n = Number(val);
    if (!isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  /**
   * Computes exact millimeter page coordinates shared by both the PDF vector
   * engine and the HTML preview/print renderer for 1:1 fidelity.
   */
  function computeLayout(config, pageNumber, columnCount) {
    var cfg = config || {};
    var cols = Number(columnCount);
    if (!isFinite(cols) || cols < 1) cols = 3;

    var pageW = 210;
    var pageH = 297;
    var marginTop = 9;
    var marginBottom = 7.5;

    var bindingMargin = Number(cfg.bindingMargin);
    if (!isFinite(bindingMargin) || bindingMargin < 6) {
      bindingMargin = 15;
    }
    var outerMargin = bindingMargin <= 10 ? bindingMargin : 8;

    var isEven = Number(pageNumber) % 2 === 0;
    var marginLeft = isEven ? outerMargin : bindingMargin;
    var marginRight = isEven ? bindingMargin : outerMargin;
    var bindingSide = isEven ? 'right' : 'left';

    var contentX = marginLeft;
    var contentW = pageW - marginLeft - marginRight;

    var dayNameSize = clamp(cfg.dayNameSize, 6.5, 11.5, 8.0);
    var dayNumSize = clamp(cfg.dayNumSize, 10, 18, 13);
    var timeSizeKey = TIME_SIZE_PRESETS[cfg.timeSize] ? cfg.timeSize : 'medium';
    var timeSizes = TIME_SIZE_PRESETS[timeSizeKey];
    var timeBold = cfg.timeBold !== undefined ? Boolean(cfg.timeBold) : true;
    var timePosition = cfg.timePosition === 'column' ? 'column' : 'inline';
    var dayNameUppercase = cfg.dayNameUppercase !== undefined ? Boolean(cfg.dayNameUppercase) : true;
    var dayHeaderLayout =
      cfg.dayHeaderLayout === 'inline-day-first' || cfg.dayHeaderLayout === 'inline-num-first'
        ? cfg.dayHeaderLayout
        : 'stacked';
    var dayHeaderAlign =
      cfg.dayHeaderAlign === 'center' || cfg.dayHeaderAlign === 'right'
        ? cfg.dayHeaderAlign
        : 'left';

    var headerY = marginTop;
    var headerH = 10.0;
    var dayHeaderY = headerY + headerH + 1.5;

    // Auto-scale day header height to prevent clipping in both 2-line and 1-line modes
    var dayNameMm = dayNameSize * 0.3528;
    var dayNumMm = dayNumSize * 0.3528;
    var dayHeaderH;
    if (dayHeaderLayout === 'stacked') {
      var neededStackedH = dayNameMm + dayNumMm + 4.3;
      dayHeaderH = Math.max(11.5, Math.ceil(neededStackedH * 2) / 2);
    } else {
      var maxLineMm = Math.max(dayNameMm, dayNumMm);
      var extraHolidayMm = cfg.showHolidays !== false ? 5.2 : 4.0;
      dayHeaderH = Math.max(9.5, Math.ceil((maxLineMm + extraHolidayMm) * 2) / 2);
    }

    var gridY = dayHeaderY + dayHeaderH;

    var footerH = 4.2;
    var footerY = pageH - marginBottom - footerH;
    var footerGap = 1.6;

    var showNotes = Boolean(cfg.showNotes);
    var notesH = showNotes ? 14 : 0;
    var notesGap = showNotes ? 2.0 : 0;
    var notesY = showNotes ? footerY - 1.5 - notesH : footerY - footerGap;

    var gridBottom = showNotes ? notesY - notesGap : footerY - footerGap;
    var gridH = gridBottom - gridY;

    var timeColW = timePosition === 'column' ? 13.5 : 0;
    var dayColW = (contentW - timeColW) / cols;

    var startMinutes = cfg.startMinutes !== undefined ? Number(cfg.startMinutes) : 450;
    var endMinutes = cfg.endMinutes !== undefined ? Number(cfg.endMinutes) : 1200;
    var stepMinutes = cfg.stepMinutes !== undefined ? Number(cfg.stepMinutes) : 15;

    var slots = buildTimeSlots(startMinutes, endMinutes, stepMinutes);
    var rowH = slots.length > 0 ? gridH / slots.length : gridH;

    return {
      pageW: pageW,
      pageH: pageH,
      marginTop: marginTop,
      marginBottom: marginBottom,
      marginLeft: marginLeft,
      marginRight: marginRight,
      bindingMargin: bindingMargin,
      outerMargin: outerMargin,
      bindingSide: bindingSide,
      isEven: isEven,
      contentX: contentX,
      contentW: contentW,
      headerY: headerY,
      headerH: headerH,
      dayHeaderY: dayHeaderY,
      dayHeaderH: dayHeaderH,
      gridY: gridY,
      gridH: gridH,
      gridBottom: gridBottom,
      columnCount: cols,
      timePosition: timePosition,
      timeColW: timeColW,
      dayColW: dayColW,
      dayNameSize: dayNameSize,
      dayNumSize: dayNumSize,
      dayNameUppercase: dayNameUppercase,
      dayHeaderLayout: dayHeaderLayout,
      dayHeaderAlign: dayHeaderAlign,
      timeSizeKey: timeSizeKey,
      timeSizes: timeSizes,
      timeBold: timeBold,
      fontFamily: getFontFamily(cfg.fontFamily),
      showNotes: showNotes,
      notesY: notesY,
      notesH: notesH,
      footerY: footerY,
      footerH: footerH,
      startMinutes: startMinutes,
      endMinutes: endMinutes,
      stepMinutes: stepMinutes,
      endLabel: formatMinutes(endMinutes > startMinutes ? endMinutes : startMinutes + stepMinutes),
      slots: slots,
      slotCount: slots.length,
      rowH: rowH
    };
  }

  var api = {
    THEMES: THEMES,
    FONT_FAMILIES: FONT_FAMILIES,
    TIME_SIZE_PRESETS: TIME_SIZE_PRESETS,
    getTheme: getTheme,
    getFontFamily: getFontFamily,
    getDefaultCustomColors: getDefaultCustomColors,
    resolveTheme: resolveTheme,
    formatMinutes: formatMinutes,
    buildTimeSlots: buildTimeSlots,
    computeLayout: computeLayout
  };

  root.AgendaApp = root.AgendaApp || {};
  root.AgendaApp.themes = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
