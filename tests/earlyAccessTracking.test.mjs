import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

import {
  ATTRIBUTION_TTL_MS,
  resolveFirstTouchAttribution,
  trackUniqueEarlyAccessVisit,
  trackUniqueEarlyAccessRegistration,
  normalizePlatform,
  detectReferrerSource,
} from "../src/lib/earlyAccessTracking.ts";

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(k, String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
  };
}

function createAppsScriptHarness() {
  const sheets = new Map();
  const cacheMap = new Map();

  function makeSheet(name) {
    const rows = [];
    return {
      name,
      getLastRow() {
        return rows.length;
      },
      getLastColumn() {
        return rows[0] ? rows[0].length : 0;
      },
      appendRow(arr) {
        rows.push(
          arr.map((cell) =>
            typeof cell === "string" && /^\d{4}-\d{2}-\d{2}$/.test(cell)
              ? new Date(cell + "T00:00:00Z")
              : cell
          )
        );
      },
      setFrozenRows() {},
      getRange(row, col, numRows = 1, numCols = 1) {
        return {
          setFontWeight() {},
          getValues() {
            const out = [];
            for (let r = 0; r < numRows; r++) {
              const srcRow = rows[row - 1 + r] || [];
              const slice = [];
              for (let c = 0; c < numCols; c++) {
                slice.push(srcRow[col - 1 + c]);
              }
              out.push(slice);
            }
            return out;
          },
          setValue(val) {
            if (!rows[row - 1]) rows[row - 1] = [];
            rows[row - 1][col - 1] = val;
          },
          setValues(vals) {
            for (let r = 0; r < numRows; r++) {
              if (!rows[row - 1 + r]) rows[row - 1 + r] = [];
              for (let c = 0; c < numCols; c++) {
                rows[row - 1 + r][col - 1 + c] = vals[r][c];
              }
            }
          },
        };
      },
      _rows: rows,
    };
  }

  const ss = {
    getSpreadsheetTimeZone() {
      return "UTC";
    },
    getSheetByName(name) {
      return sheets.get(name) || null;
    },
    insertSheet(name) {
      const s = makeSheet(name);
      sheets.set(name, s);
      return s;
    },
  };

  const gsSource = fs.readFileSync(
    path.resolve(process.cwd(), "google-apps-script/NixoraMarketingAnalytics.gs"),
    "utf8"
  );

  const context = {
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    Utilities: {
      formatDate: (d) => new Date(d).toISOString().slice(0, 10),
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => cacheMap.get(k) ?? null,
        put: (k, v) => cacheMap.set(k, v),
      }),
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (txt) => ({
        setMimeType() {
          return txt;
        },
      }),
    },
  };

  vm.createContext(context);
  vm.runInContext(gsSource, context);

  return {
    sheets,
    sendToSheet(bodyString) {
      const res = context.doPost({ postData: { contents: bodyString } });
      return JSON.parse(res);
    },
    getTabRows(tabName) {
      const s = sheets.get(tabName);
      if (!s) return [];
      return s._rows.map((row) =>
        Array.from(row, (cell) => (cell instanceof Date ? cell.toISOString().slice(0, 10) : cell))
      );
    },
  };
}

function createConnectedFetch(harness, options = { shouldFail: false }) {
  const sentPayloads = [];
  const fetchImpl = async (_url, init) => {
    if (options.shouldFail) {
      throw new Error("Network failure");
    }
    const parsed = JSON.parse(init.body);
    sentPayloads.push(parsed);
    const response = harness.sendToSheet(init.body);
    return { ok: response.ok, response };
  };
  return { fetchImpl, sentPayloads };
}

