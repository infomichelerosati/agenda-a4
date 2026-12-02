(function (root) {
  'use strict';

  var holidaysMod =
    (root.AgendaApp && root.AgendaApp.holidays) ||
    (typeof require === 'function' ? require('./holidays.js') : null);

  var MONTHS_IT = [
    'Gennaio',
    'Febbraio',
    'Marzo',
    'Aprile',
    'Maggio',
    'Giugno',
    'Luglio',
    'Agosto',
    'Settembre',
    'Ottobre',
    'Novembre',
    'Dicembre'
  ];

  var MONTHS_SHORT_IT = [
    'Gen',
    'Feb',
    'Mar',
    'Apr',
    'Mag',
    'Giu',
    'Lug',
    'Ago',
    'Set',
    'Ott',
    'Nov',
    'Dic'
  ];

  // Monday = 0 .. Sunday = 6
  var WEEKDAYS_IT = [
    'Lunedì',
    'Martedì',
    'Mercoledì',
    'Giovedì',
    'Venerdì',
    'Sabato',
    'Domenica'
  ];

  var AGENDA_TYPES = {
    'settimanale-6': {
      id: 'settimanale-6',
      name: 'Settimanale 6g',
      shortDesc: 'Lun–Sab (3+3)',
      daysLabel: 'LUNEDÌ – SABATO',
      maxWeeks: 104
    },
    'settimanale-7': {
      id: 'settimanale-7',
      name: 'Settimanale 7g',
      shortDesc: 'Lun–Dom (3+4)',
      daysLabel: 'LUNEDÌ – DOMENICA',
      maxWeeks: 104
    },
    'settimanale-5': {
      id: 'settimanale-5',
      name: 'Ufficio 5g + Note',
      shortDesc: 'Lun–Ven + Note',
      daysLabel: 'LUNEDÌ – VENERDÌ',
      maxWeeks: 104
    },
    giornaliera: {
      id: 'giornaliera',
      name: 'Giornaliera',
      shortDesc: '1 giorno / pagina',
      daysLabel: 'GIORNALIERA LUN – SAB',
      maxWeeks: 26
    }
  };

  var MAX_WEEKS = 104;

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function getAgendaTypeInfo(typeId) {
    return AGENDA_TYPES[typeId] || AGENDA_TYPES['settimanale-6'];
  }

  /**
   * Parses a YYYY-MM-DD string into a local noon Date (immune to DST shifts).
   */
  function parseLocalDate(isoStr) {
    if (!isoStr || typeof isoStr !== 'string') return null;
    var parts = isoStr.split('-');
    if (parts.length !== 3) return null;
    var y = parseInt(parts[0], 10);
    var m = parseInt(parts[1], 10);
    var d = parseInt(parts[2], 10);
    if (isNaN(y) || isNaN(m) || isNaN(d) || m < 1 || m > 12 || d < 1 || d > 31) {
      return null;
    }
    var date = new Date(y, m - 1, d, 12, 0, 0, 0);
    if (
      date.getFullYear() !== y ||
      date.getMonth() !== m - 1 ||
      date.getDate() !== d
    ) {
      return null;
    }
    return date;
  }

  function formatIsoDate(date) {
    return (
      date.getFullYear() +
      '-' +
      pad2(date.getMonth() + 1) +
      '-' +
      pad2(date.getDate())
    );
  }

  function formatItalianDateShort(date) {
    return (
      date.getDate() +
      ' ' +
      MONTHS_SHORT_IT[date.getMonth()] +
      ' ' +
      date.getFullYear()
    );
  }

  function addDays(date, days) {
    return new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate() + days,
      12,
      0,
      0,
      0
    );
  }

  /**
   * Computes ISO-8601 week number and ISO week-year for a local Date.
   */
  function getISOWeek(date) {
    var target = new Date(
      Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
    );
    var dayNr = (target.getUTCDay() + 6) % 7; // Monday = 0 .. Sunday = 6
    target.setUTCDate(target.getUTCDate() - dayNr + 3); // Nearest Thursday
    var isoYear = target.getUTCFullYear();
    var firstThursday = new Date(Date.UTC(isoYear, 0, 4));
    var firstDayNr = (firstThursday.getUTCDay() + 6) % 7;
    firstThursday.setUTCDate(firstThursday.getUTCDate() - firstDayNr + 3);
    var week =
      1 + Math.round((target.getTime() - firstThursday.getTime()) / (7 * 86400000));
    return { week: week, year: isoYear };
  }

  function buildDayObject(date, weekdayIndex) {
    var mIdx = date.getMonth();
    var holiday = holidaysMod ? holidaysMod.getHolidayForDate(date) : null;
    return {
      date: date,
      iso: formatIsoDate(date),
      dayNum: date.getDate(),
      monthIndex: mIdx,
      monthName: MONTHS_IT[mIdx],
      monthShort: MONTHS_SHORT_IT[mIdx],
      year: date.getFullYear(),
      weekdayIndex: weekdayIndex,
      weekdayName: WEEKDAYS_IT[weekdayIndex],
      isSunday: weekdayIndex === 6,
      holiday: holiday
    };
  }

  function formatHeaderMonthLabel(days) {
    if (!days || days.length === 0) return '';
    var first = days[0];
    var last = days[days.length - 1];
    if (first.year === last.year) {
      if (first.monthIndex === last.monthIndex) {
        return first.monthName + ' ' + first.year;
      }
      return first.monthName + ' / ' + last.monthName + ' ' + first.year;
    }
    return (
      first.monthName +
      ' ' +
      first.year +
      ' / ' +
      last.monthName +
      ' ' +
      last.year
    );
  }

  /**
   * Aligns an arbitrary date range to full weeks according to agendaType.
   */
  function alignPeriodToWeeks(startDateStr, endDateStr, agendaType) {
    var typeInfo = getAgendaTypeInfo(agendaType);
    var includeSunday = typeInfo.id === 'settimanale-7';
    var endOffsetFromMonday =
      typeInfo.id === 'settimanale-7'
        ? 6
        : typeInfo.id === 'settimanale-5'
        ? 4
        : 5;
    var maxW = typeInfo.maxWeeks || MAX_WEEKS;

    var start = parseLocalDate(startDateStr);
    var end = parseLocalDate(endDateStr);
    if (!start || !end) {
      var today = new Date();
      var fallback = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
        12,
        0,
        0,
        0
      );
      start = start || fallback;
      end = end || fallback;
    }

    if (start.getTime() > end.getTime()) {
      var tmp = start;
      start = end;
      end = tmp;
    }

    var startDow = start.getDay(); // 0=Sun, 1=Mon..6=Sat
    var alignedStart;
    if (startDow === 0) {
      alignedStart = includeSunday ? addDays(start, -6) : addDays(start, 1);
    } else {
      alignedStart = addDays(start, -(startDow - 1));
    }

    var endDow = end.getDay();
    var alignedEnd;
    if (endDow === 0) {
      if (includeSunday) {
        alignedEnd = end;
      } else {
        var prevEnd = addDays(end, -(7 - endOffsetFromMonday));
        alignedEnd =
          prevEnd.getTime() >= alignedStart.getTime()
            ? prevEnd
            : addDays(alignedStart, endOffsetFromMonday);
      }
    } else {
      var mondayOfEnd = addDays(end, -(endDow - 1));
      alignedEnd = addDays(mondayOfEnd, endOffsetFromMonday);
    }

    if (alignedEnd.getTime() < alignedStart.getTime()) {
      alignedEnd = addDays(alignedStart, endOffsetFromMonday);
    }

    var weeks = [];
    var cursor = alignedStart;
    var wasCapped = false;

    while (cursor.getTime() <= alignedEnd.getTime()) {
      if (weeks.length >= maxW) {
        wasCapped = true;
        break;
      }

      var days7 = [];
      for (var d = 0; d < 7; d++) {
        days7.push(buildDayObject(addDays(cursor, d), d));
      }

      var isoInfo = getISOWeek(cursor);
      var monday = days7[0];
      var friday = days7[4];
      var saturday = days7[5];
      var sunday = days7[6];
      var lastDayObj =
        typeInfo.id === 'settimanale-7'
          ? sunday
          : typeInfo.id === 'settimanale-5'
          ? friday
          : saturday;

      weeks.push({
        weekIndex: weeks.length,
        isoWeek: isoInfo.week,
        isoYear: isoInfo.year,
        monday: monday,
        friday: friday,
        saturday: saturday,
        sunday: sunday,
        lastDay: lastDayObj,
        frontDays: days7.slice(0, 3),
        backDays: days7.slice(3, 6),
        backDays7: days7.slice(3, 7),
        backDays5: days7.slice(3, 5),
        allWorkDays: days7.slice(0, 6),
        monthLabel: formatHeaderMonthLabel(days7.slice(0, endOffsetFromMonday + 1)),
        rangeLabel:
          monday.dayNum +
          ' ' +
          monday.monthShort +
          ' – ' +
          lastDayObj.dayNum +
          ' ' +
          lastDayObj.monthShort +
          ' ' +
          lastDayObj.year
      });

      cursor = addDays(cursor, 7);
    }

    var actualEndDate =
      weeks.length > 0 ? weeks[weeks.length - 1].lastDay.date : alignedEnd;

    return {
      agendaType: typeInfo.id,
      maxWeeks: maxW,
      alignedStart: alignedStart,
      alignedEnd: actualEndDate,
      alignedStartIso: formatIsoDate(alignedStart),
      alignedEndIso: formatIsoDate(actualEndDate),
      periodLabel:
        formatItalianDateShort(alignedStart) +
        ' – ' +
        formatItalianDateShort(actualEndDate),
      weeks: weeks,
      wasCapped: wasCapped
    };
  }

  function daysToColumns(days) {
    var cols = [];
    for (var i = 0; i < days.length; i++) {
      cols.push({ kind: 'day', day: days[i] });
    }
    return cols;
  }

  /**
   * Converts aligned weeks into ordered printable A4 pages according to agendaType & duplexMode.
   */
  function buildDocumentPages(weeks, config) {
    var cfg = config || {};
    var duplexMode = cfg.duplexMode === 'libro' ? 'libro' : 'fronte-retro';
    var typeInfo = getAgendaTypeInfo(cfg.agendaType);
    var pages = [];

    if (!weeks || weeks.length === 0) {
      return pages;
    }

    var firstDay = weeks[0].monday.date;
    var lastDay = weeks[weeks.length - 1].lastDay.date;
    var periodLabel =
      formatItalianDateShort(firstDay) + ' – ' + formatItalianDateShort(lastDay);

    // Build inner schedule pages first, then assign pageNumbers & wrap with cover/notes if 'libro'
    var innerPages = [];

    if (typeInfo.id === 'giornaliera') {
      for (var wIdx = 0; wIdx < weeks.length; wIdx++) {
        var wk = weeks[wIdx];
        for (var dIdx = 0; dIdx < wk.allWorkDays.length; dIdx++) {
          var dayObj = wk.allWorkDays[dIdx];
          innerPages.push({
            type: 'week-half',
            agendaType: typeInfo.id,
            half: dIdx % 2 === 0 ? 'front' : 'back',
            week: wk,
            days: [dayObj],
            columns: [{ kind: 'day', day: dayObj }],
            headerMonthLabel: dayObj.monthName + ' ' + dayObj.year,
            shortLabel: dayObj.weekdayName + ' ' + dayObj.dayNum + ' ' + dayObj.monthShort,
            periodLabel: periodLabel
          });
        }
      }
    } else {
      for (var i = 0; i < weeks.length; i++) {
        var week = weeks[i];
        var frontDays = week.frontDays;
        var backDays;
        var backCols;
        var backRangeText;

        if (typeInfo.id === 'settimanale-7') {
          backDays = week.backDays7;
          backCols = daysToColumns(backDays);
          backRangeText = 'Gio–Dom';
        } else if (typeInfo.id === 'settimanale-5') {
          backDays = week.backDays5;
          backCols = daysToColumns(backDays);
          backCols.push({
            kind: 'notes-col',
            title: 'NOTE SETTIMANA',
            subtitle: 'Promemoria · Priorità'
          });
          backRangeText = 'Gio–Ven + Note';
        } else {
          backDays = week.backDays;
          backCols = daysToColumns(backDays);
          backRangeText = 'Gio–Sab';
        }

        innerPages.push({
          type: 'week-half',
          agendaType: typeInfo.id,
          half: 'front',
          week: week,
          days: frontDays,
          columns: daysToColumns(frontDays),
          headerMonthLabel: formatHeaderMonthLabel(frontDays),
          shortLabel: 'Lun–Mer',
          periodLabel: periodLabel
        });

        innerPages.push({
          type: 'week-half',
          agendaType: typeInfo.id,
          half: 'back',
          week: week,
          days: backDays,
          columns: backCols,
          headerMonthLabel: formatHeaderMonthLabel(backDays),
          shortLabel: backRangeText,
          periodLabel: periodLabel
        });
      }
    }

    if (duplexMode === 'libro') {
      var totalLibroPages = 1 + innerPages.length + 1;

      pages.push({
        type: 'cover',
        agendaType: typeInfo.id,
        daysLabel: typeInfo.daysLabel,
        pageNumber: 1,
        totalPages: totalLibroPages,
        side: 'fronte',
        sideLabel: 'Copertina (Fronte)',
        periodLabel: periodLabel,
        weeksCount: weeks.length,
        firstDate: firstDay,
        lastDate: lastDay
      });

      for (var k = 0; k < innerPages.length; k++) {
        var pageNum = k + 2;
        var isEven = pageNum % 2 === 0;
        var item = innerPages[k];
        item.pageNumber = pageNum;
        item.totalPages = totalLibroPages;
        item.side = isEven ? 'retro' : 'fronte';
        item.sideLabel =
          (isEven ? 'Pag. Sinistra' : 'Pag. Destra') + ' · ' + item.shortLabel;
        pages.push(item);
      }

      pages.push({
        type: 'notes',
        agendaType: typeInfo.id,
        pageNumber: totalLibroPages,
        totalPages: totalLibroPages,
        side: 'retro',
        sideLabel: 'Note finali (Retro)',
        periodLabel: periodLabel,
        weeksCount: weeks.length
      });
    } else {
      var totalFrPages = innerPages.length;
      for (var p = 0; p < innerPages.length; p++) {
        var pn = p + 1;
        var isOdd = pn % 2 === 1;
        var entry = innerPages[p];
        entry.pageNumber = pn;
        entry.totalPages = totalFrPages;
        entry.side = isOdd ? 'fronte' : 'retro';
        entry.sideLabel = (isOdd ? 'Fronte' : 'Retro') + ' · ' + entry.shortLabel;
        pages.push(entry);
      }
    }

    return pages;
  }

  /**
   * Groups generated pages into logical preview spreads.
   */
  function buildSpreads(pages, duplexMode) {
    if (!pages || pages.length === 0) return [];
    var spreads = [];

    if (duplexMode === 'libro') {
      spreads.push({
        spreadIndex: 0,
        label: 'Copertina (Pag. 1)',
        pages: [pages[0]]
      });

      for (var i = 1; i < pages.length - 1; i += 2) {
        var left = pages[i];
        var right = pages[i + 1];
        var list = right ? [left, right] : [left];
        var label;
        if (left.agendaType === 'giornaliera') {
          label =
            left.shortLabel +
            (right ? ' | ' + right.shortLabel : '') +
            ' (Pagg. ' +
            left.pageNumber +
            '–' +
            (right ? right.pageNumber : left.pageNumber) +
            ')';
        } else {
          var wNum = left.week ? left.week.isoWeek : '';
          var rLabel = left.week ? left.week.rangeLabel : '';
          label =
            'Sett. ' +
            wNum +
            ' · ' +
            rLabel +
            ' (Pagg. ' +
            left.pageNumber +
            '–' +
            (right ? right.pageNumber : left.pageNumber) +
            ')';
        }
        spreads.push({
          spreadIndex: spreads.length,
          label: label,
          pages: list
        });
      }

      if (pages.length > 1) {
        var last = pages[pages.length - 1];
        spreads.push({
          spreadIndex: spreads.length,
          label: 'Note finali (Pag. ' + last.pageNumber + ')',
          pages: [last]
        });
      }
    } else {
      for (var k = 0; k < pages.length; k += 2) {
        var front = pages[k];
        var back = pages[k + 1];
        var sheetNum = Math.floor(k / 2) + 1;
        var spLabel;
        if (front.agendaType === 'giornaliera') {
          spLabel =
            'Foglio ' +
            sheetNum +
            ' · ' +
            front.shortLabel +
            (back ? ' / ' + back.shortLabel : '');
        } else {
          var wLabel = front.week
            ? 'Sett. ' + front.week.isoWeek + ' · ' + front.week.rangeLabel
            : '';
          spLabel = 'Foglio ' + sheetNum + ' · ' + wLabel;
        }
        spreads.push({
          spreadIndex: spreads.length,
          label: spLabel,
          pages: back ? [front, back] : [front]
        });
      }
    }

    return spreads;
  }

  /**
   * Computes start/end ISO date strings for UI quick-select presets.
   */
  function computePresetRange(presetId, referenceDate) {
    var ref =
      referenceDate instanceof Date
        ? new Date(
            referenceDate.getFullYear(),
            referenceDate.getMonth(),
            referenceDate.getDate(),
            12,
            0,
            0,
            0
          )
        : (function () {
            var now = new Date();
            return new Date(
              now.getFullYear(),
              now.getMonth(),
              now.getDate(),
              12,
              0,
              0,
              0
            );
          })();

    var year = ref.getFullYear();
    var month = ref.getMonth();
    var dow = ref.getDay();
    var currentMonday = dow === 0 ? addDays(ref, 1) : addDays(ref, -(dow - 1));

    var start;
    var end;

    switch (presetId) {
      case 'this-week':
        start = currentMonday;
        end = addDays(currentMonday, 5);
        break;

      case 'next-4-weeks':
        start = currentMonday;
        end = addDays(currentMonday, 26);
        break;

      case 'this-month':
        start = new Date(year, month, 1, 12, 0, 0, 0);
        end = new Date(year, month + 1, 0, 12, 0, 0, 0);
        break;

      case 'next-month':
        start = new Date(year, month + 1, 1, 12, 0, 0, 0);
        end = new Date(year, month + 2, 0, 12, 0, 0, 0);
        break;

      case 'quarter':
        start = new Date(year, month, 1, 12, 0, 0, 0);
        end = new Date(year, month + 3, 0, 12, 0, 0, 0);
        break;

      case 'semester':
        start = new Date(year, month, 1, 12, 0, 0, 0);
        end = new Date(year, month + 6, 0, 12, 0, 0, 0);
        break;

      case 'current-year':
        start = new Date(year, 0, 1, 12, 0, 0, 0);
        end = new Date(year, 11, 31, 12, 0, 0, 0);
        break;

      case 'next-year':
        start = new Date(year + 1, 0, 1, 12, 0, 0, 0);
        end = new Date(year + 1, 11, 31, 12, 0, 0, 0);
        break;

      default:
        start = currentMonday;
        end = addDays(currentMonday, 26);
        break;
    }

    return {
      startIso: formatIsoDate(start),
      endIso: formatIsoDate(end)
    };
  }

  var api = {
    MONTHS_IT: MONTHS_IT,
    MONTHS_SHORT_IT: MONTHS_SHORT_IT,
    WEEKDAYS_IT: WEEKDAYS_IT,
    AGENDA_TYPES: AGENDA_TYPES,
    MAX_WEEKS: MAX_WEEKS,
    getAgendaTypeInfo: getAgendaTypeInfo,
    parseLocalDate: parseLocalDate,
    formatIsoDate: formatIsoDate,
    formatItalianDateShort: formatItalianDateShort,
    getISOWeek: getISOWeek,
    formatHeaderMonthLabel: formatHeaderMonthLabel,
    alignPeriodToWeeks: alignPeriodToWeeks,
    buildDocumentPages: buildDocumentPages,
    buildSpreads: buildSpreads,
    computePresetRange: computePresetRange
  };

  root.AgendaApp = root.AgendaApp || {};
  root.AgendaApp.calendar = api;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
