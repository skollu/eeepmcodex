const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const originalFetch = global.fetch;
const originalEnv = { ...process.env };
const originalError = console.error;
// Synthetic values only; never real secrets.
const SYNTH_SECRET = 'synthetic-shared-secret-0123456789abcdef';
const SYNTH_FP = 'synthetic-fingerprint-secret-0123456789ab';
const SCRIPT_ID = 'SYNTHETICSCRIPTID';
const SCRIPT_URL = 'https://script.google.com/macros/s/' + SCRIPT_ID + '/exec';
const SHEET_LINK = "https://docs.google.com/spreadsheets/d/SYNTHETIC_SHEET_IDENTIFIER_123456/edit";
const LEAD_ID = '12345678-1234-4123-8123-123456789abc';
let cache;
let logs;
let calls;

function load(relative) {
  if (cache[relative]) return cache[relative].exports;
  const mod = { exports: {} };
  cache[relative] = mod;
  const js = ts.transpileModule(fs.readFileSync(path.join(root, relative), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  new Function('require', 'module', 'exports', js)((name) => {
    if (name === 'server-only') return {};
    if (name === 'next/server') return { NextResponse: { json: (body, init) => new Response(JSON.stringify(body), init) } };
    if (name.startsWith('@/')) return load(name.slice(2) + '.ts');
    return require(name);
  }, mod, mod.exports);
  return mod.exports;
}
function reset(enabled = true) {
  cache = {};
  logs = [];
  calls = [];
  for (const key of Object.keys(process.env)) if (/^(LEAD_|LEADS_|GOOGLE_|RESEND_|SANITY_LEADS_)/.test(key)) delete process.env[key];
  if (enabled) process.env.LEAD_SUBMISSIONS_ENABLED = 'true';
  process.env.GOOGLE_LEADS_SCRIPT_URL = SCRIPT_URL;
  process.env.GOOGLE_LEADS_SHARED_SECRET = SYNTH_SECRET;
  process.env.LEAD_FINGERPRINT_SECRET = SYNTH_FP;
  console.error = (...args) => { logs.push(args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ')); };
  global.fetch = async () => { throw new Error('Unexpected network call'); };
}
function redirect(location) {
  return new Response(null, { status: 302, headers: { location } });
}
function content(body, status = 200) {
  return new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
}
// Each scripted step handles one fetch. Steps may inspect the request.
function script(steps) {
  let index = 0;
  global.fetch = async (input, init = {}) => {
    const step = steps[index++];
    calls.push({ url: String(input), method: init.method || 'GET' });
    assert.ok(step, 'unexpected extra request');
    return step(String(input), init);
  };
}
function decodeCommand(init) {
  const outer = JSON.parse(init.body);
  return { outer, inner: JSON.parse(outer.body) };
}
function okResult(result) {
  return [() => redirect('https://script.googleusercontent.com/macros/echo?user_content_key=SYNTH'), () => content({ ok: true, result })];
}
function form(kind, { omitted = [] } = {}) {
  const body = new FormData();
  const fields = { firstName: 'QA', lastName: 'TEST', ownerName: 'QA TEST', email: 'qa@example.com', phone: '202-555-0147', message: 'QA TEST ONLY', propertyAddress: 'QA TEST ONLY', propertyType: 'Other', currentPropertyStatus: 'Vacant', managementStartTimeframe: 'Just researching', consent: 'on' };
  Object.entries(fields).forEach(([key, value]) => { if (!omitted.includes(key)) body.set(key, value); });
  return new Request('https://example.com/api/' + kind, { method: 'POST', body });
}
function post(kind, options) {
  return load('app/api/' + kind + '/route.ts').POST(form(kind, options));
}
function assertLogsSafe(extra = []) {
  const text = logs.join('\n');
  for (const forbidden of [SYNTH_SECRET, SYNTH_FP, SCRIPT_ID, 'user_content_key', 'qa@example.com', 'QA TEST', '202-555-0147', 'signature', ...extra]) {
    assert.ok(!text.includes(forbidden), 'log leaked sensitive value');
  }
}

async function main() {
  // 1. Paused: APIs return 503 before reading the payload or calling Google.
  reset(false);
  for (const kind of ['contact', 'rental-estimate']) {
    const result = await load('app/api/' + kind + '/route.ts').POST({ formData() { throw new Error('Must not read form'); } });
    assert.equal(result.status, 503);
  }
  await assert.rejects(() => load('lib/lead-storage.ts').writePrivateLead({ source: 'contact' }), /paused/);
  assert.equal(calls.length, 0);

  // 2. Signed request, allowed redirect, acknowledged storage; notification only carries the reference ID.
  reset();
  let signed;
  script([
    (url, init) => { assert.equal(url, SCRIPT_URL); assert.equal(init.method, 'POST'); signed = decodeCommand(init); return redirect('https://script.googleusercontent.com/macros/echo?user_content_key=SYNTH'); },
    (url, init) => { assert.equal(init.method, 'GET'); assert.equal(init.body, undefined); return content({ ok: true, result: { allowed: true, remaining: 4 } }); },
    (url, init) => { const c = decodeCommand(init); assert.equal(c.inner.action, 'intake'); assert.match(c.inner.data.fingerprint, /^[a-f0-9]{64}$/); return redirect('https://script.googleusercontent.com/macros/echo?user_content_key=SYNTH'); },
    () => content({ ok: true, result: { stored: true, id: LEAD_ID, duplicate: false, notificationStatus: 'pending' } }),
    (url, init) => { assert.equal(decodeCommand(init).inner.action, 'claimNotification'); return redirect('https://script.googleusercontent.com/macros/echo?user_content_key=SYNTH'); },
    () => content({ ok: true, result: { token: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee' } }),
    (url, init) => {
      assert.equal(url, 'https://api.resend.com/emails');
      const mail = JSON.parse(init.body);
      assert.deepEqual(mail.to, 'team@eeepm.com');
      assert.equal(mail.subject, 'New EEE Contact Inquiry');
      assert.ok(mail.text.includes(SHEET_LINK));
      assert.ok(!mail.text.includes('usp=') && !mail.text.includes('#gid='));
      assert.ok(mail.text.includes(LEAD_ID));
      assert.ok(!mail.text.includes('qa@example.com') && !mail.text.includes('QA TEST'));
      return content({ id: 'resend-test-id' });
    },
    (url, init) => { const c = decodeCommand(init); assert.equal(c.inner.action, 'finishNotification'); assert.equal(c.inner.data.accepted, true); return redirect('https://script.googleusercontent.com/macros/echo?user_content_key=SYNTH'); },
    () => content({ ok: true, result: { recorded: true } })
  ]);
  process.env.RESEND_API_KEY = 'synthetic-resend';
  process.env.RESEND_FROM_EMAIL = 'EEE <noreply@example.com>';
  process.env.LEADS_SHEET_URL = SHEET_LINK + '?usp=sharing#gid=123';
  assert.equal(signed, undefined);
  let response = await post('contact');
  let json = await response.json();
  assert.equal(response.status, 200);
  assert.equal(json.ok, true);
  assert.equal(json.stored, true);
  assert.equal(json.notificationStatus, 'accepted');
  assert.equal(signed.inner.action, 'rateLimit');
  assert.match(signed.inner.data.key, /^[a-f0-9]{64}$/);
  const expected = crypto.createHmac('sha256', SYNTH_SECRET).update(signed.outer.sentAt + '\n' + signed.outer.body).digest('hex');
  assert.equal(signed.outer.signature, expected);
  assert.equal(calls.length, 9);

  // 3. Duplicate submissions are acknowledged by the sheet without a second notification.
  reset();
  script([
    ...okResult({ allowed: true, remaining: 4 }),
    ...okResult({ stored: true, id: LEAD_ID, duplicate: true, notificationStatus: 'accepted' })
  ]);
  response = await post('rental-estimate');
  json = await response.json();
  assert.equal(response.status, 200);
  assert.equal(json.notificationStatus, 'accepted');
  assert.equal(calls.length, 4);

  // A minimal rental request must reach storage without inventing answers.
  reset();
  const optionalFields = ['propertyType', 'currentPropertyStatus', 'managementStartTimeframe', 'message'];
  script([
    ...okResult({ allowed: true, remaining: 4 }),
    (url, init) => {
      const command = decodeCommand(init).inner;
      assert.equal(command.action, 'intake');
      for (const key of optionalFields.slice(0, 3)) assert.equal(command.data.payload[key], 'Not provided');
      assert.equal(command.data.payload.message, '');
      return redirect('https://script.googleusercontent.com/macros/echo?user_content_key=SYNTH');
    },
    () => content({ ok: true, result: { stored: true, id: LEAD_ID, duplicate: true, notificationStatus: 'accepted' } })
  ]);
  response = await post('rental-estimate', { omitted: optionalFields });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).stored, true);

  reset();
  script([...okResult({ allowed: true, remaining: 4 })]);
  response = await post('rental-estimate', { omitted: [...optionalFields, 'propertyAddress', 'consent'] });
  assert.equal(response.status, 400);
  assert.deepEqual((await response.json()).missing, ['propertyAddress']);
  assert.equal(calls.length, 2);

  reset();
  process.env.RESEND_API_KEY = 'synthetic-resend';
  process.env.RESEND_FROM_EMAIL = 'EEE <noreply@example.com>';
  process.env.LEADS_SHEET_URL = 'https://example.invalid/spreadsheets/d/SYNTHETIC_SHEET_IDENTIFIER_123456/edit';
  script([(url, init) => {
    const mail = JSON.parse(init.body);
    assert.equal(mail.subject, 'New EEE Rental Estimate Request');
    assert.ok(mail.text.includes(LEAD_ID) && mail.text.includes('saved link'));
    assert.ok(!mail.text.includes('example.invalid'));
    return content({ id: 'resend-test-id' });
  }]);
  assert.equal((await load('lib/email.ts').notifyTeam('rental-estimate', LEAD_ID)).accepted, true);

  // 4. Notification failure keeps the stored lead and reports a non-accepted status.
  reset();
  script([
    ...okResult({ allowed: true, remaining: 4 }),
    ...okResult({ stored: true, id: LEAD_ID, duplicate: false, notificationStatus: 'pending' }),
    ...okResult({ token: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee' }),
    ...okResult({ recorded: true })
  ]);
  response = await post('contact');
  json = await response.json();
  assert.equal(response.status, 200);
  assert.equal(json.stored, true);
  assert.equal(json.notificationStatus, 'failed');

  // 5. Rate limiter unavailable (Apps Script redirect to a sign-in host) => 503, safe diagnostics only.
  reset();
  script([() => redirect('https://accounts.google.com/ServiceLogin?continue=https://script.google.com/macros/s/' + SCRIPT_ID + '/exec')]);
  response = await post('contact');
  assert.equal(response.status, 503);
  assert.equal(calls.length, 1);
  let diag = logs.find((l) => l.startsWith('Google lead connector failed'));
  assert.ok(diag, 'missing diagnostic');
  assert.deepEqual(JSON.parse(diag.slice('Google lead connector failed '.length)), { action: 'rateLimit', reason: 'redirect_host_rejected', status: 302, redirectHost: 'accounts.google.com' });
  assertLogsSafe(['ServiceLogin']);

  // 6. Storage failure or missing acknowledgement => 503, never success.
  for (const bad of [() => content({ error: 'x' }, 500), () => content('<html>login</html>'), () => content({ ok: false }), () => content({ ok: true, result: { stored: true, id: 'bad', duplicate: false, notificationStatus: 'pending' } })]) {
    reset();
    script([...okResult({ allowed: true, remaining: 4 }), () => redirect('https://script.googleusercontent.com/macros/echo?user_content_key=SYNTH'), bad]);
    response = await post('rental-estimate');
    json = await response.json();
    assert.equal(response.status, 503);
    assert.notEqual(json.ok, true);
    assertLogsSafe();
  }

  // 7. Misconfiguration is reported with a fixed reason and never calls Google.
  for (const [mutate, reason] of [
    [() => { process.env.GOOGLE_LEADS_SCRIPT_URL = 'https://example.com/macros/s/' + SCRIPT_ID + '/exec?x=1'; }, 'config_url_rejected'],
    [() => { process.env.GOOGLE_LEADS_SHARED_SECRET = 'short'; }, 'config_secret_missing_or_short'],
    [() => { delete process.env.GOOGLE_LEADS_SCRIPT_URL; }, 'config_url_missing']
  ]) {
    reset();
    mutate();
    response = await post('contact');
    assert.equal(response.status, 503);
    assert.equal(calls.length, 0);
    diag = logs.find((l) => l.startsWith('Google lead connector failed'));
    assert.ok(diag);
    assert.equal(JSON.parse(diag.slice('Google lead connector failed '.length)).reason, reason);
    assertLogsSafe(['x=1']);
  }
  reset();
  process.env.LEAD_FINGERPRINT_SECRET = 'short';
  response = await post('contact');
  assert.equal(response.status, 503);
  assert.equal(calls.length, 0);

  // 8. Network failure logs only the error name.
  reset();
  global.fetch = async () => { const e = new Error('connect failed to ' + SCRIPT_URL); e.name = 'TypeError'; throw e; };
  response = await post('contact');
  assert.equal(response.status, 503);
  diag = logs.find((l) => l.startsWith('Google lead connector failed'));
  assert.deepEqual(JSON.parse(diag.slice('Google lead connector failed '.length)), { action: 'rateLimit', reason: 'network_error', errorName: 'TypeError' });
  assertLogsSafe();

  // 9. Rate limited => 429.
  reset();
  script(okResult({ allowed: false, remaining: 0 }));
  response = await post('contact');
  assert.equal(response.status, 429);

  console.log('PASS: paused APIs do not read payloads or call Google; signed Google Sheets requests follow only the googleusercontent redirect; storage precedes reference-only Resend notification; duplicates skip re-notification; limiter, storage, config and network failures return 503/429 without success; diagnostics log only action, reason, status, host and error name. All services mocked.');
}
main().finally(() => { global.fetch = originalFetch; process.env = originalEnv; console.error = originalError; }).catch((error) => { originalError(error && error.stack ? error.stack.replaceAll(SYNTH_SECRET, '[redacted]') : 'error'); originalError('FAIL: lead privacy regression test'); process.exitCode = 1; });
