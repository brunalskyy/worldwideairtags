/* WorldwideAirtags email updates
   Lives in a private Google Sheet. Nobody's email ever goes on the website.
   Run "setup" once, then Deploy > New deployment > Web app. */

const SITE = 'https://worldwideairtags.com/';
const REPLY_TO = 'hello@worldwideairtags.com';
const NAME = 'WorldwideAirtags';
const CONFIRMS_PER_DAY = 40;   // stops someone spamming the form and using up the daily email limit
const KEEP_BACK = 10;          // emails left spare each day
const COLS = ['email', 'status', 'trackers', 'level', 'token', 'newTrackers', 'newLevel', 'confirmToken', 'askedAt', 'confirmedAt'];

/* ---------- run this once ---------- */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  PropertiesService.getScriptProperties().setProperty('SHEET', ss.getId());
  sheet_('People', COLS);
  sheet_('Queue', ['email', 'token', 'updates', 'tries']);
  // everything already on the site counts as old, so nobody gets emailed about it
  saveSeen_(getUpdates_().map(u => u.key));
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('checkForUpdates').timeBased().everyMinutes(15).create();
  Logger.log('All set. Emails left today: ' + MailApp.getRemainingDailyQuota());
}

/* ---------- the website talks to this ---------- */
function doGet() { return reply_({ ok: true }); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    const q = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (q.do === 'signup') return reply_(signup_(q));
    if (q.do === 'confirm') return reply_(confirm_(q));
    if (q.do === 'unsubscribe') return reply_(unsubscribe_(q));
    return reply_({ ok: false, why: 'unknown' });
  } catch (err) {
    console.error(err);
    return reply_({ ok: false, why: 'error' });
  } finally { lock.releaseLock(); }
}

function signup_(q) {
  if (q.website) return { ok: true };                       // hidden box that only bots fill in
  const email = String(q.email || '').trim().toLowerCase();
  if (email.length > 200 || !/^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(email)) return { ok: false, why: 'email' };
  const level = q.level === 'major' ? 'major' : 'all';
  let trackers = 'all';
  if (q.trackers !== 'all') {
    const ids = (Array.isArray(q.trackers) ? q.trackers : []).map(String).filter(x => /^[A-Z]+-[A-Z0-9]{1,8}$/.test(x)).slice(0, 50);
    if (!ids.length) return { ok: false, why: 'trackers' };
    trackers = ids.join(',');
  }
  const sh = sheet_('People', COLS), rows = read_(sh), now = Date.now();
  // forget people who never pressed confirm
  rows.filter(r => r.status === 'waiting' && now - r.askedAt > 3 * 864e5).reverse().forEach(r => sh.deleteRow(r.row));
  const old = read_(sh).find(r => r.email === email);
  if (old && old.askedAt && now - old.askedAt < 10 * 6e4) return { ok: true };   // already asked a few minutes ago
  if (!canConfirm_()) return { ok: false, why: 'busy' };
  const ct = token_();
  const r = old || { email: email, status: 'waiting', trackers: '', level: '', token: token_(), confirmedAt: '' };
  Object.assign(r, { newTrackers: trackers, newLevel: level, confirmToken: ct, askedAt: now });
  const vals = COLS.map(c => r[c]);
  if (old) sh.getRange(old.row, 1, 1, COLS.length).setValues([vals]); else sh.appendRow(vals);
  const link = SITE + 'updates.html#confirm=' + ct;
  send_(email, 'Confirm your tracker updates',
    '<h1 style="font-size:24px;margin:0 0 12px">One tap and you\'re in</h1>' +
    '<p>You asked for <b>' + (level === 'major' ? 'the big updates' : 'every update') + '</b> from <b>' + esc_(trackers === 'all' ? 'all trackers' : '#' + trackers.replace(/,/g, ', #')) + '</b>.</p>' +
    button_(link, 'Confirm my email') +
    '<p style="color:#777">Wasn\'t you? Just ignore this and you won\'t hear from me again.</p>',
    'Confirm your tracker updates: ' + link + '\n\nWasn\'t you? Just ignore this email.');
  return { ok: true };
}

function confirm_(q) {
  const t = String(q.token || ''), sh = sheet_('People', COLS);
  const r = t.length > 30 && read_(sh).find(x => x.confirmToken === t);
  if (!r || Date.now() - r.askedAt > 3 * 864e5) return { ok: false, why: 'link' };
  Object.assign(r, { status: 'on', trackers: r.newTrackers, level: r.newLevel, newTrackers: '', newLevel: '', confirmToken: '', askedAt: '', confirmedAt: new Date().toISOString() });
  sh.getRange(r.row, 1, 1, COLS.length).setValues([COLS.map(c => r[c])]);
  return { ok: true, trackers: r.trackers, level: r.level };
}

function unsubscribe_(q) {
  const t = String(q.token || '');
  if (t.length <= 30) return { ok: false, why: 'link' };
  [['Queue', ['email', 'token', 'updates', 'tries']], ['People', COLS]].forEach(([n, c]) => {
    const sh = sheet_(n, c);
    read_(sh).filter(x => x.token === t).reverse().forEach(x => sh.deleteRow(x.row));
  });
  return { ok: true };                                        // same answer even if they were already gone
}