test("Scenario A & B: First visit from LinkedIn, leaves, returns Direct next day and registers -> attributed to LinkedIn", async () => {
  const harness = createAppsScriptHarness();
  const { fetchImpl, sentPayloads } = createConnectedFetch(harness);
  const storage = createMemoryStorage();
  let cookieJar = "";
  const day1 = Date.UTC(2026, 11, 10, 10, 0, 0);
  const day2 = Date.UTC(2026, 11, 11, 14, 0, 0);

  // Scenario A: First visit via LinkedIn UTM link
  const visit1 = await trackUniqueEarlyAccessVisit({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "?utm_source=linkedin&utm_medium=social&utm_campaign=launch&utm_content=post_1",
    storage,
    cookieHeader: cookieJar,
    setCookie: (c) => {
      cookieJar = c.split(";")[0];
    },
    fetchImpl,
    now: day1,
  });

  assert.equal(visit1.tracked, true);
  assert.equal(visit1.payload.platform, "LinkedIn");
  assert.equal(visit1.payload.campaign, "launch");
  assert.equal(visit1.payload.contentId, "post_1");

  // Scenario B: Next day returns directly (no UTMs, no referrer) and registers
  const visit2 = await trackUniqueEarlyAccessVisit({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "",
    referrer: "",
    storage,
    cookieHeader: cookieJar,
    fetchImpl,
    now: day2,
  });
  assert.equal(visit2.tracked, true);
  assert.equal(visit2.payload.platform, "LinkedIn");

  const reg = await trackUniqueEarlyAccessRegistration({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "",
    referrer: "",
    storage,
    cookieHeader: cookieJar,
    fetchImpl,
    now: day2,
  });
  assert.equal(reg.tracked, true);
  assert.equal(reg.payload.platform, "LinkedIn");
  assert.equal(reg.payload.campaign, "launch");
  assert.equal(reg.payload.contentId, "post_1");

  // Verify Google Sheets tabs
  const regRows = harness.getTabRows("Early-Access Registrations");
  assert.equal(regRows.length, 2); // header + 1 data row
  assert.deepEqual(regRows[1].slice(0, 6), ["2026-12-11", "LinkedIn", "social", "launch", "post_1", 1]);
  assert.match(regRows[1][6], /IST$/);

  const campaignRows = harness.getTabRows("Campaign Performance");
  assert.deepEqual(campaignRows[1], ["launch", "LinkedIn", 2, 1, "50.00%"]);

  const summaryRows = harness.getTabRows("Daily Summary");
  assert.equal(summaryRows.length, 3); // header + day1 + day2
  assert.deepEqual(summaryRows[2].slice(0, 5), ["2026-12-11", 1, 1, "100.00%", "LinkedIn"]);
  assert.match(summaryRows[2][5], /IST$/);

  // Verify zero PII in any sent payload
  for (const p of sentPayloads) {
    assert.equal("name" in p, false);
    assert.equal("email" in p, false);
  }
});

test("Scenario C: Reddit first touch, later LinkedIn visit -> registration attributed to Reddit", async () => {
  const harness = createAppsScriptHarness();
  const { fetchImpl } = createConnectedFetch(harness);
  const storage = createMemoryStorage();
  const t1 = Date.UTC(2026, 11, 10, 9, 0, 0);
  const t2 = Date.UTC(2026, 11, 10, 15, 0, 0);

  await trackUniqueEarlyAccessVisit({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "?utm_source=reddit&utm_medium=community&utm_campaign=launch&utm_content=r_sideproject",
    storage,
    fetchImpl,
    now: t1,
  });

  // Later visit via LinkedIn link must NOT overwrite Reddit
  const attrAfterLinkedIn = resolveFirstTouchAttribution({
    search: "?utm_source=linkedin&utm_medium=social&utm_campaign=retarget&utm_content=li_post",
    storage,
    now: t2,
  });
  assert.equal(attrAfterLinkedIn.platform, "Reddit");
  assert.equal(attrAfterLinkedIn.contentId, "r_sideproject");

  const reg = await trackUniqueEarlyAccessRegistration({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "?utm_source=linkedin&utm_medium=social&utm_campaign=retarget&utm_content=li_post",
    storage,
    fetchImpl,
    now: t2,
  });
  assert.equal(reg.payload.platform, "Reddit");
  assert.equal(reg.payload.campaign, "launch");
  assert.equal(reg.payload.contentId, "r_sideproject");
});

test("Scenario D: Direct first visit -> classified as Direct", async () => {
  const harness = createAppsScriptHarness();
  const { fetchImpl } = createConnectedFetch(harness);
  const storage = createMemoryStorage();
  const now = Date.UTC(2026, 11, 11, 12, 0, 0);

  const visit = await trackUniqueEarlyAccessVisit({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "",
    referrer: "",
    storage,
    fetchImpl,
    now,
  });
  assert.equal(visit.payload.platform, "Direct");

  const reg = await trackUniqueEarlyAccessRegistration({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "",
    referrer: "",
    storage,
    fetchImpl,
    now,
  });
  assert.equal(reg.payload.platform, "Direct");

  const regRows = harness.getTabRows("Early-Access Registrations");
  assert.deepEqual(regRows[1].slice(0, 6), ["2026-12-11", "Direct", "direct", "(none)", "(none)", 1]);
  assert.match(regRows[1][6], /IST$/);
});

test("Scenario E: Failed form submission does not record any registration in Sheets", async () => {
  const harness = createAppsScriptHarness();
  const { fetchImpl } = createConnectedFetch(harness, { shouldFail: true });
  const storage = createMemoryStorage();
  const now = Date.UTC(2026, 11, 11, 12, 0, 0);

  // Only successful form submission calls trackUniqueEarlyAccessRegistration;
  // even if network fails during analytics dispatch, Sheets receives 0 rows.
  const res = await trackUniqueEarlyAccessRegistration({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "?utm_source=x",
    storage,
    fetchImpl,
    now,
  });
  assert.equal(res.tracked, false);
  assert.equal(harness.getTabRows("Early-Access Registrations").length, 0);
});

