/**
 * Nixora Marketing Analytics — Google Apps Script Web App
 *
 * Spreadsheet Name: Nixora Marketing Analytics
 * Tabs:
 *   1. Daily Traffic (Date, Platform, Medium, Campaign, Content ID, Visitors)
 *   2. Early-Access Registrations (Date, First-Touch Platform, Medium, Campaign, Content ID, Successful Registrations)
 *   3. Campaign Performance (Campaign, Platform, Total Visitors, Total Registrations, Conversion Rate)
 *   4. Daily Summary (Date, Total Visitors, Total Registrations, Overall Conversion Rate, Top Traffic Source)
 *   5. A/B Testing (Experiment ID, Variant, Visitors, Registrations, Conversion Rate)
 *
 * Privacy & Security:
 *   - Rejects any payload containing PII keys (name, email, phone, ip, address).
 *   - Stores only aggregated counts; never stores individual visitor profiles.
 *   - Deduplicates eventId via CacheService to prevent duplicate counts.
 */

var SHEET_TABS = {
  DAILY_TRAFFIC: {
    name: "Daily Traffic",
    headers: ["Date", "Platform", "Medium", "Campaign", "Content ID", "Visitors", "Last Updated (IST)"],
  },
  REGISTRATIONS: {
    name: "Early-Access Registrations",
    headers: ["Date", "First-Touch Platform", "Medium", "Campaign", "Content ID", "Successful Registrations", "Last Updated (IST)"],
  },
  CAMPAIGN_PERFORMANCE: {
    name: "Campaign Performance",
    headers: ["Campaign", "Platform", "Total Visitors", "Total Registrations", "Conversion Rate"],
  },
  DAILY_SUMMARY: {
    name: "Daily Summary",
    headers: ["Date", "Total Visitors", "Total Registrations", "Overall Conversion Rate", "Top Traffic Source", "Last Updated (IST)"],
  },
  AB_TESTING: {
    name: "A/B Testing",
    headers: ["Experiment ID", "Variant", "Visitors", "Registrations", "Conversion Rate"],
  },
};

var ALLOWED_PLATFORMS = {
  "LinkedIn": true,
  "X (Twitter)": true,
  "Reddit": true,
  "Hacker News": true,
  "Indie Hackers": true,
  "Direct": true,
  "Other / Unknown": true,
};

var PII_KEYS = ["name", "email", "phone", "ip", "ipaddress", "address"];

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEET_TABS).forEach(function (key) {
    ensureSheet_(ss, SHEET_TABS[key].name, SHEET_TABS[key].headers);
  });
}

function doGet() {
  return jsonResponse_({ ok: true, service: "Nixora Marketing Analytics" });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: "Empty request body" });
    }

    var raw = JSON.parse(e.postData.contents);
    var validated = validatePayload_(raw);
    if (!validated.valid) {
      return jsonResponse_({ ok: false, error: validated.error });
    }

    var event = validated.data;
    if (isDuplicateEvent_(event.eventId)) {
      return jsonResponse_({ ok: true, deduplicated: true });
    }

    var ss = SpreadsheetApp.getActiveSpreadsheet();
    processEvent_(ss, event);
    markEventProcessed_(event.eventId);

    return jsonResponse_({ ok: true, deduplicated: false });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function validatePayload_(raw) {
  if (!raw || typeof raw !== "object") {
    return { valid: false, error: "Invalid JSON object" };
  }

  var keys = Object.keys(raw);
  for (var i = 0; i < keys.length; i++) {
    if (PII_KEYS.indexOf(keys[i].toLowerCase()) !== -1) {
      return { valid: false, error: "PII fields are not permitted" };
    }
  }

  var eventType = String(raw.eventType || "");
  if (eventType !== "visitor" && eventType !== "registration") {
    return { valid: false, error: "Invalid eventType" };
  }

  var eventId = sanitize_(raw.eventId, "", 128);
  if (!eventId) {
    return { valid: false, error: "Missing eventId" };
  }

  var date = sanitize_(raw.date, "", 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { valid: false, error: "Invalid date format" };
  }

  var platform = sanitize_(raw.platform, "Direct", 40);

  var timeIst = sanitize_(
    raw.timeIst,
    Utilities.formatDate(new Date(), "Asia/Kolkata", "hh:mm a") + " IST",
    32
  );

  return {
    valid: true,
    data: {
      eventType: eventType,
      eventId: eventId,
      date: date,
      timeIst: timeIst,
      platform: platform,
      medium: sanitize_(raw.medium, "direct", 60),
      campaign: sanitize_(raw.campaign, "(none)", 100),
      contentId: sanitize_(raw.contentId, "(none)", 120),
      experimentId: sanitize_(raw.experimentId, "early_access_default", 60),
      variant: sanitize_(raw.variant, "control", 40),
    },
  };
}

