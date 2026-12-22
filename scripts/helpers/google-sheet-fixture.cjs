const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');

function createFixture() {
  const state = { now: Date.now(), rows: [], properties: new Map(), busy: false, held: false, failWrite: false, failFlush: false };
  state.properties.set('SPREADSHEET_ID', 'SYNTHETIC_PRIVATE_SHEET_123456');
  state.properties.set('SHARED_SECRET', 'synthetic-signing-secret-at-least-32-characters');
  state.properties.set('INTAKE_ENABLED', 'true');
  const props = {
    getProperty: key => state.properties.get(key) ?? null,
    setProperty: (key, value) => { state.properties.set(key, value); },
    deleteProperty: key => state.properties.delete(key),
    getProperties: () => Object.fromEntries(state.properties)
  };
  const sheet = {
    getLastRow: () => state.rows.length,
    getMaxColumns: () => 28, getMaxRows: () => 5000,
    setFrozenRows() {}, setColumnWidths() {}, setColumnWidth() {}, hideColumns() {},
    getRange(row, col, height = 1, width = 1) {
      const range = {
        getValues: () => Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => state.rows[row - 1 + y]?.[col - 1 + x] ?? '')),
        setValues(values) {
          if (state.failWrite) throw Error('SYNTHETIC_PRIVATE_GOOGLE_ERROR');
          values.forEach((cells, y) => { state.rows[row - 1 + y] ||= []; cells.forEach((v, x) => { state.rows[row - 1 + y][col - 1 + x] = v; }); });
          return range;
        }
      };
      for (const name of ['setNumberFormat', 'setBackground', 'setFontColor', 'setFontWeight', 'setDataValidation']) range[name] = () => range;
      return range;
    }
  };
  const book = { getSheetByName: () => sheet, insertSheet: () => sheet };
  const validation = { requireValueInList() { return this; }, setAllowInvalid() { return this; }, build() { return {}; } };
  class Clock extends Date { constructor(...args) { super(...(args.length ? args : [state.now])); } static now() { return state.now; } }
  const context = vm.createContext({
    Date: Clock,
    PropertiesService: { getScriptProperties: () => props },
    SpreadsheetApp: { openById: id => { if (id !== 'SYNTHETIC_PRIVATE_SHEET_123456') throw Error(); return book; }, flush: () => { if (state.failFlush) throw Error('SYNTHETIC_FLUSH_ERROR'); }, newDataValidation: () => validation },
    LockService: { getScriptLock: () => ({ tryLock: () => { if (state.busy || state.held) return false; state.held = true; return true; }, releaseLock: () => { state.held = false; } }) },
    Utilities: { Charset: { UTF_8: 'utf8' }, getUuid: crypto.randomUUID,
      computeHmacSha256Signature: (body, secret) => [...crypto.createHmac('sha256', secret).update(body).digest()].map(v => v > 127 ? v - 256 : v) },
    ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: value => ({ value, setMimeType() { return this; } }) }
  });
  vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../../google-apps-script/Code.gs'), 'utf8'), context);
  context.setupLeadSheet();
  function envelope(action, data, overrides = {}) {
    const sentAt = String(state.now), body = JSON.stringify({ action, data });
    const signature = crypto.createHmac('sha256', props.getProperty('SHARED_SECRET')).update(sentAt + '\n' + body).digest('hex');
    return { sentAt, body, signature, ...overrides };
  }
  function post(value) { return JSON.parse(context.doPost({ postData: { contents: JSON.stringify(value) } }).value); }
  return { state, context, envelope, post, command: (action, data) => post(envelope(action, data)), sheet };
}
module.exports = { createFixture };
