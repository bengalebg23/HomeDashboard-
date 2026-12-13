/**
 * Home Dashboard — to-do feed for a home screen widget (KWGT)
 *
 * Reads the shared to-do list from the House Ledger Firebase database and
 * returns it as plain text, one item per line, so a KWGT widget can show it
 * with a single $wg(...)$ formula. Set up once at script.google.com:
 *   1. New project → paste this file in → save.
 *   2. Deploy → New deployment → type "Web app".
 *      Execute as: Me.   Who has access: Anyone.
 *   3. Authorise when asked (it only fetches the /todos data).
 *   4. Copy the Web app URL (ends in /exec) for the widget.
 *
 * Options you can add to the end of the URL:
 *   ?max=8          most items to show (default 8, at most 30)
 *   &count=1        returns just the number of open items, e.g. "5"
 *   &done=1         also lists ticked items, at the bottom with a ✓
 *
 * The /todos path is already publicly readable (that's what the dashboard
 * rule allows), so this needs no secret key. After editing, use
 * Deploy → Manage deployments → edit → New version, so the URL stays the same.
 */

const DB_URL = 'https://house-ledger-26622-default-rtdb.europe-west1.firebasedatabase.app';
const DEFAULT_MAX = 8;

function doGet(e) {
  const p = (e && e.parameter) || {};
  const max = Math.min(Math.max(Number(p.max) || DEFAULT_MAX, 1), 30);

  let todos;
  try {
    const res = UrlFetchApp.fetch(DB_URL + '/todos.json', { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return text_('Couldn’t load list (' + res.getResponseCode() + ')');
    todos = JSON.parse(res.getContentText()) || {};
  } catch (err) {
    return text_('Couldn’t load list');
  }

  const list = Object.keys(todos).map(id => todos[id]).filter(t => t && t.text);
  // Same order as the dashboard: open items newest first, then done items most recently ticked.
  const open = list.filter(t => !t.done).sort((a, b) => (b.created || 0) - (a.created || 0));
  const done = list.filter(t => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));

  if (p.count) return text_(String(open.length));

  const lines = open.map(t => '• ' + clean_(t.text));
  if (p.done) done.forEach(t => lines.push('✓ ' + clean_(t.text)));
  if (!lines.length) return text_('Nothing on the list 🎉');

  const shown = lines.slice(0, max);
  if (lines.length > max) shown.push('+ ' + (lines.length - max) + ' more');
  return text_(shown.join('\n'));
}

function clean_(s) {
  return String(s).replace(/\s+/g, ' ').trim();
}

function text_(s) {
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.TEXT);
}
