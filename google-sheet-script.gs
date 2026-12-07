// ================================================================
//  SAVE ANSWERS TO YOUR GOOGLE SHEET
//  Copy this whole file and paste it into your Google Sheet:
//  Extensions > Apps Script. The README walks you through it.
//
//  What it does: every time someone finishes your survey, it adds
//  one row to the first tab of this sheet. One column per question.
//  New questions get a new column by themselves.
//  It runs inside your own Google account. Nobody else sees the answers.
// ================================================================

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000); // two people finishing at the same second each get their own row
  try {
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    var body = JSON.parse(e.postData.contents);
    var answers = body.answers || {};

    var lastCol = sheet.getLastColumn();
    var headers = lastCol ? sheet.getRange(1, 1, 1, lastCol).getValues()[0] : [];
    if (!headers.length || headers[0] !== "submitted at") headers = ["submitted at"].concat(headers.filter(String));
    Object.keys(answers).forEach(function (q) {
      if (headers.indexOf(q) === -1) headers.push(q);
    });
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold");
    sheet.setFrozenRows(1);

    var row = headers.map(function (h) {
      if (h === "submitted at") return new Date();
      var v = answers[h];
      if (v === undefined || v === null) return "";
      if (Object.prototype.toString.call(v) === "[object Array]") v = v.join(", ");
      v = String(v);
      // An answer that starts with = + - or @ would run as a formula. Keep it as plain text.
      return /^[=+\-@]/.test(v) ? "'" + v : v;
    });
    sheet.appendRow(row);
    return reply({ ok: true });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

// Open your web app link in a browser to check it's connected.
function doGet() {
  return reply({ ok: true, message: "Connected. Survey answers will land in this sheet." });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
