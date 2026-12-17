// Poosh sync. Upserts one row per session id (tab "Sheet1") and rewrites that
// session's per-set rows in tab "Sets". Safe to receive the same session many times.
var SHEET_NAME = 'Sheet1';
var SETS_SHEET_NAME = 'Sets';
var HEADERS = ['id', 'date', 'workout', 'duration', 'status', 'updatedAt', 'data', 'meta'];
var SET_HEADERS = ['sessionId', 'date', 'exercise', 'setNumber', 'weight', 'reps', 'rpe', 'isDropset'];

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Make sure the tab exists and row 1 is the header row (migrates old header-less sheets).
function ensureSheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
  } else if (String(sheet.getRange(1, 1).getValue()) !== headers[0]) {
    sheet.insertRowBefore(1);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return sheet;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var body = JSON.parse(e.postData.contents);
    var id = String(body.id);
    var sheet = ensureSheet_(SHEET_NAME, HEADERS);
    var row = [
      id, body.date, body.workout, body.duration,
      body.status || 'complete', body.updatedAt || new Date().getTime(),
      JSON.stringify(body.data || {}), JSON.stringify(body.meta || {})
    ];

    // Find existing row by id (column A).
    var last = sheet.getLastRow();
    var ids = last > 1 ? sheet.getRange(2, 1, last - 1, 1).getValues() : [];
    var target = 0;
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === id) { target = i + 2; break; }
    }
    // Don't let a stale, older snapshot overwrite a newer one.
    if (target) {
      var prev = Number(sheet.getRange(target, 6).getValue()) || 0;
      if (prev > (Number(row[5]) || 0)) return json_({ ok: true, stale: true });
      sheet.getRange(target, 1, 1, row.length).setValues([row]);
    } else {
      sheet.appendRow(row);
    }

    // Per-set rows: replace this session's rows.
    var setsSheet = ensureSheet_(SETS_SHEET_NAME, SET_HEADERS);
    var sLast = setsSheet.getLastRow();
    if (sLast > 1) {
      var sIds = setsSheet.getRange(2, 1, sLast - 1, 1).getValues();
      for (var r = sIds.length - 1; r >= 0; r--) {
        if (String(sIds[r][0]) === id) setsSheet.deleteRow(r + 2);
      }
    }
    var sets = body.status === 'abandoned' ? [] : (body.sets || []);
    if (sets.length) {
      var rows = sets.map(function (s) {
        return [id, body.date, s.exercise, s.setNumber, s.weight, s.reps, s.rpe, s.isDropset];
      });
      setsSheet.getRange(setsSheet.getLastRow() + 1, 1, rows.length, SET_HEADERS.length).setValues(rows);
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: err.message });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

function doGet() {
  try {
    var sheet = ensureSheet_(SHEET_NAME, HEADERS);
    var rows = sheet.getDataRange().getValues();
    var headers = rows[0];
    var sessions = rows.slice(1).map(function (row) {
      var obj = {};
      headers.forEach(function (h, i) { obj[h] = row[i]; });
      try { obj.data = JSON.parse(obj.data || '{}'); } catch (_) { obj.data = {}; }
      try { obj.meta = JSON.parse(obj.meta || '{}'); } catch (_) { obj.meta = {}; }
      return obj;
    });
    return json_({ ok: true, sessions: sessions });
  } catch (err) {
    return json_({ ok: false, error: err.message });
  }
}
