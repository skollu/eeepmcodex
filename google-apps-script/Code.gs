// Private sheet connector. Deploy only after the owner reviews the setup guide.
const HEADERS = ['Reference ID', 'Submitted At', 'Lead Type', 'Owner Name', 'Email', 'Phone',
  'Property Address', 'Status', 'Internal Notes', 'Message', 'City', 'Property Type', 'Bedrooms',
  'Bathrooms', 'Property Status', 'Currently Rented', 'Monthly Rent', 'Start Timeframe', 'Reason',
  'Consent', 'Notification Status', 'Notification Attempts', 'Notification Error', 'Provider ID',
  'Notified At', '_Fingerprint', '_Lease Until', '_Claim Token'];
const STATUSES = ['New', 'Contacted', 'Qualified', 'Closed', 'Not Moving Forward'];
const FIELDS = ['ownerName', 'email', 'phone', 'propertyAddress', 'message', 'city', 'propertyType',
  'bedrooms', 'bathrooms', 'currentPropertyStatus', 'currentlyRented', 'currentMonthlyRent',
  'managementStartTimeframe', 'reason'];

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return json_({ ok: false }); }

function doPost(event) {
  let lock;
  try {
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty('SHARED_SECRET');
    const raw = event && event.postData && event.postData.contents;
    if (!secret || secret.length < 32 || !raw || raw.length > 65000) throw new Error();
    const envelope = JSON.parse(raw);
    if (typeof envelope.body !== 'string' || !/^\d{13}$/.test(envelope.sentAt) ||
      Math.abs(Date.now() - Number(envelope.sentAt)) > 300000 || !/^[a-f0-9]{64}$/.test(envelope.signature)) throw new Error();
    const expected = Utilities.computeHmacSha256Signature(envelope.sentAt + '\n' + envelope.body, secret, Utilities.Charset.UTF_8)
      .map(function (b) { return ('0' + ((b + 256) % 256).toString(16)).slice(-2); }).join('');
    let mismatch = 0;
    for (let i = 0; i < expected.length; i++) mismatch |= expected.charCodeAt(i) ^ envelope.signature.charCodeAt(i);
    if (mismatch || props.getProperty('INTAKE_ENABLED') !== 'true') throw new Error();
    const request = JSON.parse(envelope.body);
    const actions = ['rateLimit', 'intake', 'claimNotification', 'finishNotification'];
    if (!actions.includes(request.action) || !request.data || typeof request.data !== 'object' || Array.isArray(request.data)) throw new Error();
    lock = LockService.getScriptLock();
    if (!lock.tryLock(5000)) throw new Error();
    const result = dispatch_(request.action, request.data, props);
    // A failed flush/read-back never becomes a successful intake acknowledgement.
    SpreadsheetApp.flush();
    return json_({ ok: true, result: result });
  } catch (_error) {
    // No provider errors, payloads, addresses, keys or stack traces in logs/responses.
    return json_({ ok: false });
  } finally {
    if (lock) lock.releaseLock();
  }
}

function sheet_(props) {
  const id = props.getProperty('SPREADSHEET_ID');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id || '')) throw new Error();
  const sheet = SpreadsheetApp.openById(id).getSheetByName('Leads');
  if (!sheet || JSON.stringify(sheet.getRange(1, 1, 1, HEADERS.length).getValues()[0]) !== JSON.stringify(HEADERS)) throw new Error();
  if (sheet.getLastRow() > 5000) throw new Error();
  return sheet;
}

function safeText_(text) {
  // Treat visitor input as literal text, never a spreadsheet formula.
  return /^[\s\u0000-\u001f]*[=+\-@]|^[\t\r\n]/.test(text) ? "'" + text : text;
}

function find_(sheet, id) {
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id || '')) throw new Error();
  const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS.length).getValues() : [];
  const index = rows.findIndex(function (row) { return row[0] === id; });
  if (index < 0) throw new Error();
  return { row: rows[index], number: index + 2 };
}

function receipt_(row, duplicate) {
  return { stored: true, id: row[0], duplicate: duplicate, notificationStatus: row[20] };
}