function processEvent_(ss, event) {
  var isVisitor = event.eventType === "visitor";
  var tz = ss.getSpreadsheetTimeZone ? ss.getSpreadsheetTimeZone() : "UTC";

  var trafficSheet = ensureSheet_(ss, SHEET_TABS.DAILY_TRAFFIC.name, SHEET_TABS.DAILY_TRAFFIC.headers);
  var regSheet = ensureSheet_(ss, SHEET_TABS.REGISTRATIONS.name, SHEET_TABS.REGISTRATIONS.headers);
  var campaignSheet = ensureSheet_(ss, SHEET_TABS.CAMPAIGN_PERFORMANCE.name, SHEET_TABS.CAMPAIGN_PERFORMANCE.headers);
  var summarySheet = ensureSheet_(ss, SHEET_TABS.DAILY_SUMMARY.name, SHEET_TABS.DAILY_SUMMARY.headers);
  var abSheet = ensureSheet_(ss, SHEET_TABS.AB_TESTING.name, SHEET_TABS.AB_TESTING.headers);

  if (isVisitor) {
    incrementCounterRow_(
      trafficSheet,
      [event.date, event.platform, event.medium, event.campaign, event.contentId],
      5,
      1,
      event.timeIst,
      tz
    );
  } else {
    incrementCounterRow_(
      regSheet,
      [event.date, event.platform, event.medium, event.campaign, event.contentId],
      5,
      1,
      event.timeIst,
      tz
    );
  }

  updateRateRow_(
    campaignSheet,
    [event.campaign, event.platform],
    isVisitor ? 1 : 0,
    isVisitor ? 0 : 1,
    tz
  );

  var topSource = computeTopSourceForDate_(trafficSheet, event.date, tz);
  updateDailySummaryRow_(
    summarySheet,
    event.date,
    isVisitor ? 1 : 0,
    isVisitor ? 0 : 1,
    topSource,
    event.timeIst,
    tz
  );

  updateRateRow_(
    abSheet,
    [event.experimentId, event.variant],
    isVisitor ? 1 : 0,
    isVisitor ? 0 : 1,
    tz
  );
}

function ensureSheet_(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  } else if (sheet.getLastColumn && sheet.getLastColumn() < headers.length) {
    var existingCols = sheet.getLastColumn();
    for (var c = existingCols; c < headers.length; c++) {
      sheet.getRange(1, c + 1).setValue(headers[c]);
      sheet.getRange(1, c + 1).setFontWeight("bold");
    }
  }
  return sheet;
}

function normalizeCellKey_(val, tz) {
  if (Object.prototype.toString.call(val) === "[object Date]" && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz || "UTC", "yyyy-MM-dd");
  }
  return String(val);
}

