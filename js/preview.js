(function (root) {
  'use strict';

  var themesMod = root.AgendaApp && root.AgendaApp.themes;

  function escapeHtml(str) {
    if (str === undefined || str === null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getPageColumns(page) {
    if (page.columns && page.columns.length > 0) {
      return page.columns;
    }
    var fallback = [];
    var days = page.days || [];
    for (var i = 0; i < days.length; i++) {
      fallback.push({ kind: 'day', day: days[i] });
    }
    return fallback;
  }

  function buildBindingGuideHtml(layout) {
    var isLeft = layout.bindingSide === 'left';
    var gutterW = layout.bindingMargin;
    var holesHtml = '';
    var holePositions = [32, 68, 104, 148.5, 193, 229, 265];
    for (var i = 0; i < holePositions.length; i++) {
      holesHtml +=
        '<span class="binding-hole" style="top:' + holePositions[i] + 'mm;"></span>';
    }

    return (
      '<div class="binding-guide binding-' +
      layout.bindingSide +
      '" style="width:' +
      gutterW +
      'mm;' +
      (isLeft ? 'left:0;' : 'right:0;') +
      '">' +
      holesHtml +
      '<span class="binding-label">Rilegatura · ' +
      gutterW +
      ' mm</span>' +
      '</div>'
    );
  }

  function renderFooterHtml(page, config, layout, theme) {
    var pageText = 'Pag. ' + page.pageNumber + ' / ' + page.totalPages;
    var sub = config.companySubtitle && config.companySubtitle.trim();
    var suffix = sub ? sub : page.periodLabel;
    var infoText = page.sideLabel + (suffix ? '  ·  ' + suffix : '');

    var leftHtml = layout.isEven
      ? '<span class="sheet-footer-page">' + escapeHtml(pageText) + '</span>'
      : '<span class="sheet-footer-info">' + escapeHtml(infoText) + '</span>';

    var rightHtml = layout.isEven
      ? '<span class="sheet-footer-info">' + escapeHtml(infoText) + '</span>'
      : '<span class="sheet-footer-page">' + escapeHtml(pageText) + '</span>';

    return (
      '<div class="sheet-footer" style="top:' +
      layout.footerY +
      'mm;left:' +
      layout.contentX +
      'mm;width:' +
      layout.contentW +
      'mm;height:' +
      layout.footerH +
      'mm;color:' +
      theme.mutedText +
      ';">' +
      leftHtml +
      rightHtml +
      '</div>'
    );
  }

  function renderWeekHalfHtml(page, config, theme, layout) {
    var columns = getPageColumns(page);
    var colCount = columns.length;
    var companyName = config.companyName && config.companyName.trim();
    var headerTitle = config.headerTitle && config.headerTitle.trim();
    var rightHeaderLabel = companyName || headerTitle || '';

    var weekPillHtml =
      config.showWeekNumber && page.week
        ? '<span class="sheet-week-pill" style="background:' +
          theme.primary +
          ';color:' +
          theme.primaryText +
          ';">Sett. ' +
          page.week.isoWeek +
          '</span>'
        : '';

    var rightTitleStyle = companyName
      ? 'color:' + theme.primary + ';font-size:9.4pt;font-weight:700;'
      : 'color:' + theme.mutedText + ';font-size:8.2pt;font-weight:400;';

    var headerHtml =
      '<div class="sheet-header" style="top:' +
      layout.headerY +
      'mm;left:' +
      layout.contentX +
      'mm;width:' +
      layout.contentW +
      'mm;height:' +
      layout.headerH +
      'mm;background:' +
      theme.headerBg +
      ';border-bottom:0.55mm solid ' +
      theme.primary +
      ';">' +
      '<span class="sheet-month-title" style="color:' +
      theme.primary +
      ';">' +
      escapeHtml(page.headerMonthLabel) +
      '</span>' +
      '<div class="sheet-header-right">' +
      (rightHeaderLabel
        ? '<span class="sheet-custom-title" style="' +
          rightTitleStyle +
          '">' +
          escapeHtml(rightHeaderLabel) +
          '</span>'
        : '') +
      weekPillHtml +
      '</div>' +
      '</div>';

    var gridColsCss =
      (layout.timePosition === 'column' ? layout.timeColW + 'mm ' : '') +
      'repeat(' +
      colCount +
      ', 1fr)';

    var tableH = layout.dayHeaderH + layout.gridH;
    var dayHeadersHtml = '';

    if (layout.timePosition === 'column') {
      dayHeadersHtml +=
        '<div class="sheet-ora-head" style="background:' +
        theme.primary +
        ';color:' +
        theme.primaryText +
        ';border-right:0.35mm solid ' +
        theme.borderOuter +
        ';">ORA</div>';
    }

    for (var d = 0; d < colCount; d++) {
      var col = columns[d];
      var borderRight =
        d < colCount - 1
          ? 'border-right:0.32mm solid ' + theme.borderOuter + ';'
          : '';

      if (col.kind === 'notes-col') {
        dayHeadersHtml +=
          '<div class="sheet-day-head" style="background:' +
          theme.headerBg +
          ';' +
          borderRight +
          '">' +
          '<div class="sheet-day-weekday" style="color:' +
          theme.accentText +
          ';font-size:' +
          Math.min(layout.dayNameSize, 9.5) +
          'pt;">' +
          escapeHtml(col.title || 'NOTE SETTIMANA') +
          '</div>' +
          '<div class="sheet-day-bottom">' +
          '<span class="sheet-day-month" style="margin-left:0;color:' +
          theme.mutedText +
          ';font-size:7.5pt;">' +
          escapeHtml(col.subtitle || 'Promemoria') +
          '</span>' +
          '</div>' +
          '</div>';
        continue;
      }

      var day = col.day;
      var isFestive = Boolean(config.showHolidays && (day.holiday || day.isSunday));
      var bg = isFestive ? theme.holidayBg : theme.headerBg;
      var dayColor = isFestive ? theme.holidayText : theme.accentText;
      var numColor = isFestive ? theme.holidayText : theme.dayNumText;
      var topBar = isFestive
        ? 'box-shadow:inset 0 1mm 0 0 ' + theme.holidayText + ';'
        : '';

      var weekdayLabel = layout.dayNameUppercase
        ? day.weekdayName.toUpperCase()
        : day.weekdayName;
      var monthText =
        colCount === 1 ? day.monthName + ' ' + day.year : day.monthShort;
      var monthFontSize = colCount === 1 ? '9pt' : '8pt';
      var hLayout = layout.dayHeaderLayout || 'stacked';
      var align = layout.dayHeaderAlign || 'left';
      var justifyCss =
        align === 'center'
          ? 'center'
          : align === 'right'
          ? 'flex-end'
          : 'flex-start';

      var weekdaySpanHtml =
        '<span class="sheet-day-weekday" style="color:' +
        dayColor +
        ';font-size:' +
        layout.dayNameSize +
        'pt;">' +
        escapeHtml(weekdayLabel) +
        '</span>';

      var dateSpanHtml =
        '<span class="sheet-day-num-wrap">' +
        '<strong class="sheet-day-num" style="color:' +
        numColor +
        ';font-size:' +
        layout.dayNumSize +
        'pt;">' +
        day.dayNum +
        '</strong>' +
        '<span class="sheet-day-month" style="color:' +
        theme.mutedText +
        ';font-size:' +
        monthFontSize +
        ';">' +
        escapeHtml(monthText) +
        '</span>' +
        '</span>';

      if (hLayout === 'inline-day-first' || hLayout === 'inline-num-first') {
        var inlineContent =
          hLayout === 'inline-day-first'
            ? weekdaySpanHtml + dateSpanHtml
            : dateSpanHtml + weekdaySpanHtml;
        var holidaySubHtml =
          config.showHolidays && day.holiday
            ? '<div class="sheet-holiday-sub" style="color:' +
              theme.holidayText +
              ';text-align:' +
              align +
              ';">' +
              escapeHtml(day.holiday) +
              '</div>'
            : '';

        dayHeadersHtml +=
          '<div class="sheet-day-head sheet-day-head-inline" style="background:' +
          bg +
          ';' +
          borderRight +
          topBar +
          '">' +
          '<div class="sheet-day-inline-row" style="justify-content:' +
          justifyCss +
          ';">' +
          inlineContent +
          '</div>' +
          holidaySubHtml +
          '</div>';
      } else {
        var holTagHtml =
          config.showHolidays && day.holiday
            ? '<span class="sheet-holiday-tag" style="color:' +
              theme.holidayText +
              ';font-size:' +
              (colCount >= 4 ? '6pt' : '6.6pt') +
              ';">' +
              escapeHtml(day.holiday) +
              '</span>'
            : '';

        var bottomRowInner =
          align === 'right'
            ? holTagHtml + dateSpanHtml
            : dateSpanHtml + holTagHtml;
        var bottomJustify =
          align === 'center'
            ? 'center'
            : align === 'right'
            ? (holTagHtml ? 'space-between' : 'flex-end')
            : (holTagHtml ? 'space-between' : 'flex-start');

        dayHeadersHtml +=
          '<div class="sheet-day-head" style="background:' +
          bg +
          ';' +
          borderRight +
          topBar +
          '">' +
          '<div class="sheet-day-weekday" style="color:' +
          dayColor +
          ';font-size:' +
          layout.dayNameSize +
          'pt;text-align:' +
          align +
          ';">' +
          escapeHtml(weekdayLabel) +
          '</div>' +
          '<div class="sheet-day-bottom" style="justify-content:' +
          bottomJustify +
          ';">' +
          bottomRowInner +
          '</div>' +
          '</div>';
      }
    }

    // Build grid body columns or rows
    var hasNotesCol = false;
    for (var ck = 0; ck < colCount; ck++) {
      if (columns[ck].kind === 'notes-col') hasNotesCol = true;
    }

    var slots = layout.slots;
    var rowsHtml = '';
    var colBorder = 'border-right:0.32mm solid ' + theme.borderOuter + ';';
    var maxFitPt = Math.max(5.5, (layout.rowH - 0.9) * (72 / 25.4) * 0.72);

    for (var s = 0; s < slots.length; s++) {
      var slot = slots[s];
      var cellBg =
        config.alternateHours && slot.hourBlockAlt ? theme.altRowBg : '#ffffff';

      var topBorderStyle = '';
      if (s > 0) {
        if (slot.isHour) {
          topBorderStyle = 'border-top:0.30mm solid ' + theme.borderHour + ';';
        } else if (slot.isHalf) {
          topBorderStyle = 'border-top:0.20mm solid ' + theme.borderHalf + ';';
        } else {
          topBorderStyle = 'border-top:0.12mm solid ' + theme.borderQuarter + ';';
        }
      }

      var rawPt = slot.isHour
        ? layout.timeSizes.hour
        : slot.isHalf
        ? layout.timeSizes.half
        : layout.timeSizes.quarter;
      var fontPt = Math.min(rawPt, maxFitPt).toFixed(2);
      var fontWeight = slot.isHour || layout.timeBold ? '700' : '400';
      var timeColor = slot.isHour ? theme.timeHourText : theme.timeSubText;

      var rowCells = '';
      if (layout.timePosition === 'column') {
        rowCells +=
          '<div class="sheet-time-cell" style="background:' +
          cellBg +
          ';' +
          topBorderStyle +
          'color:' +
          timeColor +
          ';font-size:' +
          fontPt +
          'pt;font-weight:' +
          fontWeight +
          ';border-right:0.35mm solid ' +
          theme.borderOuter +
          ';">' +
          slot.label +
          '</div>';
      }

      var inlineTimeHtml =
        layout.timePosition === 'inline'
          ? '<span class="slot-inline-time" style="color:' +
            timeColor +
            ';font-size:' +
            fontPt +
            'pt;font-weight:' +
            fontWeight +
            ';">' +
            slot.label +
            '</span>'
          : '';

      for (var cIdx = 0; cIdx < colCount; cIdx++) {
        var cBorder = cIdx < colCount - 1 ? colBorder : '';
        if (columns[cIdx].kind === 'notes-col') {
          rowCells +=
            '<div class="sheet-slot-cell sheet-notes-col-cell" style="background:#ffffff;' +
            cBorder +
            '"></div>';
        } else {
          rowCells +=
            '<div class="sheet-slot-cell" style="background:' +
            cellBg +
            ';' +
            topBorderStyle +
            cBorder +
            '">' +
            inlineTimeHtml +
            '</div>';
        }
      }

      rowsHtml +=
        '<div class="sheet-grid-row" style="grid-template-columns:' +
        gridColsCss +
        ';">' +
        rowCells +
        '</div>';
    }

    // Overlay crisp 7mm writing lines onto any notes-col column
    var notesColOverlayHtml = '';
    if (hasNotesCol) {
      for (var nIdx = 0; nIdx < colCount; nIdx++) {
        if (columns[nIdx].kind !== 'notes-col') continue;
        var colLeft = layout.contentX + layout.timeColW + nIdx * layout.dayColW;
        for (var nly = layout.gridY + 7.5; nly < layout.gridBottom - 2; nly += 7.0) {
          notesColOverlayHtml +=
            '<div class="sheet-lined-row" style="top:' +
            nly +
            'mm;left:' +
            (colLeft + 2.5) +
            'mm;width:' +
            (layout.dayColW - 5) +
            'mm;border-bottom:0.18mm solid ' +
            theme.borderHalf +
            ';"></div>';
        }
      }
    }

    var tableHtml =
      '<div class="sheet-table" style="top:' +
      layout.dayHeaderY +
      'mm;left:' +
      layout.contentX +
      'mm;width:' +
      layout.contentW +
      'mm;height:' +
      tableH +
      'mm;border:0.42mm solid ' +
      theme.borderOuter +
      ';">' +
      '<div class="sheet-day-row" style="height:' +
      layout.dayHeaderH +
      'mm;grid-template-columns:' +
      gridColsCss +
      ';border-bottom:0.35mm solid ' +
      theme.borderOuter +
      ';">' +
      dayHeadersHtml +
      '</div>' +
      '<div class="sheet-grid-body" style="height:' +
      layout.gridH +
      'mm;grid-template-rows:repeat(' +
      slots.length +
      ', 1fr);">' +
      rowsHtml +
      '</div>' +
      '</div>';

    var notesHtml = '';
    if (layout.showNotes) {
      notesHtml =
        '<div class="sheet-notes-box" style="top:' +
        layout.notesY +
        'mm;left:' +
        layout.contentX +
        'mm;width:' +
        layout.contentW +
        'mm;height:' +
        layout.notesH +
        'mm;background:' +
        theme.headerBg +
        ';border:0.28mm solid ' +
        theme.borderHour +
        ';">' +
        '<span class="sheet-notes-label" style="color:' +
        theme.accentText +
        ';">NOTE</span>' +
        '<span class="sheet-notes-line sheet-notes-line-1" style="border-bottom:0.16mm solid ' +
        theme.borderHalf +
        ';"></span>' +
        '<span class="sheet-notes-line sheet-notes-line-2" style="border-bottom:0.16mm solid ' +
        theme.borderHalf +
        ';"></span>' +
        '</div>';
    }

    return (
      headerHtml +
      tableHtml +
      notesColOverlayHtml +
      notesHtml +
      renderFooterHtml(page, config, layout, theme)
    );
  }

  function renderCoverHtml(page, config, theme, layout) {
    var x0 = layout.contentX;
    var w = layout.contentW;
    var y0 = layout.marginTop;
    var h = layout.pageH - layout.marginTop - layout.marginBottom - layout.footerH - 4;
    var companyName = config.companyName && config.companyName.trim();
    var companySub = config.companySubtitle && config.companySubtitle.trim();
    var title =
      (config.headerTitle && config.headerTitle.trim()) ||
      'Agenda Appuntamenti';
    var startStr = themesMod.formatMinutes(layout.startMinutes);
    var endStr = themesMod.formatMinutes(layout.endMinutes);
    var summaryLine =
      page.weeksCount +
      (page.weeksCount === 1 ? ' settimana' : ' settimane') +
      '  ·  Orario ' +
      startStr +
      ' – ' +
      endStr +
      '  ·  Intervallo ' +
      layout.stepMinutes +
      ' min';

    return (
      '<div class="sheet-cover-outer" style="top:' +
      y0 +
      'mm;left:' +
      x0 +
      'mm;width:' +
      w +
      'mm;height:' +
      h +
      'mm;border:0.65mm solid ' +
      theme.primary +
      ';">' +
      '<div class="sheet-cover-inner" style="border:0.22mm solid ' +
      theme.borderHalf +
      ';">' +
      '<div class="sheet-cover-band" style="background:' +
      theme.headerBg +
      ';border-bottom:0.6mm solid ' +
      theme.primary +
      ';color:' +
      theme.accentText +
      ';">AGENDA  ·  ' +
      escapeHtml(page.daysLabel || 'LUNEDÌ – SABATO') +
      '</div>' +
      '<div class="sheet-cover-center">' +
      (companyName
        ? '<div class="sheet-cover-company" style="color:' +
          theme.accentText +
          ';">' +
          escapeHtml(companyName.toUpperCase()) +
          '</div>'
        : '') +
      '<h1 class="sheet-cover-title" style="color:' +
      theme.primary +
      ';">' +
      escapeHtml(title) +
      '</h1>' +
      '<div class="sheet-cover-rule" style="background:' +
      theme.primary +
      ';"></div>' +
      '<div class="sheet-cover-period" style="color:' +
      theme.dayNumText +
      ';">' +
      escapeHtml(page.periodLabel) +
      '</div>' +
      '<div class="sheet-cover-meta" style="color:' +
      theme.mutedText +
      ';">' +
      escapeHtml(summaryLine) +
      '</div>' +
      (companySub
        ? '<div class="sheet-cover-sub" style="color:' +
          theme.mutedText +
          ';">' +
          escapeHtml(companySub) +
          '</div>'
        : '') +
      '</div>' +
      '<div class="sheet-cover-owner" style="background:' +
      theme.headerBg +
      ';border:0.25mm solid ' +
      theme.borderHalf +
      ';">' +
      '<div class="sheet-cover-owner-label" style="color:' +
      theme.accentText +
      ';">AZIENDA / STUDIO</div>' +
      (companyName
        ? '<div class="sheet-cover-owner-val" style="color:' +
          theme.primary +
          ';">' +
          escapeHtml(companyName) +
          '</div>'
        : '<div class="sheet-cover-owner-line" style="border-bottom:0.2mm solid ' +
          theme.borderHour +
          ';"></div>') +
      (companySub
        ? '<div class="sheet-cover-owner-sub" style="color:' +
          theme.mutedText +
          ';">' +
          escapeHtml(companySub) +
          '</div>'
        : '<div class="sheet-cover-owner-line" style="border-bottom:0.2mm solid ' +
          theme.borderHour +
          ';"></div>') +
      '</div>' +
      '</div>' +
      '</div>' +
      renderFooterHtml(page, config, layout, theme)
    );
  }

  function renderNotesPageHtml(page, config, theme, layout) {
    var rightLabel =
      (config.companyName && config.companyName.trim()) ||
      (config.headerTitle && config.headerTitle.trim()) ||
      '';
    var isCompany = Boolean(config.companyName && config.companyName.trim());

    var linesHtml = '';
    var startY = layout.dayHeaderY + 3;
    var endY = layout.footerY - 4;
    for (var ly = startY; ly <= endY; ly += 7) {
      linesHtml +=
        '<div class="sheet-lined-row" style="top:' +
        ly +
        'mm;left:' +
        layout.contentX +
        'mm;width:' +
        layout.contentW +
        'mm;border-bottom:0.2mm solid ' +
        theme.borderHalf +
        ';"></div>';
    }

    return (
      '<div class="sheet-header" style="top:' +
      layout.headerY +
      'mm;left:' +
      layout.contentX +
      'mm;width:' +
      layout.contentW +
      'mm;height:' +
      layout.headerH +
      'mm;background:' +
      theme.headerBg +
      ';border-bottom:0.55mm solid ' +
      theme.primary +
      ';">' +
      '<span class="sheet-month-title" style="color:' +
      theme.primary +
      ';">Note e Appunti</span>' +
      (rightLabel
        ? '<span class="sheet-custom-title" style="color:' +
          (isCompany ? theme.primary : theme.mutedText) +
          ';font-weight:' +
          (isCompany ? '700' : '400') +
          ';">' +
          escapeHtml(rightLabel) +
          '</span>'
        : '') +
      '</div>' +
      linesHtml +
      renderFooterHtml(page, config, layout, theme)
    );
  }

  function renderSheetInnerHtml(page, config, options) {
    var opts = options || {};
    var theme = themesMod.resolveTheme(config);
    var colCount = page.columns ? page.columns.length : (page.days ? page.days.length : 3);
    var layout = themesMod.computeLayout(config, page.pageNumber, colCount);
    var bodyHtml;

    if (page.type === 'cover') {
      bodyHtml = renderCoverHtml(page, config, theme, layout);
    } else if (page.type === 'notes') {
      bodyHtml = renderNotesPageHtml(page, config, theme, layout);
    } else {
      bodyHtml = renderWeekHalfHtml(page, config, theme, layout);
    }

    var guideHtml = opts.showBindingGuide ? buildBindingGuideHtml(layout) : '';
    return guideHtml + bodyHtml;
  }

  /**
   * Renders a preview card (badge + scaled A4 sheet frame) for the workspace stage.
   */
  function renderPreviewPageCard(page, config, options) {
    var inner = renderSheetInnerHtml(page, config, options);
    var fontCss = themesMod.getFontFamily(config.fontFamily).css;
    var badgeLabel =
      'PAG. ' + page.pageNumber + ' · ' + page.sideLabel.toUpperCase();

    return (
      '<div class="preview-card">' +
      '<div class="preview-card-badge">' +
      '<span class="badge-dot badge-' +
      page.side +
      '"></span>' +
      '<span>' +
      escapeHtml(badgeLabel) +
      '</span>' +
      '</div>' +
      '<div class="sheet-frame">' +
      '<div class="a4-sheet" style="font-family:' +
      fontCss +
      ';">' +
      inner +
      '</div>' +
      '</div>' +
      '</div>'
    );
  }

  /**
   * Renders raw unscaled .a4-sheet elements for @media print.
   */
  function renderPrintPagesHtml(pages, config) {
    var fontCss = themesMod.getFontFamily(config.fontFamily).css;
    var html = [];
    for (var i = 0; i < pages.length; i++) {
      var isLast = i === pages.length - 1;
      html.push(
        '<div class="a4-sheet print-sheet' +
          (isLast ? ' print-sheet-last' : '') +
          '" style="font-family:' +
          fontCss +
          ';">' +
          renderSheetInnerHtml(pages[i], config, { showBindingGuide: false }) +
          '</div>'
      );
    }
    return html.join('');
  }

  var api = {
    renderSheetInnerHtml: renderSheetInnerHtml,
    renderPreviewPageCard: renderPreviewPageCard,
    renderPrintPagesHtml: renderPrintPagesHtml
  };

  root.AgendaApp = root.AgendaApp || {};
  root.AgendaApp.preview = api;
})(typeof window !== 'undefined' ? window : globalThis);