/* ---------- runs by itself every 15 minutes ---------- */
function checkForUpdates() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    const list = getUpdates_(), seen = getSeen_(), queue = sheet_('Queue', ['email', 'token', 'updates', 'tries']);
    const fresh = list.filter(u => !seen[u.key]);
    // old trips added later don't get emailed
    const send = fresh.filter(u => Date.now() - new Date(u.date).getTime() < 7 * 864e5);
    if (send.length) {
      const out = read_(sheet_('People', COLS)).filter(p => p.status === 'on').map(p => {
        const want = send.filter(u => (p.trackers === 'all' || p.trackers.split(',').includes(u.id)) && (p.level === 'all' || u.major));
        return want.length ? [p.email, p.token, want.map(u => u.key).join('\n'), 0] : null;
      }).filter(Boolean);
      if (out.length) queue.getRange(queue.getLastRow() + 1, 1, out.length, 4).setValues(out);
    }
    if (fresh.length) saveSeen_(list.map(u => u.key));
    sendQueue_(queue, list);
  } finally { lock.releaseLock(); }
}

function sendQueue_(queue, list) {
  const byKey = {}, stop = Date.now() + 4 * 6e4; list.forEach(u => byKey[u.key] = u);
  const done = [];
  for (const r of read_(queue)) {
    if (MailApp.getRemainingDailyQuota() <= KEEP_BACK || Date.now() > stop) break;   // the rest go out next time
    const us = r.updates.split('\n').map(k => byKey[k]).filter(Boolean);
    try {
      if (us.length) sendUpdate_(r.email, r.token, us);
      done.push(r.row);
    } catch (err) {
      console.error(err);
      if (Number(r.tries) >= 2) done.push(r.row); else queue.getRange(r.row, 4).setValue(Number(r.tries) + 1);
    }
  }
  done.reverse().forEach(row => queue.deleteRow(row));
}

function sendUpdate_(email, token, us) {
  const stop = SITE + 'updates.html#unsubscribe=' + token;
  const subject = us.length === 1 ? us[0].name + ' #' + us[0].id + ': ' + us[0].title : us.length + ' new tracker updates';
  const html = us.map(u =>
    '<div style="padding:0 0 26px"><p style="margin:0;color:#777;font-size:14px">#' + esc_(u.id) + ' &middot; ' + esc_(u.trip) + '</p>' +
    '<h1 style="font-size:24px;margin:4px 0 8px">' + esc_(u.title) + '</h1><p style="margin:0 0 14px">' + esc_(u.text) + '</p>' +
    (u.img ? '<img src="' + esc_(SITE + u.img) + '" alt="" width="260" style="display:block;width:260px;max-width:100%;border-radius:14px;margin:0 0 14px">' : '') +
    button_(SITE + 'trackers.html#' + u.id, 'See the full journey') + '</div>').join('');
  send_(email, subject,
    html + '<p style="border-top:1px solid #ddd;padding-top:16px;color:#777;font-size:13px">You\'re getting this because you signed up at worldwideairtags.com. ' +
    '<a href="' + SITE + '#updates" style="color:#777">Change what you get</a> or <a href="' + stop + '" style="color:#777">unsubscribe</a>.</p>',
    us.map(u => '#' + u.id + ' ' + u.trip + '\n' + u.title + '\n' + u.text + '\n' + SITE + 'trackers.html#' + u.id).join('\n\n') + '\n\nUnsubscribe: ' + stop);
}

/* ---------- small helpers ---------- */
function send_(to, subject, html, text) {
  MailApp.sendEmail({ to: to, subject: subject, body: text, name: NAME, replyTo: REPLY_TO,
    htmlBody: '<div style="max-width:560px;margin:0 auto;padding:24px 18px;font:16px/1.55 Arial,sans-serif;color:#15181c"><p style="font-weight:bold;margin:0 0 22px">WorldwideAirtags</p>' + html + '</div>' });
}
function button_(url, label) { return '<p style="margin:18px 0"><a href="' + esc_(url) + '" style="display:inline-block;background:#1f9d45;color:#fff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:10px">' + label + '</a></p>'; }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function token_() { return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); }
function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function getUpdates_() { return JSON.parse(UrlFetchApp.fetch(SITE + 'updates.json?t=' + Date.now()).getContentText()); }
function sheet_(name, head) {
  const ss = SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET'));
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); }
  return sh;
}
function read_(sh) {
  const v = sh.getDataRange().getValues(), h = v.shift();
  return v.map((r, i) => { const o = { row: i + 2 }; h.forEach((k, j) => o[k] = r[j]); return o; }).filter(o => o.email);
}
function saveSeen_(keys) {
  const sh = sheet_('Seen', ['seen']), have = getSeen_(), add = keys.filter(k => !have[k]).map(k => [k]);
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, 1).setValues(add);
}
function getSeen_() { const o = {}; sheet_('Seen', ['seen']).getDataRange().getValues().slice(1).forEach(r => o[r[0]] = true); return o; }
function canConfirm_() {
  const p = PropertiesService.getScriptProperties(), d = Utilities.formatDate(new Date(), 'Europe/London', 'yyyy-MM-dd');
  const [day, n] = (p.getProperty('CONFIRMS') || '').split('|'), used = day === d ? Number(n) : 0;
  if (used >= CONFIRMS_PER_DAY || MailApp.getRemainingDailyQuota() <= 1) return false;
  p.setProperty('CONFIRMS', d + '|' + (used + 1)); return true;
}