test("Scenario F: Duplicate visits on same day and duplicate registrations are deduplicated (client + server)", async () => {
  const harness = createAppsScriptHarness();
  const { fetchImpl } = createConnectedFetch(harness);
  const storage = createMemoryStorage();
  const now = Date.UTC(2026, 11, 11, 12, 0, 0);

  const v1 = await trackUniqueEarlyAccessVisit({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "?utm_source=hackernews&utm_medium=community&utm_campaign=showhn",
    storage,
    fetchImpl,
    now,
  });
  const v2 = await trackUniqueEarlyAccessVisit({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "?utm_source=hackernews&utm_medium=community&utm_campaign=showhn",
    storage,
    fetchImpl,
    now: now + 60_000,
  });
  assert.equal(v1.tracked, true);
  assert.equal(v2.deduplicated, true);
  assert.equal(v2.tracked, false);

  // Server-side idempotency: replaying exact same payload is ignored
  const replay = harness.sendToSheet(JSON.stringify(v1.payload));
  assert.equal(replay.ok, true);
  assert.equal(replay.deduplicated, true);

  const trafficRows = harness.getTabRows("Daily Traffic");
  assert.deepEqual(trafficRows[1].slice(0, 6), ["2026-12-11", "Hacker News", "community", "showhn", "(none)", 1]);
  assert.match(trafficRows[1][6], /IST$/);

  const r1 = await trackUniqueEarlyAccessRegistration({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "",
    storage,
    fetchImpl,
    now,
  });
  const r2 = await trackUniqueEarlyAccessRegistration({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "",
    storage,
    fetchImpl,
    now,
  });
  assert.equal(r1.tracked, true);
  assert.equal(r2.deduplicated, true);
  assert.equal(harness.getTabRows("Early-Access Registrations")[1][5], 1);
});

test("Scenario G: Retention expiry after 90 days allows a new first-touch source", () => {
  const storage = createMemoryStorage();
  const t0 = Date.UTC(2026, 8, 1, 10, 0, 0);
  const after90Days = t0 + ATTRIBUTION_TTL_MS + 1000;

  const initial = resolveFirstTouchAttribution({
    search: "?utm_source=linkedin&utm_campaign=old",
    storage,
    now: t0,
  });
  assert.equal(initial.platform, "LinkedIn");

  const next = resolveFirstTouchAttribution({
    search: "?utm_source=indiehackers&utm_campaign=new_wave",
    storage,
    now: after90Days,
  });
  assert.equal(next.platform, "Indie Hackers");
  assert.equal(next.campaign, "new_wave");
});

test("Platform normalization, referrer detection, PII rejection, and A/B testing tab", async () => {
  assert.equal(normalizePlatform("x").platform, "X (Twitter)");
  assert.equal(normalizePlatform("twitter").platform, "X (Twitter)");
  assert.equal(normalizePlatform("hn").platform, "Hacker News");
  assert.equal(normalizePlatform("ih").platform, "Indie Hackers");
  assert.equal(normalizePlatform("whatsapp").platform, "WhatsApp");
  assert.equal(normalizePlatform("newsletter_xyz").platform, "newsletter_xyz");

  assert.equal(detectReferrerSource("https://t.co/abc")?.platform, "X (Twitter)");
  assert.equal(detectReferrerSource("https://news.ycombinator.com/item?id=1")?.platform, "Hacker News");
  assert.equal(detectReferrerSource("https://substack.com/@nixora")?.platform, "substack.com");

  const uaStorage = createMemoryStorage();
  const uaAttr = resolveFirstTouchAttribution({
    search: "",
    referrer: "",
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Mobile/15E148 [LinkedInApp]",
    storage: uaStorage,
  });
  assert.equal(uaAttr.platform, "LinkedIn");
  assert.equal(uaAttr.medium, "social");

  const harness = createAppsScriptHarness();
  const piiAttempt = harness.sendToSheet(
    JSON.stringify({
      eventType: "registration",
      eventId: "evil_1",
      date: "2026-12-11",
      platform: "LinkedIn",
      email: "user@example.com",
    })
  );
  assert.equal(piiAttempt.ok, false);
  assert.match(piiAttempt.error, /PII/);

  const { fetchImpl } = createConnectedFetch(harness);
  const storage = createMemoryStorage();
  const now = Date.UTC(2026, 11, 11, 12, 0, 0);

  await trackUniqueEarlyAccessVisit({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "?utm_source=x&ab_exp=hero_copy&ab_var=variant_b",
    storage,
    fetchImpl,
    now,
  });
  await trackUniqueEarlyAccessRegistration({
    endpoint: "https://script.google.com/macros/s/test/exec",
    search: "?ab_exp=hero_copy&ab_var=variant_b",
    storage,
    fetchImpl,
    now,
  });

  const abRows = harness.getTabRows("A/B Testing");
  assert.deepEqual(abRows[1], ["hero_copy", "variant_b", 1, 1, "100.00%"]);
});