function dispatch_(action, data, props) {
  const now = Date.now();
  if (action === 'rateLimit') {
    if (!/^[a-f0-9]{64}$/.test(data.key) || data.limit !== 5 || data.windowSeconds !== 60) throw new Error();
    const all = props.getProperties();
    let active = 0;
    Object.keys(all).filter(function (key) { return key.indexOf('rate:') === 0; }).forEach(function (key) {
      const counter = JSON.parse(all[key]);
      if (counter.until <= now) props.deleteProperty(key); else active++;
    });
    const key = 'rate:' + data.key;
    const saved = props.getProperty(key);
    if (!saved && active >= 1000) throw new Error();
    const current = saved ? JSON.parse(saved) : { count: 0, until: now + 60000 };
    if (!Number.isInteger(current.count) || current.count < 0 || !Number.isFinite(current.until)) throw new Error();
    current.count = Math.min(current.count + 1, 6);
    props.setProperty(key, JSON.stringify(current));
    if (props.getProperty(key) !== JSON.stringify(current)) throw new Error();
    return { allowed: current.count <= 5, remaining: Math.max(0, 5 - current.count) };
  }
  const sheet = sheet_(props);
  if (action === 'intake') {
    const payload = data.payload;
    if (!['contact', 'rental-estimate'].includes(data.source) || !/^[a-f0-9]{64}$/.test(data.fingerprint) ||
      !payload || typeof payload !== 'object' || Array.isArray(payload) || payload.consent !== true) throw new Error();
    if (Object.keys(payload).some(function (key) { return !FIELDS.includes(key) && key !== 'consent'; })) throw new Error();
    FIELDS.forEach(function (key) { if (payload[key] !== undefined && (typeof payload[key] !== 'string' || payload[key].length > 2000)) throw new Error(); });
    const required = data.source === 'contact' ? ['ownerName', 'email', 'phone', 'message']
      : ['ownerName', 'email', 'phone', 'propertyAddress', 'propertyType', 'currentPropertyStatus', 'managementStartTimeframe'];
    if (required.some(function (key) { return !payload[key] || !payload[key].trim(); }) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) throw new Error();
    const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, HEADERS.length).getValues() : [];
    const existing = rows.find(function (row) { return row[25] === data.fingerprint && row[2] === data.source && Date.parse(row[1]) >= now - 600000; });
    if (existing) return receipt_(existing, true);
    if (sheet.getLastRow() >= 5000) throw new Error();
    const text = function (key) { return safeText_(payload[key] || ''); };
    const row = [Utilities.getUuid(), new Date(now).toISOString(), data.source, text('ownerName'), text('email'),
      text('phone'), text('propertyAddress'), 'New', '', text('message'), text('city'), text('propertyType'),
      text('bedrooms'), text('bathrooms'), text('currentPropertyStatus'), text('currentlyRented'),
      text('currentMonthlyRent'), text('managementStartTimeframe'), text('reason'), true,
      'pending', 0, '', '', '', data.fingerprint, 0, ''];
    const target = sheet.getRange(sheet.getLastRow() + 1, 1, 1, HEADERS.length);
    target.setNumberFormat('@');
    target.setValues([row]);
    SpreadsheetApp.flush();
    const saved = target.getValues()[0];
    if (saved[0] !== row[0] || saved[25] !== data.fingerprint || saved[20] !== 'pending') throw new Error();
    return receipt_(saved, false);
  }
  const found = find_(sheet, data.id);
  const row = found.row;
  if (action === 'claimNotification') {
    if (!Number.isFinite(Date.parse(row[1])) || !Number.isInteger(Number(row[21])) || Number(row[21]) < 0 || !Number.isFinite(Number(row[26]))) throw new Error();
    // No automatic resend of uncertain messages beyond the provider's idempotency window.
    if (row[20] === 'accepted' || Number(row[21]) >= 5 || Number(row[26]) > now || now - Date.parse(row[1]) >= 86400000) return { token: null };
    const token = Utilities.getUuid();
    const meta = row.slice(20);
    meta[0] = 'sending'; meta[1] = Number(meta[1]) + 1; meta[6] = now + 300000; meta[7] = token;
    sheet.getRange(found.number, 21, 1, meta.length).setValues([meta]);
    SpreadsheetApp.flush();
    if (sheet.getRange(found.number, 28).getValues()[0][0] !== token) throw new Error();
    return { token: token };
  }
  if (action === 'finishNotification') {
    if (typeof data.accepted !== 'boolean' || typeof data.token !== 'string' ||
      (data.accepted ? typeof data.providerId !== 'string' || !/^[A-Za-z0-9_-]{1,200}$/.test(data.providerId)
        : !['provider_unavailable', 'provider_rejected', 'provider_unacknowledged'].includes(data.errorCode))) throw new Error();
    if (row[20] !== 'sending' || row[27] !== data.token) return { recorded: false };
    const meta = row.slice(20);
    meta[0] = data.accepted ? 'accepted' : 'failed'; meta[2] = data.accepted ? '' : data.errorCode;
    meta[3] = data.accepted ? data.providerId : ''; meta[4] = data.accepted ? new Date(now).toISOString() : '';
    meta[6] = 0; meta[7] = '';
    sheet.getRange(found.number, 21, 1, meta.length).setValues([meta]);
    SpreadsheetApp.flush();
    const check = sheet.getRange(found.number, 21, 1, 8).getValues()[0];
    return { recorded: check[0] === meta[0] && check[7] === '' };
  }
  throw new Error();
}

function setupLeadSheet() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('SPREADSHEET_ID');
  if (!/^[A-Za-z0-9_-]{20,}$/.test(id || '') || (props.getProperty('SHARED_SECRET') || '').length < 32) throw new Error('Configure private script properties first.');
  const book = SpreadsheetApp.openById(id);
  const sheet = book.getSheetByName('Leads') || book.insertSheet('Leads');
  if (sheet.getLastRow() !== 0) throw new Error('Leads tab is not empty. Setup will not overwrite it.');
  if (sheet.getMaxColumns() < HEADERS.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), HEADERS.length - sheet.getMaxColumns());
  if (sheet.getMaxRows() < 5000) sheet.insertRowsAfter(sheet.getMaxRows(), 5000 - sheet.getMaxRows());
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setBackground('#174b3a').setFontColor('#ffffff').setFontWeight('bold');
  sheet.setFrozenRows(1);
  sheet.setColumnWidths(1, HEADERS.length, 160);
  sheet.setColumnWidth(7, 260); sheet.setColumnWidth(9, 280); sheet.setColumnWidth(10, 300);
  sheet.getRange(2, 8, 4999, 1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build());
  sheet.hideColumns(26, 3);
  SpreadsheetApp.flush();
}