function incrementCounterRow_(sheet, matchKeys, countColIdx, delta, timeIst, tz) {
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var values = sheet.getRange(2, 1, lastRow - 1, countColIdx + 1).getValues();
    for (var i = 0; i < values.length; i++) {
      var matched = true;
      for (var k = 0; k < matchKeys.length; k++) {
        if (normalizeCellKey_(values[i][k], tz) !== String(matchKeys[k])) {
          matched = false;
          break;
        }
      }
      if (matched) {
        var nextVal = (Number(values[i][countColIdx]) || 0) + delta;
        sheet.getRange(i + 2, countColIdx + 1, 1, 2).setValues([[nextVal, timeIst]]);
        return;
      }
    }
  }
  sheet.appendRow(matchKeys.concat([delta, timeIst]));
}

function updateRateRow_(sheet, matchKeys, visitorDelta, regDelta, tz) {
  var lastRow = sheet.getLastRow();
  var keyLen = matchKeys.length;
  if (lastRow > 1) {
    var values = sheet.getRange(2, 1, lastRow - 1, keyLen + 3).getValues();
    for (var i = 0; i < values.length; i++) {
      var matched = true;
      for (var k = 0; k < keyLen; k++) {
        if (normalizeCellKey_(values[i][k], tz) !== String(matchKeys[k])) {
          matched = false;
          break;
        }
      }
      if (matched) {
        var visitors = (Number(values[i][keyLen]) || 0) + visitorDelta;
        var regs = (Number(values[i][keyLen + 1]) || 0) + regDelta;
        var rate = formatRate_(regs, visitors);
        sheet.getRange(i + 2, keyLen + 1, 1, 3).setValues([[visitors, regs, rate]]);
        return;
      }
    }
  }
  var initialRate = formatRate_(regDelta, visitorDelta);
  sheet.appendRow(matchKeys.concat([visitorDelta, regDelta, initialRate]));
}

function updateDailySummaryRow_(sheet, date, visitorDelta, regDelta, topSource, timeIst, tz) {
  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var values = sheet.getRange(2, 1, lastRow - 1, 5).getValues();
    for (var i = 0; i < values.length; i++) {
      if (normalizeCellKey_(values[i][0], tz) === date) {
        var visitors = (Number(values[i][1]) || 0) + visitorDelta;
        var regs = (Number(values[i][2]) || 0) + regDelta;
        var rate = formatRate_(regs, visitors);
        var source = topSource || String(values[i][4] || "Direct");
        sheet.getRange(i + 2, 2, 1, 5).setValues([[visitors, regs, rate, source, timeIst]]);
        return;
      }
    }
  }
  var initialRate = formatRate_(regDelta, visitorDelta);
  sheet.appendRow([date, visitorDelta, regDelta, initialRate, topSource || "Direct", timeIst]);
}

function computeTopSourceForDate_(trafficSheet, date, tz) {
  var lastRow = trafficSheet.getLastRow();
  if (lastRow <= 1) return "Direct";
  var values = trafficSheet.getRange(2, 1, lastRow - 1, 6).getValues();
  var totals = {};
  for (var i = 0; i < values.length; i++) {
    if (normalizeCellKey_(values[i][0], tz) === date) {
      var platform = String(values[i][1] || "Direct");
      totals[platform] = (totals[platform] || 0) + (Number(values[i][5]) || 0);
    }
  }
  var topPlatform = "Direct";
  var topCount = -1;
  Object.keys(totals).forEach(function (platform) {
    if (totals[platform] > topCount) {
      topCount = totals[platform];
      topPlatform = platform;
    }
  });
  return topPlatform;
}

function formatRate_(regs, visitors) {
  if (!visitors || visitors <= 0) return "0.00%";
  return ((regs / visitors) * 100).toFixed(2) + "%";
}

function sanitize_(val, fallback, maxLen) {
  if (val === null || val === undefined) return fallback;
  var cleaned = String(val).trim().replace(/[\r\n\t]+/g, " ").slice(0, maxLen);
  return cleaned || fallback;
}

function isDuplicateEvent_(eventId) {
  var cache = CacheService.getScriptCache();
  return Boolean(cache.get("dedup_" + eventId));
}

function markEventProcessed_(eventId) {
  var cache = CacheService.getScriptCache();
  cache.put("dedup_" + eventId, "1", 21600);
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
