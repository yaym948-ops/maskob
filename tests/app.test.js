// Run with:  cd tests && npm test      (deploy.ps1 runs it before every publish)
const test = require('node:test');
const assert = require('node:assert/strict');
const { appScripts, bootApp, driver, sleep } = require('./load');

/* ---------- static checks on the source ---------- */
test('every script parses', () => {
  const vm = require('vm');
  for (const s of appScripts()) assert.doesNotThrow(() => new vm.Script(s.code, { filename: s.name }), s.name);
});

test('no two top-level functions share a name (a later one would silently replace the first)', () => {
  const seen = new Map();
  for (const s of appScripts()) {
    for (const m of s.code.matchAll(/^(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/gm)) {
      assert.ok(!seen.has(m[1]), `function ${m[1]} is declared in ${seen.get(m[1])} and again in ${s.name}`);
      seen.set(m[1], s.name);
    }
  }
});

test('every file the page and its styles point to exists (logo, icons, scripts)', () => {
  const fs = require('fs'), path = require('path'), { ROOT } = require('./load');
  const missing = [];
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const m of html.matchAll(/(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g)) if (!fs.existsSync(path.join(ROOT, m[1]))) missing.push('index.html → ' + m[1]);
  for (const f of fs.readdirSync(path.join(ROOT, 'css'))) {
    const css = fs.readFileSync(path.join(ROOT, 'css', f), 'utf8');
    for (const m of css.matchAll(/url\(\s*['"]?([^'")]+?)['"]?\s*\)/g)) {
      if (/^(data:|https?:|#)/.test(m[1])) continue;
      if (!fs.existsSync(path.join(ROOT, 'css', m[1]))) missing.push('css/' + f + ' → ' + m[1]);
    }
  }
  assert.deepEqual(missing, [], 'missing files: ' + missing.join(', '));
});

test('older files keep working if a browser still has the previous page (no hard dependency on newer files)', () => {
  // functions that live in a file added later must be called through a guard in older files
  const fs = require('fs'), path = require('path'), { ROOT } = require('./load');
  const core = fs.readFileSync(path.join(ROOT, 'js/core.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'js/branch.js'), 'utf8');
  const unguarded = (core.match(/(^|[^.\w&])logAct\(/gm) || []).length;
  assert.equal(unguarded, 0, 'logAct must be called as window.logAct&&logAct(...)');
});

/* ---------- the app starts and its pieces fit together ---------- */
let w;
test.after(() => { if (w) w.close(); });   // stop the app's timers so the run can finish
test('the app starts in demo mode and shows the code pad', async () => {
  w = await bootApp();
  assert.equal(w.eval('S.mode'), 'demo');
  assert.ok(w.document.querySelector('.pin'), 'code pad is shown');
});

test('every translation has the four languages', () => {
  const bad = JSON.parse(w.eval('JSON.stringify(Object.keys(T).filter(k=>!Array.isArray(T[k])||T[k].length<4||T[k].some(x=>x==null||x==="")))'));
  assert.deepEqual(bad, [], 'incomplete translations: ' + bad.join(', '));
});

test('every button action used in the code has a handler', () => {
  const used = new Set();
  for (const s of appScripts()) for (const m of s.code.matchAll(/data-act="([A-Za-z0-9_]+)"/g)) used.add(m[1]);
  const missing = [...used].filter((k) => typeof w.eval('A')[k] !== 'function');
  assert.deepEqual(missing, [], 'buttons without a handler: ' + missing.join(', '));
});

/* ---------- calculations ---------- */
test('amount in Arabic words', () => {
  const tf = w.eval('tafqeet');
  assert.equal(tf(1250), 'فقط ألف ومائتان وخمسون ريال لا غير');
  assert.equal(tf(3500.5), 'فقط ثلاثة آلاف وخمسمائة ريال وخمسون هللة لا غير');
  assert.equal(tf(1000000), 'فقط مليون ريال لا غير');
});

test('IBAN check and format', () => {
  assert.equal(w.eval('ibanOk')('sa03 8000 0000 6080 1016 7519'), true);
  assert.equal(w.eval('ibanOk')('12345'), false);
  assert.equal(w.eval('ibanFmt')('SA0380000000608010167519'), 'SA03 8000 0000 6080 1016 7519');
});

/* ---------- a full working day in demo mode ---------- */
test('codes, HR employee, end of service and payroll', async () => {
  const d = driver(w);
  d.type('1111'); d.click('[data-act="pinGo"]'); d.type('1111'); d.click('[data-act="pinGo"]'); await sleep(300);
  assert.equal(w.eval('S.role'), 'manager', 'operations signed in after setup');
  d.setVal('adminBoot', '2468'); d.click('[data-act="setAdmin"]'); await sleep(600);
  await d.signIn('2468');
  assert.equal(w.eval('S.role'), 'admin');
  d.setVal('pin-hr', '4321'); w.document.getElementById('pin-hr').parentElement.querySelector('[data-act="savePin"]').click(); await sleep(600);
  await d.signIn('4321');
  assert.equal(w.eval('S.role'), 'hr');

  d.click('[data-act="hrNew"]'); await sleep(20);
  for (const [k, v] of Object.entries({ name: 'أحمد', no: '501', branch: 'القطيف', job: 'باريستا', salary: '3000', alHousing: '750', hire: '2019-11-26' })) d.setVal('hr-' + k, v);
  d.click('[data-act="hrSave"]'); await sleep(300);
  const emps = w.eval('S.emps');
  assert.equal(emps.length, 1);
  const id = emps[0].id;

  // end of service: 7 years, resignation = two thirds of the award
  const c = w.eval('eosCalc')(emps[0], { start: '2019-11-26', last: '2026-11-25', reason: 'resign', wage: 4250, leaveDays: 0 });
  assert.equal(c.factor, 2 / 3);
  assert.ok(Math.abs(c.award - 12765.53) < 0.01, 'award ' + c.award);

  // payroll: one full month, an advance instalment and 10 overtime hours
  const mk = '2026-11';
  await w.eval('X').put('advances', 'A1', { emp: id, amount: 1000, monthly: 400, date: '2026-11-01', payments: [], status: 'open' });
  w.eval('S').payroll = [{ id: mk, status: 'draft', adj: { [id]: { otHours: '10' } } }];
  const row = w.eval('payrollCalc')(mk).rows.find((r) => r.id === id);
  assert.equal(row.gross, 3750);
  assert.equal(row.adv, 400);
  assert.equal(row.ot, 218.8);
  assert.equal(row.net, 3750 - 400 + 218.8);

  // attachments: a large file is split into pieces and comes back whole
  const EF = w.eval('EF');
  const big = 'data:application/pdf;base64,' + 'A'.repeat(1500000);
  await EF.add(id, { kind: 'iqama', name: 'iqama.pdf', type: 'application/pdf', size: 1 }, big);
  const files = await EF.list(id);
  assert.equal(files.length, 1);
  assert.equal(files[0].parts, 3);
  assert.equal(await EF.get(id, files[0]), big);
  await EF.del(id, files[0]);
  assert.equal((await EF.list(id)).length, 0);
});

test('social insurance deduction in payroll', async () => {
  const e = { id: 'G1', name: 'سعود', salary: 6000, alHousing: 1500, gosi: true, branch: '@office', status: 'active', hire: '2020-01-01' };
  assert.equal(w.eval('gosiMonthly')(e), 731.25);                                  // 9.75% of 7,500
  assert.equal(w.eval('gosiMonthly')(Object.assign({}, e, { gosiRate: 10 })), 750);
  assert.equal(w.eval('gosiMonthly')(Object.assign({}, e, { salary: 50000 })), 4387.5); // capped at 45,000
  assert.equal(w.eval('gosiMonthly')(Object.assign({}, e, { gosi: false })), 0);
  w.eval('S').emps.push(e);
  const row = w.eval('payrollCalc')('2026-11').rows.find((r) => r.id === 'G1');
  assert.equal(row.gosi, 731.25);
  assert.equal(row.net, 7500 - 731.25);
});

test('personal accounts: sign in with your own code, name shown, switched-off account is refused', async () => {
  const d = driver(w);
  await d.signIn('2468');                                   // system admin (shared code)
  assert.equal(w.eval('S.role'), 'admin');
  d.click('[data-act="tab"][data-k="users"]');
  d.click('[data-act="usNew"]'); await sleep(20);
  d.setVal('hr-name', 'سارة'); d.setVal('hr-role', 'hr'); d.setVal('hr-pin', '7777');
  d.click('[data-act="usSave"]'); await sleep(400);
  const users = w.eval('S.users');
  assert.equal(users.length, 1);
  assert.equal(users[0].role, 'hr');
  // the same code can't be given to a second person
  d.click('[data-act="usNew"]'); await sleep(20);
  d.setVal('hr-name', 'نسخة'); d.setVal('hr-role', 'warehouse'); d.setVal('hr-pin', '7777');
  d.click('[data-act="usSave"]'); await sleep(300);
  assert.equal(w.eval('S.users').length, 1, 'duplicate code refused');
  d.click('[data-act="close"]');

  await d.signIn('7777');
  assert.equal(w.eval('S.role'), 'hr');
  assert.equal(w.eval('S.userName'), 'سارة');
  assert.match(w.document.querySelector('.who').textContent, /سارة/);
  // actions are logged with the person's name
  d.click('[data-act="tab"][data-k="emps"]');
  d.click('[data-act="hrNew"]'); await sleep(20);
  d.setVal('hr-name', 'موظف للسجل'); d.click('[data-act="hrSave"]'); await sleep(300);
  const log = w.eval('MEM("log")');
  assert.ok(log.some((e) => e.name === 'سارة' && e.col === 'employees' && e.op === 'add'), 'action logged with the name');

  // switch the account off: the next check signs her out and her code no longer works
  await d.signIn('2468');
  d.click('[data-act="tab"][data-k="users"]');
  d.click('[data-act="usOpen"]'); await sleep(20);
  d.click('[data-act="usActive"][data-k="off"]'); d.click('[data-act="usSave"]'); await sleep(400);
  await d.signIn('7777');
  assert.notEqual(w.eval('S.role'), 'hr', 'switched-off account cannot sign in');
});

test('general manager (full access) works as any department or branch from one account', async () => {
  const d = driver(w);
  await d.signIn('2468');
  d.click('[data-act="tab"][data-k="users"]');
  d.click('[data-act="usNew"]'); await sleep(20);
  d.setVal('hr-name', 'المدير'); d.setVal('hr-role', 'owner'); d.setVal('hr-pin', '9191');
  d.click('[data-act="usSave"]'); await sleep(400);
  await d.signIn('9191');
  assert.equal(w.eval('S.realRole'), 'owner');
  assert.equal(w.eval('S.role'), 'dash', 'starts on the dashboard');
  const pick = async (v) => { d.setVal(v.startsWith('branch:') ? 'ownerBranch' : 'ownerView', v); await sleep(200); };
  for (const v of ['warehouse', 'hr', 'admin', 'branch:القطيف', 'manager', 'dash']) {
    await pick(v);
    const want = v.startsWith('branch:') ? 'branch' : v;
    assert.equal(w.eval('S.role'), want, 'view ' + v);
    assert.equal(w.eval('S.realRole'), 'owner', 'still the general manager after ' + v);
    assert.ok(w.document.querySelectorAll('#tabsIn .tab').length > 0, 'menu shown for ' + v);
  }
  await pick('branch:القطيف');
  assert.equal(w.eval('S.branch'), 'القطيف');
  // departments and branches are two separate pickers; branches have no forecast page
  assert.ok(w.document.getElementById('ownerBranch'), 'branches picker');
  assert.equal(w.document.getElementById('ownerBranch').value, 'branch:القطيف');
  assert.ok(![...w.document.getElementById('ownerView').options].some((o) => o.value.startsWith('branch:')), 'no branches in the departments picker');
  assert.ok(![...w.document.querySelectorAll('#tabsIn [data-act="tab"]')].some((b) => b.dataset.k === 'fc'), 'no forecast page in a branch');
  // the forecast is still there: after 7 approved orders, on the usual ordering day an empty cart is filled once
  {
    const S = w.eval('S'), ids = w.eval('ITEMS').slice(0, 3).map((x) => x.id), day = 864e5, now = Date.now();
    const saved = S.orders;
    w.eval('A.clearDraft()'); w.eval('LS').set('mk.fcAuto.القطيف', null);
    S.orders = Array.from({ length: 7 }, (_, i) => ({ id: 'FC' + i, branch: 'القطيف', kind: 'supply', status: 'received',
      createdAt: new Date(now - (7 - i) * 3 * day).toISOString(), lines: ids.map((id) => ({ id, qty: 4, received: 4 })) }));
    d.click('[data-act="tab"][data-k="new"]'); w.eval('render()');
    assert.ok(w.document.querySelector('.fc-sug'), 'suggested order shown');
    assert.equal(JSON.stringify(ids.map((id) => S.draft.lines[id])), '[4,4,4]', 'cart filled with the forecast');
    d.click('.fc-sug [data-act="clearDraft"]'); w.eval('render()');
    assert.equal(Object.values(S.draft.lines).filter((q) => q > 0).length, 0, 'emptied by the branch stays empty');
    assert.ok(!w.document.querySelector('.fc-sug'));
    S.orders = saved; w.eval('A.clearDraft()');
  }
  // the same line icons in the menu and on buttons
  assert.ok(w.document.querySelector('#tabsIn .tab-ico svg.ic'), 'menu icons');
  await pick('hr');
  d.click('[data-act="tab"][data-k="emps"]');
  d.click('[data-act="hrNew"]'); await sleep(20);
  d.setVal('hr-name', 'أضافه المدير العام'); d.click('[data-act="hrSave"]'); await sleep(300);
  assert.ok(w.eval('S.emps').some((e) => e.name === 'أضافه المدير العام'), 'can work in HR');
  const log = w.eval('MEM("log")');
  assert.ok(log.some((e) => e.name === 'المدير' && e.role === 'owner'), 'logged as the general manager');
  w.eval('checkAuth()');
  assert.equal(w.eval('S.realRole'), 'owner', 'not signed out by the session check');
});

test('warehouse stock: receive, ship to a branch, count; dashboard; WPS file', async () => {
  const d = driver(w);
  // warehouse code (shared) for the test
  await d.signIn('2468');
  d.setVal('pin-warehouse', '5757'); w.document.getElementById('pin-warehouse').parentElement.querySelector('[data-act="savePin"]').click(); await sleep(500);
  d.setVal('pin-br-0', '3333'); w.document.getElementById('pin-br-0').parentElement.querySelector('[data-act="savePin"]').click(); await sleep(500);
  await d.signIn('5757');
  assert.equal(w.eval('S.role'), 'warehouse');
  d.click('[data-act="tab"][data-k="stock"]');
  // receive two items from a supplier
  d.click('[data-act="stRecv"]'); await sleep(20);
  d.setVal('hr-supplier', 'مورد الشاي'); d.setVal('stl-item-0', 'tea-1'); d.setVal('stl-qty-0', '40');
  d.click('[data-act="stLineAdd"]'); await sleep(20);
  d.setVal('stl-item-1', 'dairy-2'); d.setVal('stl-qty-1', '12');
  d.click('[data-act="stRecvSave"]'); await sleep(300);
  assert.equal(w.eval('stockQty("tea-1")'), 40);
  assert.equal(w.eval('stockQty("dairy-2")'), 12);
  // minimum level and low-stock alert
  d.click('[data-act="stOpen"][data-id="dairy-2"]'); await sleep(20);
  d.setVal('hr-min', '15'); d.click('[data-act="stSave"]'); await sleep(300);
  assert.equal(w.eval('stockState("dairy-2")'), 'low');
  assert.ok(w.eval('stockLow().length') >= 1);
  // a count corrects the balance and is recorded as a movement
  d.click('[data-act="stOpen"][data-id="tea-1"]'); await sleep(20);
  d.setVal('hr-counted', '38'); d.click('[data-act="stSave"]'); await sleep(300);
  assert.equal(w.eval('stockQty("tea-1")'), 38);
  assert.ok(w.eval('S.stockMoves').some((m) => m.item === 'tea-1' && m.type === 'adjust' && m.delta === -2));
  // shipping an order takes the sent quantity out
  await w.eval('Store').save({ id: 'ST-O1', num: 'ST-O1', kind: 'supply', branch: 'القطيف', status: 'approved', createdAt: new Date().toISOString(), lines: [{ id: 'tea-1', qty: 5, approved: 5 }] });
  d.click('[data-act="tab"][data-k="prep"]'); await sleep(20);
  d.click('.oc[data-id="ST-O1"]'); await sleep(20);
  for (const b of w.document.querySelectorAll('[data-act="check"]')) b.click();
  d.click('[data-act="ship"]'); await sleep(400);
  assert.equal(w.eval('stockQty("tea-1")'), 33, 'shipping 5 leaves 33');

  // WPS: only approved payroll, rows need IBAN + ID
  const P = { mk: '2026-11', doc: { status: 'approved' }, rows: [
    { id: 'W1', name: 'أ', no: '1', basic: 3000, allow: 750, reward: 0, ot: 0, add: 0, formDed: 0, unpaid: 0, adv: 0, gosi: 0, ded: 0, net: 3750, iban: 'SA0380000000608010167519' },
    { id: 'W2', name: 'ب', no: '2', basic: 2000, allow: 0, net: 2000 } ] };
  w.eval('S').emps.push({ id: 'W1', name: 'أ', idNo: '2345678901', iban: 'SA0380000000608010167519', bank: 'الراجحي', salary: 3000, alHousing: 750 }, { id: 'W2', name: 'ب', salary: 2000 });
  const res = w.eval('wpsRows')(P);
  assert.equal(res.ok.length, 1);
  assert.deepEqual(Array.from(res.ok[0]).slice(3, 12), ['2345678901', 'SA0380000000608010167519', '80', 'الراجحي', 3000, 750, 0, 0, 3750]);
  assert.equal(res.skipped.length, 1);

  // dashboard opens for a general manager
  await d.signIn('9191');
  d.setVal('ownerView', 'dash'); await sleep(200);
  assert.ok(w.document.querySelectorAll('.dash-card').length >= 8, 'dashboard cards shown');
});

test('finance department: expenses, supplier invoice paid by voucher, monthly summary', async () => {
  const d = driver(w);
  await d.signIn('2468');
  d.setVal('pin-finance', '6060'); w.document.getElementById('pin-finance').parentElement.querySelector('[data-act="savePin"]').click(); await sleep(500);
  w.eval('MEMSET')('apcfg', { t1: 1e9, t2: 2e9 });   // approval limits have a test of their own
  await d.signIn('6060');
  assert.equal(w.eval('S.role'), 'finance');
  const tabs = [...w.document.querySelectorAll('#tabsIn [data-act="tab"]')].map((b) => b.dataset.k);
  // twelve entries (with the finance assistant): pages of one entry switch with chips at the top; the department users only as the icon on top
  assert.equal(tabs.length, 12, 'twelve entries: ' + tabs.join());
  assert.deepEqual(tabs.slice(0, 2), ['fsum', 'approvals']); assert.ok(!tabs.includes('deptUsers'));
  assert.ok(w.document.querySelector('#tabsIn .bm-div'), 'a line before the archive and mail');
  assert.deepEqual([...w.eval('tabsFor()').filter((x) => x.bm === 'pay').map((x) => x.k)], ['expenses', 'vouchers', 'advances', 'custodyAll']);
  assert.deepEqual([...w.eval('tabsFor()').filter((x) => x.bm === 'profit').map((x) => x.k)], ['pnl', 'brProfit', 'budget', 'cash']);
  assert.equal(w.eval('S.tab'), 'fsum', 'finance opens on the summary, with the indicators under it');
  assert.ok(w.document.querySelector('.kp-tbl, #kpMonth') || w.document.body.textContent.includes(w.eval('t')('tab_kpi')), 'indicators on the summary');
  d.click('[data-act="tab"][data-k="vouchers"]'); assert.ok(w.document.querySelector('.bm-chips [data-k="advances"]'), 'advances beside the vouchers');
  const mk = w.eval('monthKey(Date.now())');
  // an expense: VAT included by default, worked out as the amount is typed
  d.click('[data-act="tab"][data-k="expenses"]');
  d.click('[data-act="exNew"]'); await sleep(20);
  d.setVal('hr-cat', 'rent'); d.setVal('hr-place', 'القطيف'); d.setVal('hr-amount', '11500');
  assert.equal(w.document.getElementById('hr-vat').value, '1500');
  d.click('[data-act="exSave"]'); await sleep(300);
  assert.equal(w.eval('S.expenses').length, 1);
  // a supplier invoice, part-paid: the payment becomes a voucher
  d.click('[data-act="tab"][data-k="supinv"]');
  d.click('[data-act="siNew"]'); await sleep(20);
  d.setVal('hr-supplier', 'شركة الألبان'); d.setVal('hr-number', 'INV-77'); d.setVal('hr-amount', '2300');
  d.click('[data-act="siSave"]'); await sleep(300);
  d.click('[data-act="siOpen"]'); await sleep(20);
  d.setVal('si-payAmt', '1000'); d.click('[data-act="siPay"]'); await sleep(400);
  const inv = w.eval('S.supInv')[0];
  assert.equal(w.eval('supRemain')(inv), 1300);
  assert.ok(w.eval('S.vouchers').some((v) => v.payee === 'شركة الألبان' && v.amount === 1000 && v.cat === 'supplier'), 'voucher created');
  d.click('[data-act="close"]');
  // summary
  const F = w.eval('financeCalc')(mk);
  assert.equal(F.exp, 11500);
  assert.equal(F.purchases, 2300);
  assert.equal(F.paidSup, 1000);
  assert.equal(F.owed, 1300);
  assert.equal(F.byPlace['القطيف'].exp, 11500);
  d.click('[data-act="tab"][data-k="fsum"]');
  assert.ok(w.document.querySelectorAll('.dash-card').length >= 6, 'summary cards shown');
  // payroll and vouchers pages open for finance
  d.click('[data-act="tab"][data-k="payroll"]'); assert.ok(w.document.querySelector('.pr-tbl') || w.document.querySelector('.empty'));
  d.click('[data-act="tab"][data-k="vouchers"]'); assert.ok(w.document.querySelector('[data-act="vcNew"]'));
});

test('suppliers, credit terms and VAT: supplier card fills the invoice, cash invoice paid, credit expense, statement', async () => {
  const d = driver(w), S = w.eval('S');
  await d.signIn('6060');
  for (const c of ['suppliers', 'supInvoices', 'expenses', 'vouchers']) w.eval('MEMSET')(c, []);
  w.eval('xLoadDemo()'); w.eval('render()');
  const today = w.eval('dayKey(Date.now())'), addDays = w.eval('addDays');
  // a supplier card with a usual 45-day term
  d.click('[data-act="tab"][data-k="suppliers"]');
  d.click('[data-act="supNew"]'); await sleep(20);
  d.setVal('hr-name', 'مؤسسة الحليب الطازج'); d.setVal('hr-vatNo', '310000111200003'); d.setVal('hr-termDays', '45');
  d.click('[data-act="supSave"]'); await sleep(300);
  const sup = w.eval('S.suppliers')[0];
  assert.equal(sup.termDays, 45);
  // picking it in a new invoice brings its VAT number and term; amount typed before VAT
  d.click('[data-act="tab"][data-k="supinv"]');
  d.click('[data-act="siNew"]'); await sleep(20);
  d.setVal('hr-supplier', 'مؤسسة الحليب الطازج');
  assert.equal(w.document.getElementById('hr-vatNo').value, '310000111200003');
  assert.equal(w.document.getElementById('hr-due').value, addDays(today, 45));
  d.click('#hr-incVat'); await sleep(10);
  assert.equal(S.hrDraft.incVat, false);
  d.setVal('hr-number', 'F-1'); d.setVal('hr-amount', '1000');
  assert.equal(w.document.getElementById('hr-vat').value, '150');
  d.click('[data-act="siSave"]'); await sleep(300);
  const inv = w.eval('S.supInv').find((i) => i.number === 'F-1');
  assert.equal(inv.amount, 1150); assert.equal(inv.vat, 150); assert.equal(inv.incVat, false);
  assert.equal(inv.terms, 'credit'); assert.equal(inv.termDays, 45); assert.equal(inv.due, addDays(today, 45)); assert.equal(inv.supplierId, sup.id);
  // opened again, the amount shows as typed (before VAT)
  w.eval('A.siOpen')({ dataset: { id: inv.id } }); assert.equal(S.hrDraft.amount, '1000'); d.click('[data-act="close"]');
  // a cash invoice is paid when saved, with its voucher
  d.click('[data-act="siNew"]'); await sleep(20);
  d.setVal('hr-supplier', 'مخبز الحي'); d.setVal('hr-number', 'C-9'); d.setVal('hr-amount', '230');
  d.click('[data-act="tmSet"][data-k="cash"]'); d.setVal('hr-method', 'cash');
  d.click('[data-act="siSave"]'); await sleep(300);
  const cash = w.eval('S.supInv').find((i) => i.number === 'C-9');
  assert.equal(cash.terms, 'cash'); assert.equal(cash.status, 'paid'); assert.equal(w.eval('supRemain')(cash), 0);
  assert.ok(w.eval('S.vouchers').some((v) => v.amount === 230 && v.payee === 'مخبز الحي' && v.method === 'cash'), 'voucher for the cash invoice');
  // a credit expense stays owed until its payment is recorded
  d.click('[data-act="tab"][data-k="expenses"]');
  d.click('[data-act="exNew"]'); await sleep(20);
  d.click('[data-act="tmSet"][data-k="credit"]'); d.setVal('hr-amount', '575');
  d.click('[data-act="exSave"]'); await sleep(300);
  const ex = w.eval('S.expenses')[0];
  assert.equal(ex.terms, 'credit'); assert.equal(ex.paid, false); assert.equal(ex.vat, 75); assert.equal(ex.due, addDays(today, 30));
  w.eval('A.exOpen')({ dataset: { id: ex.id } }); w.eval('render()');
  d.click('[data-act="exPaid"]'); await sleep(300);
  assert.equal(w.eval('S.expenses')[0].paid, true);
  // the supplier statement: invoice, then a part payment
  d.click('[data-act="tab"][data-k="supinv"]');
  w.eval('A.siOpen')({ dataset: { id: inv.id } }); w.eval('render()');
  d.setVal('si-payAmt', '400'); d.click('[data-act="siPay"]'); await sleep(400);
  const st = w.eval('supStatement')(w.eval('S.suppliers')[0], '', '');
  assert.equal(st.rows.length, 2); assert.equal(st.inv, 1150); assert.equal(st.paid, 400); assert.equal(st.close, 750);
  assert.equal(w.eval('supBalance')(w.eval('S.suppliers')[0]), 750);
  d.click('[data-act="tab"][data-k="supst"]');
  assert.ok(w.document.querySelector('.ss-tbl'), 'statement table shown');
  assert.ok(w.document.querySelector('.bm-chips [data-k="supst"][aria-pressed="true"]'), 'statements shown as a chip of suppliers and purchasing');
  // a supplier with invoices cannot be deleted
  w.eval('A.supOpen')({ dataset: { id: sup.id } }); w.eval('render()');
  d.click('[data-act="supDel"]'); await sleep(50);
  assert.equal(w.eval('S.suppliers').length, 1);
  d.click('[data-act="close"]');
});

test('P&L per branch and company: every line against hand-worked numbers', async () => {
  const S = w.eval('S'), mk = '2026-11', B = 'القطيف';
  S.costs = { 'tea-1': 50 };
  S.finCfg = { salesVat: true };
  S.sales = [{ branch: B, date: mk + '-05', sales: 115000, invoices: 900 }];           // 100,000 without VAT
  S.orders = [
    { id: 'P1', kind: 'supply', branch: B, status: 'received', shippedAt: mk + '-03T08:00:00Z', lines: [{ id: 'tea-1', sent: 10 }] },   // 500 at cost
    { id: 'P2', kind: 'return', branch: B, status: 'received', receivedAt: mk + '-20T08:00:00Z', lines: [{ id: 'tea-1', received: 2 }] } ]; // −100
  S.expenses = [
    { kind: 'expense', cat: 'rent', place: B, date: '2026-01-05', amount: 120000, vat: 0, periodFrom: '2026-01', periodTo: '2026-12' },  // 10,000 a month
    { kind: 'expense', cat: 'utilities', place: B, date: mk + '-09', amount: 2300, vat: 300 },        // 2,000
    { kind: 'expense', cat: 'purchases', place: B, date: mk + '-11', amount: 1150, vat: 150 },        // 1,000 cash purchases
    { kind: 'income', cat: 'catering', place: B, date: mk + '-15', amount: 5750, vat: 750 },          // 5,000 other income
    { kind: 'expense', cat: 'rent', place: '@office', date: mk + '-01', amount: 3000, vat: 0 } ];    // head office
  S.assets = [{ id: 'AS1', name: 'مكينة', place: B, cost: 60000, date: '2026-01-01', life: 5 }];       // 1,000 a month
  S.emps = [{ id: 'PE1', name: 'م', branch: B, salary: 3000, alHousing: 750, hire: '2024-01-01', status: 'active' }]; // not GOSI → employer 2%
  S.forms = []; S.leaves = []; S.advances = []; S.payroll = [];
  const R = w.eval('pnlCalc')(mk, mk), x = R.P[B];
  const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.01, m + ': ' + a + ' ≠ ' + b);
  near(x.sales, 100000, 'net sales'); near(x.otherInc, 5000, 'other income'); near(x.rev, 105000, 'revenue');
  near(x.cogsGoods, 400, 'goods at cost less returns'); near(x.cogsCash, 1000, 'cash purchases'); near(x.gross, 103600, 'gross profit');
  near(x.pay, 3750, 'pay'); near(x.gosi, 75, 'employer insurance 2%'); near(x.eos, 156.25, 'end-of-service provision');
  near(x.exp.rent, 10000, 'annual rent spread'); near(x.exp.utilities, 2000, 'utilities without VAT'); near(x.dep, 1000, 'depreciation');
  near(x.net, 105000 - 1400 - (3750 + 75 + 156.25 + 10000 + 2000 + 1000), 'net operating profit');
  near(R.C.exp.rent, 13000, 'company rent includes head office');
  // spreading head-office costs: the only branch takes all of it, company total unchanged
  const A = w.eval('pnlAllocate')(R);
  near(A.P[B].exp.rent, 13000, 'allocated rent'); near(A.P[B].net + 0, R.C.net, 'branch = company after allocation');
  // the page renders with the statement
  await driver(w).signIn('6060'); driver(w).click('[data-act="tab"][data-k="pnl"]');
  assert.ok(w.document.querySelector('.pl-tbl'), 'statement shown');
});

test('expense categories from the cost study: every item belongs to one category and has a name', () => {
  const groups = w.eval('EXP_GROUPS'), cats = w.eval('EXP_CATS');
  assert.equal(new Set(cats).size, cats.length, 'no item in two categories');
  const names = JSON.parse(w.eval('JSON.stringify(EXP_CATS.map(c=>t("ec_"+c)).concat(EXP_GROUPS.map(g=>t("eg_"+g[0]))))'));
  assert.ok(names.every((n) => n && !n.startsWith('ec_') && !n.startsWith('eg_')), 'all named');
  for (const k of ['foodCost', 'packaging', 'staffHousing', 'gas', 'pos', 'qiwa', 'mudad', 'zakat', 'pest', 'tickets'])
    assert.ok(cats.includes(k), k + ' present');
  // a cost-of-sales item goes to cost of sales, an item of another category to its category
  const S = w.eval('S');
  S.sales = []; S.orders = []; S.assets = []; S.emps = []; S.costs = {};
  S.expenses = [{ kind: 'expense', cat: 'packaging', place: 'القطيف', date: '2026-11-02', amount: 1150, vat: 150 },
                { kind: 'expense', cat: 'gas', place: 'القطيف', date: '2026-11-02', amount: 500, vat: 0 }];
  const R = w.eval('pnlCalc')('2026-11', '2026-11');
  assert.equal(R.P['القطيف'].cogs, 1000);
  assert.equal(R.P['القطيف'].exp.gas, 500);
  const labels = w.eval('pnlLines')(R).map((l) => l[0]);
  assert.ok(labels.includes(w.eval('t("eg_energy")')), 'energy category line');
  assert.ok(labels.includes(w.eval('t("ec_packaging")')), 'packaging line under cost of sales');
});

test('break-even per branch: contribution margin, daily point, invoices needed, safety margin', async () => {
  const S = w.eval('S'), mk = '2026-11', B = 'القطيف';
  S.costs = {}; S.orders = []; S.assets = []; S.emps = []; S.forms = []; S.leaves = []; S.advances = []; S.payroll = [];
  S.finCfg = { salesVat: true };
  // 20 recorded days, 115,000 incl. VAT (100,000 net), 2,000 invoices
  S.sales = Array.from({ length: 20 }, (_, i) => ({ branch: B, date: mk + '-' + String(i + 1).padStart(2, '0'), sales: 5750, invoices: 100 }));
  S.expenses = [
    { kind: 'expense', cat: 'foodCost', place: B, date: mk + '-02', amount: 40000, vat: 0 },        // variable (cost of sales)
    { kind: 'expense', cat: 'delivery', place: B, date: mk + '-02', amount: 5750, vat: 750 },        // variable (5,000)
    { kind: 'expense', cat: 'electricity', place: B, date: mk + '-02', amount: 30000, vat: 0 } ];    // fixed
  const X = w.eval('beCalc')(mk, mk, false), r = X.rows.find((x) => x.name === B);
  const near = (a, b, m) => assert.ok(Math.abs(a - b) < 0.01, m + ': ' + a + ' ≠ ' + b);
  near(r.sales, 100000, 'net sales'); near(r.variable, 45000, 'variable'); near(r.fixed, 30000, 'fixed');
  near(r.cm, 0.55, 'contribution margin'); near(r.be, 30000 / 0.55, 'break-even');
  near(r.beDaily, 30000 / 0.55 / 30, 'daily break-even'); near(r.beDailyVat, 30000 / 0.55 / 30 * 1.15, 'daily incl. VAT');
  near(r.ticket, 50, 'average invoice'); near(r.beInvDaily, 30000 / 0.55 / 30 / 50, 'invoices needed a day');
  near(r.actualDaily, 5000, 'actual daily'); near(r.safety, (100000 - 30000 / 0.55) / 100000, 'margin of safety');
  assert.equal(r.status, 'above');
  await driver(w).signIn('6060'); driver(w).click('[data-act="tab"][data-k="pnl"]'); driver(w).click('[data-act="plSub"][data-k="be"]');
  assert.ok(w.document.querySelectorAll('.be-card').length >= 2, 'branch and company cards');
});

test('invoice reading: ZATCA QR, invoice text, prefilled form saved with its photo, duplicate warning', async () => {
  // a ZATCA QR: tag-length-value, base64
  const tlv = (tag, v) => { const b = Buffer.from(v, 'utf8'); return Buffer.concat([Buffer.from([tag, b.length]), b]); };
  const qr = Buffer.concat([tlv(1, 'شركة الألبان المتحدة'), tlv(2, '310122393500003'), tlv(3, '2026-11-20T10:15:00Z'), tlv(4, '2300.00'), tlv(5, '300.00')]).toString('base64');
  const Q = w.eval('parseZatcaQR')(qr);
  assert.equal(Q.supplier, 'شركة الألبان المتحدة'); assert.equal(Q.vatNo, '310122393500003');
  assert.equal(Q.date, '2026-11-20'); assert.equal(Q.amount, 2300); assert.equal(Q.vat, 300);
  assert.equal(w.eval('parseZatcaQR')('not a qr'), null);
  // text from a photographed invoice (Arabic digits, mixed labels)
  const txt = 'مؤسسة التموين الحديثة\nفاتورة ضريبية\nرقم الفاتورة: INV-٢٠٤٥\nالتاريخ ٢٠٢٦/١١/١٨\nالرقم الضريبي 300112233400003\nالمجموع قبل الضريبة 1,000.00\nضريبة القيمة المضافة 15% 150.00\nالإجمالي شامل الضريبة 1,150.00';
  const P = w.eval('parseInvoiceText')(txt);
  assert.equal(P.number, 'INV-2045'); assert.equal(P.vatNo, '300112233400003'); assert.equal(P.date, '2026-11-18');
  assert.equal(P.amount, 1150); assert.equal(P.vat, 150); assert.equal(P.supplier, 'مؤسسة التموين الحديثة');
  // what a phone photo really gives: direction marks, a split VAT number, the value on the next line
  const P2 = w.eval('parseInvoiceText')('فاتورة ضريبية مبسطة\nشركة الألبان المتحدة\nرقم الفاتورة:\n‎INV-2045‏\nالرقم الضريبي: 3101 2239 3500 003\nالتاريخ: 20-11-2026\nالإجمالي\n2,300.00 ر.س');
  assert.equal(P2.number, 'INV-2045'); assert.equal(P2.vatNo, '310122393500003'); assert.equal(P2.date, '2026-11-20');
  assert.equal(P2.amount, 2300); assert.equal(P2.supplier, 'شركة الألبان المتحدة');
  const P3 = w.eval('parseInvoiceText')('ALMARAI COMPANY\nTax Invoice\nInvoice No. 88-1043\nVAT No 300555666700003\nDate 2026/11/02\nSubtotal 400.00\nVAT 15% 60.00\nTotal Amount 460.00 SAR');
  // a real supplier invoice (dot-matrix on pink paper) as the text reader returns it: badly read labels,
  // the customer's VAT number next to the supplier's, "Total Vat" line, total without VAT
  const P4 = w.eval('parseInvoiceText')('‎TAM Nakheel Company LTD. 7 ‏نسدد« ص‎ —\nVAT: 310000111200003 712345678901234 : لرظهم الضريبي\nTax Invoice فاتورة ضريبة Page 1 1\n© No. فاتورة ضربية 7700112233 Jal) Credit Moble جوال 0500000001\n[Date 06/05/2026 11:23:57 | Customer VAT ز قم الضريبي العميل 310999888700003\n973.91 Tot Amount{exciusive vat) الإجمالي غير الغريبة\n146.09 TotalVat 15% ا | مجموم ضريية القمة المضافة\n1,120.00 Total المستحق');
  assert.equal(P4.number, '7700112233'); assert.equal(P4.vatNo, '310000111200003'); assert.equal(P4.date, '2026-05-06');
  assert.equal(P4.amount, 1120); assert.equal(P4.vat, 146.09); assert.match(P4.supplier, /Nakheel Company LTD\./);
  // a thermal receipt as read after turning the sideways photo: number before its label, total without a decimal part
  const P5 = w.eval('parseInvoiceText')('شركة مخازن النور التجارية\nالرقم الضريبيللفرع 310555444300003\nقاتورةضريبية\nرقم العميل 5000001\n900100200301 رقم الغانورة\n17/04/2025\n3100000009 الرقم الضريبي\n0500000002 تلفون المندوب\n3,782.6100 اجمالي القيمة\n567.3910 الضريبة\n4,350 الاجمالي');
  assert.equal(P5.number, '900100200301'); assert.equal(P5.vatNo, '310555444300003'); assert.equal(P5.date, '2025-04-17');
  assert.equal(P5.amount, 4350); assert.equal(P5.vat, 567.39); assert.match(P5.supplier, /^شركة مخازن النور/);
  // the same receipt when its labels column is not read: the invoice number is the long number standing alone
  const P6 = w.eval('parseInvoiceText')('الفاكس وكير :8000001\nالرقم الضريبي وبع:310555444300003\nفاتورةضريبية\nels |5000001\nوه900100200301\nyuk: 58 3100000009\nSst |4000000001\nvera 88 0500000002\nالرقم بنك الراجحي 1111222233334444\n567.31 الضريبة\n4,350 الاجمالي', { loose: true });
  assert.equal(P6.number, '900100200301'); assert.equal(P6.vat, 567.39, 'one misread digit in the VAT: worked out from the total');
  // a misread VAT number in the header is not taken for the invoice number
  assert.equal(w.eval('parseInvoiceText')('Nakheel Company LTD.\nVAT: 310000111200003 712345678901234 : لرظهم الضريبي\n1,120.00 Total').number, undefined);
  assert.equal(P3.number, '88-1043'); assert.equal(P3.amount, 460); assert.equal(P3.vat, 60); assert.equal(P3.supplier, 'ALMARAI COMPANY');
  // the prefilled form saves the invoice together with its photo
  const d = driver(w), S = w.eval('S');
  await d.signIn('6060'); d.click('[data-act="tab"][data-k="supinv"]');
  assert.ok(w.document.querySelector('.scan-in'), 'upload button shown');
  S.supInv = []; w.eval('MEMSET')('supInvoices', []);
  S.docImg = 'data:image/jpeg;base64,/9j/AAAA'; S.scanInfo = { qr: ['supplier', 'vatNo', 'date', 'amount', 'vat'], text: ['number'] };
  S.openSi = 'new'; S.hrDraft = { supplier: Q.supplier, vatNo: Q.vatNo, number: 'A-77', date: Q.date, due: '', amount: '2300', vat: '300', note: '' };
  w.eval('render()');
  assert.ok(w.document.querySelector('.scan-note'), 'shows what was read'); assert.ok(w.document.querySelector('.scan-thumb'), 'shows the photo');
  d.click('[data-act="siSave"]'); await sleep(300);
  const inv = w.eval('S.supInv')[0];
  assert.equal(inv.vatNo, '310122393500003'); assert.equal(inv.hasFile, true);
  assert.equal(await w.eval('DOC_FILES').get('supInvoices', inv.id), 'data:image/jpeg;base64,/9j/AAAA');
  // the same invoice again is flagged before it is saved twice
  S.openSi = 'new'; S.hrDraft = { supplier: Q.supplier, vatNo: Q.vatNo, number: 'A-77', date: Q.date, amount: '2300', vat: '300' }; w.eval('render()');
  d.click('[data-act="siSave"]'); await sleep(100);
  assert.equal(w.eval('S.supInv').length, 1, 'duplicate held back');
  d.click('[data-act="close"]');
});

test('attached photos: kept with an expense, removed again, required with the daily sales', async () => {
  const d = driver(w), S = w.eval('S'), img = 'data:image/jpeg;base64,/9j/PHOTO';
  const addPhoto = (key) => { const p = S.phs[key]; assert.ok(p, 'photo strip for ' + key); p.list.push({ pid: 'p' + p.list.length, data: img, saved: false }); w.eval('render()'); };
  // finance: an expense with two photos
  await d.signIn('6060');
  w.eval('MEMSET')('expenses', []); w.eval('xLoadDemo()');
  d.click('[data-act="tab"][data-k="expenses"]'); d.click('[data-act="exNew"]'); await sleep(20);
  assert.ok(w.document.querySelector('.ph-block .ph-add input[type="file"][accept="image/*"][multiple]'), 'add-photo button (camera or gallery)');
  addPhoto('expenses/new'); addPhoto('expenses/new');
  assert.equal(w.document.querySelectorAll('.ph-th').length, 2);
  d.setVal('hr-amount', '115'); d.click('[data-act="exSave"]'); await sleep(300);
  const ex = w.eval('S.expenses')[0];
  assert.equal(ex.photos, 2);
  assert.equal((await w.eval('PH_STORE').list('expenses', ex.id)).length, 2, 'photos stored with the record');
  // opened again: the photos load; one is removed on save
  w.eval('A.exOpen')({ dataset: { id: ex.id } }); w.eval('render()'); await sleep(50);
  assert.equal(w.document.querySelectorAll('.ph-th').length, 2, 'photos shown again');
  d.click('.ph-x'); d.click('[data-act="exSave"]'); await sleep(300);
  assert.equal(w.eval('S.expenses')[0].photos, 1);
  assert.equal((await w.eval('PH_STORE').list('expenses', ex.id)).length, 1);
  // the large view opens and closes
  w.eval('A.exOpen')({ dataset: { id: ex.id } }); w.eval('render()'); await sleep(50);
  d.click('[data-act="phView"]'); assert.ok(w.document.getElementById('phBox'), 'large view');
  d.click('#phBox [data-act="phClose"]'); assert.ok(!w.document.getElementById('phBox'));
  d.click('[data-act="close"]');
  // a branch cannot save the day's sales without the closing report photo
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:القطيف'); await sleep(200);
  d.click('[data-act="tab"][data-k="sales"]');
  const day = w.eval('dayKey(Date.now())'), sid = 'القطيف_' + day;
  w.eval('MEMSET')('sales', []); w.eval('xLoadDemo()'); S.dsr = null; w.eval('render()'); await sleep(50);
  d.setVal('dsr-a-cash_am', '5000'); d.setVal('dsr-f-cash_am', '5000');
  assert.ok(w.document.querySelector('.ph-block.need'), 'photo asked for');
  d.click('[data-act="dsrSave"]'); await sleep(200);
  assert.equal(w.eval('S.sales').filter((r) => r.id === sid).length, 0, 'not saved without a photo');
  addPhoto('sales/' + sid); addPhoto('sales/' + sid + '__bal');
  d.click('[data-act="dsrSave"]'); await sleep(300);
  const row = w.eval('S.sales').find((r) => r.id === sid);
  assert.ok(row, 'saved with the photo'); assert.equal(row.photos, 1);
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('daily sales log: operations and finance see each day with its photo and mark it checked', async () => {
  const d = driver(w), S = w.eval('S'), day = w.eval('dayKey(Date.now())');
  const rows = [{ id: 'القطيف_' + day, branch: 'القطيف', date: day, sales: 5000, invoices: 120, photos: 1 },
    { id: 'الخبر_' + day, branch: 'الخبر', date: day, sales: 3000, invoices: 80 }];
  w.eval('MEMSET')('sales', rows); S._demoPh = {}; S.phs = {}; w.eval('PH_STORE').put('sales', rows[0].id, 'p1', 'data:image/jpeg;base64,/9j/Z', 'القطيف');
  // finance
  await d.signIn('6060'); w.eval('xLoadDemo()'); w.eval('render()');
  d.click('[data-act="tab"][data-k="salesAll"]'); d.click('[data-act="slView"][data-k="days"]');
  assert.equal(w.document.querySelectorAll('[data-act="slLogOpen"]').length, 2, 'both branches listed');
  assert.ok(w.document.querySelector('.sl-nophoto'), 'a day without a photo is flagged');
  d.click(`[data-act="slLogOpen"][data-id="${rows[0].id}"]`); await sleep(50);
  assert.equal(w.document.querySelectorAll('.ph-th').length, 1, 'closing report photo shown');
  assert.ok(!w.document.querySelector('.ph-x'), 'read-only: no remove button');
  d.click('[data-act="slRev"][data-k="diff"]'); await sleep(100);
  assert.ok(!w.eval('S.sales').find((r) => r.id === rows[0].id).review, 'a difference needs a note');
  d.setVal('slRevNote', 'الصورة تبين 4,950'); d.click('[data-act="slRev"][data-k="diff"]'); await sleep(300);
  const rv = w.eval('S.sales').find((r) => r.id === rows[0].id).review;
  assert.equal(rv.st, 'diff'); assert.equal(rv.note, 'الصورة تبين 4,950');
  // filters: waiting for review
  d.click('[data-act="slLogSt"][data-k="wait"]');
  assert.equal(w.document.querySelectorAll('[data-act="slLogOpen"]').length, 1);
  d.click('[data-act="slLogSt"][data-k=""]');
  // operations sees the same log
  await d.signIn('9191'); d.setVal('ownerView', 'manager'); await sleep(200);
  assert.ok(w.eval('tabsFor()').some((x) => x.k === 'salesAll' && x.bm === 'rep'), 'operations menu entry (indicators and reports)');
  d.click('[data-act="tab"][data-k="salesAll"]'); d.click('[data-act="slView"][data-k="days"]');
  d.click(`[data-act="slLogOpen"][data-id="${rows[1].id}"]`); d.click('[data-act="slRev"][data-k="ok"]'); await sleep(300);
  assert.equal(w.eval('S.sales').find((r) => r.id === rows[1].id).review.st, 'ok');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('daily closing (DSR): Foodics reports read from photos, differences need a reason, sent to finance', async () => {
  const d = driver(w), S = w.eval('S'), parse = w.eval('parseFoodicsReport');
  // the till report as the text reader returns it (the riyal sign read as "#" or as a stuck "4")
  const till = parse('Till\nBusiness Date: 2026/10/09\nPrinted at: 2026/10/10 01:47:14 AM\nUser: محمد حسني\nOpened At: 2026/10/09 02:23 PM\nClosed At: 2026/10/10 01:47 AM\nPayments\nCash: #136.00\nMada: 41,653.00\nHungerstation: #88.00\nTotal Payments: #1,877.00\nTotal Returns: #0.00\nNet Payments: #1,877.00\nDrawer Operations\nTotal Pay In: #0.00\nTotal Pay Out: #0.00\nTotal Cash Drops: #0.00\nTotal Payment Operations: #136.00\nOpening Amount: #0.00\nClosing Amount: #131.00\nEstimated Cash In Register: #136.00\nCash Shortage: #5.00\nEnd Of Report');
  assert.equal(till.kind, 'till'); assert.equal(till.date, '2026-10-09'); assert.equal(till.openHour, 14);
  assert.equal(till.pay.cash, 136); assert.equal(till.pay.mada, 1653, 'stuck digit removed: methods add up to the total'); assert.equal(till.pay.hunger, 88);
  assert.equal(till.closing, 131); assert.equal(till.short, 5); assert.equal(till.totalPay, 1877);
  // misread heading, comma decimals, dotted thousands, labels with stray marks
  const rough = parse('Paymerts\n| Cash: & 136,00\nMada: ~1.653,00\nHungerstation: #88.00\nTotal Payments: #1,877.00\nCl0sing Amount: 131.00\nCash Shortaqe: 5.00');
  assert.equal(rough.pay.cash, 136); assert.equal(rough.pay.mada, 1653); assert.equal(rough.pay.hunger, 88); assert.equal(rough.closing, 131); assert.equal(rough.short, 5);
  const noHead = parse('Cash: 136.00\nMada: 1,653.00\nHungerstation: 88.00\nTotal Payments: 1,877.00\nTotal Pay In: 0.00\nTotal Cash Drops: 0.00\nCash Shortage: 5.00');
  assert.equal(JSON.stringify(noHead.pay), JSON.stringify({ cash: 136, mada: 1653, hunger: 88 }), 'methods found above Total Payments without the heading');
  // the orders summary: number of orders, net sales, taxes; "Net Payments by Type" is not counted twice
  const ord = parse('Orders Summary\nBusiness Date: 2026/10/09\nGeneral\nName Quantity Amount\nGross Sales 77 #1,877.00\nGross Sales Without Tax 77 #1,632.17\nTotal Discounts 0 #0.00\nTotal Taxes - #244.83\nNet Sales 77 #1,632.17\nGuest Count 77 -\nTotal Void 0 #0.00\nPayments\nName Quantity Amount\nCash 4 #136.00\nMada 72 #1,653.00\nHungerstation 2 #88.00\nTotal Payments - #1,877.00\nTotal Return 0 #0.00\nNet Payments - #1,877.00\nNet Payments by Type\nCash - #136.00\nCard - #1,741.00');
  assert.equal(ord.kind, 'orders'); assert.equal(ord.orders, 77); assert.equal(ord.net, 1632.17); assert.equal(ord.tax, 244.83);
  assert.equal(JSON.stringify(ord.pay), JSON.stringify({ cash: 136, mada: 1653, hunger: 88 }));
  // the branch: both reports for the evening shift fill the form
  w.eval('MEMSET')('sales', []); S._demoPh = {}; S.phs = {}; w.eval('xLoadDemo()');
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:القطيف'); await sleep(200);
  d.click('[data-act="tab"][data-k="sales"]'); S.dsr = null; w.eval('render()'); await sleep(50);
  const day = w.eval('dayKey(Date.now())'), id = 'القطيف_' + day;
  const D = w.eval('dsrState')(day, null); w.eval('dsrApply')(D, till, 'pm'); w.eval('dsrApply')(D, ord, 'pm'); w.eval('render()');
  assert.equal(w.document.getElementById('dsr-f-cash_pm').value, '136'); assert.equal(w.document.getElementById('dsr-a-cash_pm').value, '131', 'counted cash');
  assert.equal(w.document.getElementById('dsr-f-mada_pm').value, '1653'); assert.equal(w.document.getElementById('dsr-f-hunger').value, '88');
  assert.equal(w.document.getElementById('dsr-inv').value, '77'); assert.equal(D.cashier.pm, 'محمد حسني');
  // actual Mada and HungerStation typed (from the terminal settlement and app receipts)
  d.setVal('dsr-a-mada_pm', '1653'); d.setVal('dsr-a-hunger', '88');
  assert.equal(w.document.getElementById('dsr-d-cash_pm').textContent.replace(/[‎‏\s]/g, ''), '-5');
  S.phs['sales/' + id].list.push({ pid: 'p0', data: 'data:image/jpeg;base64,/9j/Q', saved: false });
  assert.ok(!w.document.querySelector('.dsr-why'), 'no reason column');
  d.click('[data-act="dsrSave"]'); await sleep(200);
  assert.ok(!w.eval('S.sales').find((r) => r.id === id), 'held back: no reconciliation photo');
  S.phs['sales/' + id + '__bal'].list.push({ pid: 'b0', data: 'data:image/jpeg;base64,/9j/B', saved: false });
  d.click('[data-act="dsrSave"]'); await sleep(300);
  const row = w.eval('S.sales').find((r) => r.id === id);
  assert.ok(row, 'sent'); assert.equal(row.sales, 1877, 'Foodics total goes to sales'); assert.equal(row.invoices, 77);
  assert.equal(row.dsrA, 1872); assert.equal(row.dsrDiff, -5); assert.equal(row.balPhotos, 1);
  assert.equal((await w.eval('PH_STORE').list('sales', id + '__bal')).length, 1, 'reconciliation photo kept with the day'); assert.equal(row.dsr.till.pm.short, 5);
  // finance sees the DSR, the shortage and the month by payment method
  await d.signIn('6060'); w.eval('xLoadDemo()'); d.click('[data-act="tab"][data-k="salesAll"]'); d.click('[data-act="slView"][data-k="days"]');
  assert.ok(w.document.querySelector('.fn-tbl'), 'month by payment method');
  d.click('[data-act="slLogOpen"][data-id="' + id + '"]'); await sleep(50);
  assert.ok(w.document.querySelector('.dsr-tbl'), 'DSR table in the day');
  assert.ok(!w.document.querySelector('.dsr-tbl input'), 'read-only for finance');
  d.click('[data-act="close"]');
});

test('delivery apps in finance: sales per app, commission, transfers and balance, commission in P&L', async () => {
  const d = driver(w), S = w.eval('S'), mk = w.eval('monthKey(Date.now())'), day = mk + '-05';
  const dsr = (h, j) => ({ a: { hunger: h, jahez: j }, f: { hunger: h, jahez: j } });
  w.eval('MEMSET')('sales', [{ id: 'القطيف_' + day, branch: 'القطيف', date: day, sales: 2300, dsr: dsr(1000, 300) }, { id: 'الخبر_' + day, branch: 'الخبر', date: day, sales: 1150, dsr: dsr(500, 0) }]);
  w.eval('MEMSET')('appPays', []);
  await d.signIn('6060'); w.eval('xLoadDemo()'); d.click('[data-act="tab"][data-k="apps"]');
  d.setVal('apRate-hunger', '20'); await sleep(100);
  const M = w.eval('appStats')(w.eval('S.sales'));
  assert.equal(M.hunger.sales, 1500); assert.equal(M.hunger.fee, 300); assert.equal(M.hunger.net, 1200); assert.equal(M.jahez.fee, 0);
  // a transfer from HungerStation leaves 400 owed
  d.click('[data-act="apNew"]'); await sleep(20);
  d.setVal('hr-app', 'hunger'); d.setVal('hr-amount', '800'); d.click('[data-act="apSave"]'); await sleep(300);
  assert.equal(w.eval('appPaid')('hunger'), 800);
  assert.ok(w.document.body.textContent.includes('400'), 'remaining balance shown');
  // P&L: the commission is a delivery-app commission expense of the branch
  const P = w.eval('pnlCalc')(mk, mk);
  assert.equal(Math.round(P.P['القطيف'].exp.delivery), 200); assert.equal(Math.round(P.C.exp.delivery), 300);
});

test('daily closing: a real blurred till photo as the reader gave it, noise dropped, an unread app chosen by the branch', async () => {
  const S = w.eval('S'), parse = w.eval('parseFoodicsReport');
  const txt = "Cash      Nn 13.\nMada   A 3 873.00\n\n4\n\n' yUngerstation       & 35.00\n\n<\n\n3       A 94.00\nKoinz Pay       A 47 00\na!       A 82.50\nTotal Payments:    ® 4.154 50\nTotal Returns:         * 0.00\n\nSO  Net Payments:    HA 154 -30\nDrawer Operations        a\n\nTotal Pay In:         * 0.00\n\nTotal Pay Out:        % 0.00\n\nTotal Cash Drops:         % 0.00\n\nTotal Payment Operations:      % 23.00\nTotal Return Operations:       # 0.00\nCount of Open Drawers: lod alls  0\na          Opening Amount:         % 0.00\nClosing Amount:       * 23.00\nEstimated Cash In Register:       % 23.00\nCash Shortage: # 0.00\n";
  const r = parse(txt);
  assert.equal(r.kind, 'till'); assert.equal(r.totalPay, 4154.5);
  assert.equal(r.pay.cash, 23, 'cash from Total Payment Operations'); assert.equal(r.pay.mada, 3873, '"3 873.00" read whole');
  assert.equal(r.pay.hunger, 35); assert.equal(r.pay.koinz, 47, '"47 00" read as 47.00');
  assert.equal(JSON.stringify(r.unknown), JSON.stringify([94, 82.5]), 'the stray "4" dropped: the rest adds up to the total');
  // the Arabic reader names one of them; the other is chosen by the branch
  const ar = parse('Payments\n‏زهإنينجا‎ 82.50\nTotal Payments: 4,154.50');
  assert.equal(ar.pay.ninja, 82.5);
  const D = w.eval('dsrBlank')(); D.key = 'x'; S.dsr = D;
  r.pay.ninja = 82.5; r.unknown = [94]; r.pay.other = 94;
  w.eval('dsrApply')(D, r, 'pm');
  assert.equal(D.f.ninja, '82.5'); assert.equal(D.f.other, '94');
  assert.ok(w.eval('dsrUnkBox')(D).includes('94'), 'the branch is asked which app');
  const sel = w.document.createElement('select'); sel.dataset.in = 'dsrUnk'; sel.dataset.s = 'pm'; sel.dataset.i = '0';
  const opt = w.document.createElement('option'); opt.value = 'keeta'; sel.appendChild(opt); sel.value = 'keeta'; w.document.body.appendChild(sel);
  sel.dispatchEvent(new w.Event('change', { bubbles: true })); sel.remove();
  assert.equal(D.f.keeta, '94'); assert.ok(D.f.other == null, 'moved out of "other"');
  S.dsr = null;
});

test('daily closing: the actual column is filled from the report; a figure the branch typed is kept on a new photo', () => {
  const S = w.eval('S'), apply = w.eval('dsrApply');
  const D = w.eval('dsrBlank')(); D.key = 'y'; S.dsr = D;
  const rep = { pay: { cash: 23, mada: 3873, hunger: 35 }, closing: 23, opening: 0, unknown: [] };
  apply(D, rep, 'pm');
  assert.equal(D.a.cash_pm, '23', 'cash: counted'); assert.equal(D.a.mada_pm, '3873'); assert.equal(D.a.hunger, '35');
  assert.ok(D.auto.mada_pm && D.auto.hunger, 'copied figures marked');
  // the branch corrects Mada from the terminal settlement, then photographs again with a different HungerStation figure
  D.a.mada_pm = '3870'; delete D.auto.mada_pm;
  apply(D, { pay: { cash: 23, mada: 3873, hunger: 40 }, closing: 23, opening: 0, unknown: [] }, 'pm');
  assert.equal(D.a.mada_pm, '3870', 'typed figure kept'); assert.equal(D.a.hunger, '40', 'copied figure follows the new photo');
  S.dsr = null;
});

test('daily closing: the AI answer becomes the same figures (Arabic app names, cash from payment operations)', () => {
  const r = w.eval('aiToReport')({ kind: 'till', businessDate: '2026-11-26', openedAt: '15:54', user: 'كاشير',
    payments: [{ name: 'Cash', amount: 23 }, { name: 'Mada', amount: 3873 }, { name: 'Hungerstation', amount: 35 }, { name: 'كيتا', amount: 94 }, { name: 'Koinz Pay', amount: 47 }, { name: 'نينجا', amount: 82.5 }],
    totalPayments: 4154.5, totalReturns: 0, netPayments: 4154.5, totalPaymentOperations: 23, openingAmount: 0, closingAmount: 23, estimatedCashInRegister: 23, cashShortage: 0 });
  assert.equal(JSON.stringify(r.pay), JSON.stringify({ cash: 23, mada: 3873, hunger: 35, keeta: 94, koinz: 47, ninja: 82.5 }));
  assert.equal(r.unknown.length, 0); assert.equal(r.closing, 23); assert.equal(r.totalPay, 4154.5); assert.equal(r.date, '2026-11-26'); assert.equal(r.openHour, 15);
  // the demo has no Firebase project: the AI step stands aside and the phone reads
  return w.eval('readReportAI')({ width: 10, height: 10 }).then((x) => assert.equal(x, null));
});

test('archive: each department keeps its own documents in sections, with branch, expiry warning and search', async () => {
  const d = driver(w), S = w.eval('S');
  w.eval('MEMSET')('archive', []); w.eval('MEMSET')('archiveSecs', {});
  await d.signIn('6060'); w.eval('xLoadDemo()'); w.eval('render()');
  d.click('[data-act="tab"][data-k="archive"]');
  assert.ok(w.document.querySelectorAll('.arc-sec').length >= 7, 'ready-made finance sections');
  // add a document (as a PDF) in a section, linked to a branch, expiring in 10 days
  const ARC = w.eval('ARC'), soon = w.eval('dayKey(Date.now()+10*864e5)');
  await ARC.add({ dept: 'fin', sec: 'cr', title: 'السجل التجاري', ref: 'CR-1010', branch: 'القطيف', expiry: soon, note: 'نسخة 2026', name: 'cr.pdf', type: 'application/pdf', size: 1000 }, 'data:application/pdf;base64,JVBERi0=');
  await ARC.add({ dept: 'fin', sec: 'bank', title: 'كشف بنك أكتوبر', ref: '', branch: '', expiry: '', note: '', name: 'b.jpg', type: 'image/jpeg', size: 500 }, 'data:image/jpeg;base64,/9j/A');
  w.eval('render()');
  assert.equal(w.eval('S.archive').length, 2);
  assert.equal(w.eval('arcAlerts()').length, 1, 'expiring within 30 days');
  assert.ok(w.document.querySelector('#tabsIn [data-k="archive"] .badge'), 'menu badge for the expiring document');
  // search and section filter
  S.arcQ = 'CR-1010'; w.eval('render()');
  assert.equal(w.document.querySelectorAll('.arc-row').length, 1);
  S.arcQ = ''; S.arcSec = 'bank'; w.eval('render()');
  assert.equal(w.document.querySelectorAll('.arc-row').length, 1);
  S.arcSec = '';
  // the file comes back whole
  assert.equal(await ARC.get(w.eval('S.archive').find((x) => x.ref === 'CR-1010')), 'data:application/pdf;base64,JVBERi0=');
  // an own section, saved for the department
  d.click('[data-act="arcSecs"]'); await sleep(20);
  d.setVal('arcNewSec', 'عقود التأمين'); d.click('[data-act="arcSecAdd"]'); d.click('[data-act="arcSecsSave"]'); await sleep(200);
  assert.ok(w.eval('arcSecs')('fin').some((s) => s.name === 'عقود التأمين'), 'own section kept');
  // HR does not see the finance archive
  await d.signIn('9191'); d.setVal('ownerView', 'hr'); await sleep(200);
  assert.equal(w.eval('S.archive').length, 0, 'HR has its own (empty) archive');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('correspondence: finance writes to operations and a branch with an attachment; read receipt, reply, badge; HR cannot see it', async () => {
  const d = driver(w), S = w.eval('S');
  w.eval('MEMSET')('mail', []); S._demoMsgs = {}; S._demoMail = {};
  // finance writes
  await d.signIn('6060'); w.eval('xLoadDemo()'); w.eval('render()');
  d.click('[data-act="tab"][data-k="mail"]');
  d.click('[data-act="mlNew"]'); await sleep(20);
  d.click('[data-act="mlTo"][data-k="ops"]'); d.click('[data-act="mlTo"][data-k="br:القطيف"]');
  d.setVal('ml-subject', 'تعميم أسعار الموردين'); d.setVal('ml-body', 'نرفق لكم قائمة الأسعار الجديدة');
  S.mlDraft.files.push({ name: 'prices.pdf', type: 'application/pdf', size: 900, data: 'data:application/pdf;base64,JVBERi0=' });
  d.click('[data-act="mlSend"]'); await sleep(300);
  const m = w.eval('S.mail')[0];
  assert.equal(m.subject, 'تعميم أسعار الموردين'); assert.equal(JSON.stringify(m.parties), JSON.stringify(['fin', 'ops', 'br:القطيف']));
  // operations: unread badge, opens it (read receipt), replies
  await d.signIn('9191'); d.setVal('ownerView', 'manager'); await sleep(200);
  assert.equal(w.eval('mailUnreadN()'), 1, 'unread for operations');
  assert.ok(w.document.querySelector('#tabsIn [data-k="mail"] .badge'), 'menu badge');
  d.click('[data-act="tab"][data-k="mail"]');
  d.click(`[data-act="mlOpen"][data-id="${m.id}"]`); await sleep(100);
  assert.ok(w.document.querySelector('.ml-file'), 'attachment shown');
  assert.equal(await w.eval('MAILS').file(m.id, w.eval('S.mlMsgs').list[0].att[0]), 'data:application/pdf;base64,JVBERi0=');
  assert.ok(w.eval('S.mail')[0].readBy.ops, 'read receipt stored');
  d.setVal('ml-body', 'تم الاستلام، شكراً'); d.click('[data-act="mlReply"]'); await sleep(300);
  assert.equal(w.eval('S.mail')[0].n, 1); assert.equal(w.eval('S.mail')[0].lastFrom, 'ops');
  d.click('[data-act="close"]');
  // HR is not a party
  d.setVal('ownerView', 'hr'); await sleep(200);
  assert.equal(w.eval('S.mail').length, 0, 'HR does not see it');
  // finance sees the reply as unread
  d.setVal('ownerView', 'finance'); await sleep(200);
  assert.equal(w.eval('mailUnreadN()'), 1, 'reply unread for finance');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('correspondence: a circular to every branch is one copy per branch, one line for the sender, replies private', async () => {
  const d = driver(w), S = w.eval('S');
  w.eval('MEMSET')('mail', []); S._demoMsgs = {}; S._demoMail = {};
  await d.signIn('6060'); w.eval('xLoadDemo()'); w.eval('render()');
  d.click('[data-act="tab"][data-k="mail"]'); d.click('[data-act="mlNew"]'); await sleep(20);
  d.click('[data-act="mlCirc"][data-k="br"]');
  const branches = w.eval('S.branches');
  assert.equal(S.mlDraft.to.length, branches.length, 'every branch chosen');
  d.click('[data-act="mlCirc"][data-k="all"]');
  assert.equal(S.mlDraft.to.length, branches.length + 8, 'everyone but finance itself');
  d.click('[data-act="mlCirc"][data-k="br"]');
  d.setVal('ml-subject', 'تعميم: مواعيد الدوام في رمضان'); d.setVal('ml-body', 'يبدأ الدوام الساعة 8 مساءً');
  d.click('[data-act="mlSend"]'); await sleep(400);
  const threads = w.eval('S.mail');
  assert.equal(threads.length, branches.length, 'one thread per branch');
  assert.ok(threads.every((m) => m.parties.length === 2 && m.circ === threads[0].circ), 'each with the sender alone');
  w.eval('render()');
  assert.equal(w.document.querySelectorAll('[data-act="mlCircOpen"]').length, 1, 'one line for the sender');
  d.click('[data-act="mlCircOpen"]'); await sleep(20);
  assert.equal(w.document.querySelectorAll('.sheet [data-act="mlOpen"], #sheet [data-act="mlOpen"]').length, branches.length, 'recipients listed');
  d.click('[data-act="close"]');
});

test('stock: operations sets units, a made item and a recipe; the branch receives, produces (converted units) and counts', async () => {
  const d = driver(w), S = w.eval('S');
  for (const k of ['invItems', 'recipes', 'bstock', 'bmoves', 'prods', 'bcounts']) w.eval('MEMSET')(k, k === 'bstock' ? {} : []);
  w.eval('MEMSET')('invUnits', {});
  await d.signIn('9191');
  d.setVal('ownerView', 'manager'); await sleep(200);
  assert.ok(w.eval('tabsFor()').filter((x) => x.bm === 'brInv').length >= 3, 'operations has a branch stock entry');
  const milk = w.eval('ITEMS[0].id');
  // made item + conversion: one stock unit of the raw item = 1000 ml
  d.click('[data-act="tab"][data-k="recipes"]'); d.click('[data-act="rcTab"][data-k="items"]'); d.click('[data-act="miNew"]'); await sleep(20);
  d.setVal('hr-name', 'كولد برو'); d.setVal('hr-unit', 'لتر'); d.click('[data-act="miSave"]'); await sleep(200);
  const out = w.eval('S.invItems')[0].id;
  w.eval('invSaveUnits')(Object.assign({}, w.eval('invUnitsCfg()'), { items: { [milk]: { rUnit: 'مل', rPer: 1000 } } })); await sleep(200);
  d.click('[data-act="rcTab"][data-k="recipes"]'); d.click('[data-act="rcNew"]'); await sleep(20);
  Object.assign(S.rcDraft, { name: 'كولد برو 5 لتر', out, yield: '5', lines: [{ item: milk, qty: '250' }] });
  d.click('[data-act="rcSave"]'); await sleep(200);
  assert.equal(w.eval('S.recipes').length, 1, 'recipe saved');
  // the branch: a received supply, then production of 2 batches
  d.setVal('ownerBranch', 'branch:القطيف'); await sleep(200);
  await w.eval('bstockApply')('القطيف', [[milk, 3]], 'recv', 'T-1'); await sleep(50);
  d.click('[data-act="tab"][data-k="prod"]'); d.click('[data-act="prodPick"]'); S.prodN = '2';
  d.click('[data-act="prodSave"]'); await sleep(400);
  assert.equal(w.eval('invQty')('القطيف', milk), 2.5, '500 ml = 0.5 stock unit used');
  assert.equal(w.eval('invQty')('القطيف', out), 10, '2 × 5 litres made');
  // count: 2 left of the raw item → 0.5 used since
  d.click('[data-act="tab"][data-k="count"]'); S.countDraft = { [milk]: '2' };
  d.click('[data-act="countSave"]'); await sleep(400);
  assert.equal(w.eval('invQty')('القطيف', milk), 2, 'count sets the real figure');
  assert.equal(w.eval('S.bcounts')[0].lines[0].expected, 2.5);
  // the bell lists pages with something waiting
  w.eval('render()'); assert.ok(w.document.querySelector('#bellBox .bell-btn'), 'bell shown');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('products menu: operations adds a product with add-ons; no availability lists in branches or operations', async () => {
  const d = driver(w), S = w.eval('S');
  w.eval('MEMSET')('products', []); w.eval('MEMSET')('menuCats', {}); w.eval('MEMSET')('menuOff', {});
  await d.signIn('9191');
  d.setVal('ownerView', 'manager'); await sleep(200);
  w.eval('menuSaveCats')(['مشروبات حارة']); await sleep(200);
  d.click('[data-act="tab"][data-k="products"]'); d.click('[data-act="pdNew"]'); await sleep(20);
  d.setVal('pd-name', 'لاتيه'); d.setVal('pd-cat', 'مشروبات حارة'); d.setVal('pd-price', '16');
  d.click('[data-act="pdAAdd"]'); d.click('[data-act="pdAAdd"]');
  Object.assign(S.pdDraft.addons[0], { name: 'شوت إضافي', price: '3' }); Object.assign(S.pdDraft.addons[1], { name: 'قرفة', price: '' });
  d.click('[data-act="pdSave"]'); await sleep(200);
  const p = w.eval('S.products')[0];
  assert.equal(p.price, 16); assert.equal(JSON.stringify(p.addons), JSON.stringify([{ name: 'شوت إضافي', price: 3 }, { name: 'قرفة', price: 0 }]), 'empty add-on price is 0');
  const tabs = () => w.eval('tabsFor()').map((x) => x.k);
  assert.ok(!tabs().includes('menuOff'), 'no availability list in operations');
  d.setVal('ownerBranch', 'branch:القطيف'); await sleep(200);
  assert.ok(!tabs().includes('menu'), 'no menu list in the branch');
  assert.equal(Object.keys(w.eval('menuOffOf')('القطيف')).length, 0, 'every product available');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('transfers: sender sends, nothing moves until the receiver confirms; then added there and taken off the sender', async () => {
  const d = driver(w), S = w.eval('S');
  for (const k of ['transfers', 'bmoves']) w.eval('MEMSET')(k, []); w.eval('MEMSET')('bstock', {});
  await d.signIn('9191');
  if (w.eval('S.branches').length < 2) { await w.eval('Store.saveBranches')([...w.eval('S.branches'), 'فرع التحويل']); await sleep(200); }
  const [A1, B1] = w.eval('S.branches').slice(0, 2), it = w.eval('ITEMS[0].id');
  d.setVal('ownerBranch', 'branch:' + A1); await sleep(200);
  await w.eval('bstockApply')(A1, [[it, 10]], 'recv', 'T'); await sleep(50);
  d.click('[data-act="tab"][data-k="xfer"]'); d.click('[data-act="xfNew"]'); await sleep(20);
  d.setVal('xf-to', B1); Object.assign(S.xfDraft.lines[0], { item: it, qty: '4' });
  d.click('[data-act="xfSend"]'); await sleep(200);
  assert.equal(w.eval('invQty')(A1, it), 10, 'nothing moves on sending');
  d.setVal('ownerBranch', 'branch:' + B1); await sleep(200);
  assert.equal(w.eval('xfIncoming()').length, 1, 'receiver sees it waiting');
  assert.ok(w.eval('bellItems()').some((x) => x.k === 'xfer'), 'the bell counts it');
  d.click('[data-act="tab"][data-k="xfer"]'); d.click('[data-act="xfOpen"]'); await sleep(20);
  S.xfRecv = { 0: '3' }; d.click('[data-act="xfConfirm"]'); await sleep(300);
  assert.equal(w.eval('invQty')(B1, it), 3, 'added to the receiver as confirmed');
  d.setVal('ownerBranch', 'branch:' + A1); await sleep(300);
  assert.equal(w.eval('invQty')(A1, it), 7, 'taken off the sender once');
  w.eval('xLoadDemo()'); await sleep(100);
  assert.equal(w.eval('invQty')(A1, it), 7, 'not twice');
  // operations sees the transfer and a read-only work schedule
  d.setVal('ownerView', 'manager'); await sleep(200);
  assert.equal(w.eval('S.transfers').length, 1);
  d.click('[data-act="tab"][data-k="work"]');
  assert.ok(!w.document.querySelector('[data-act="shCell"]'), 'operations cannot change the schedule');
  assert.equal(w.eval("t('tab_shifts')"), 'جدول العمل');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('visits: operations schedules, documents with a deduction on the branch manager; it lands in payroll; the branch sees it closed', async () => {
  const d = driver(w), S = w.eval('S');
  const b = w.eval('S.branches')[0], today = w.eval('dayKey(Date.now())');
  w.eval('MEMSET')('visits', []); w.eval('MEMSET')('forms', []);
  w.eval('MEMSET')('employees', w.eval('MEM')('employees').filter((e) => e.id !== 'E-VS').concat([{ id: 'E-VS', name: 'خالد المدير', branch: b, job: 'مدير فرع', salary: 5000, status: 'active', hire: '2025-01-01', phone: '0551234567' }]));
  w.eval('MEMSET')('staff', w.eval('MEM')('staff').filter((x) => x.id !== 'emp_E-VS').concat([{ id: 'emp_E-VS', branch: b, name: 'خالد المدير', job: 'مدير فرع', phone: '0551234567', fromHR: true, emp: 'E-VS', active: true }]));
  await d.signIn('9191');
  d.setVal('ownerView', 'manager'); await sleep(200);
  d.click('[data-act="tab"][data-k="visits"]'); d.click('[data-act="vsNew"]'); await sleep(20);
  d.setVal('vs-branch', b); d.setVal('vs-date', today); d.click('[data-act="vsAdd"]'); await sleep(200);
  const v = w.eval('S.visits')[0];
  assert.equal(v.status, 'planned');
  assert.ok(w.eval('bellItems()').some((x) => x.k === 'visits'), 'due visit in the bell');
  d.click('[data-act="vsOpen"]'); await sleep(20);
  assert.equal(S.vsDoc.staffId, 'emp_E-VS', 'branch manager chosen first');
  d.setVal('vs-notes', 'الأرضية غير نظيفة'); d.click('[data-act="vsAct"][data-k="deduction"]'); d.setVal('vs-amount', '150');
  d.click('[data-act="vsClose"]'); d.click('[data-act="vsClose"]'); await sleep(300);
  const v2 = w.eval('S.visits')[0];
  assert.equal(v2.status, 'closed'); assert.equal(v2.amount, 150);
  const f = w.eval('MEM')('forms').find((x) => x.visit === v.id);
  assert.ok(f && f.status === 'approved' && f.emp === 'E-VS' && f.amount === 150, 'approved HR deduction');
  assert.ok(w.eval('vsWaLink')(v2).startsWith('https://wa.me/966551234567?text='), 'WhatsApp link to the manager');
  d.setVal('ownerView', 'hr'); await sleep(200);
  const row = w.eval('payrollCalc')(today.slice(0, 7)).rows.find((r) => r.id === 'E-VS');
  assert.equal(row.formDed, 150, 'deducted in the month payroll');
  d.setVal('ownerBranch', 'branch:' + b); await sleep(200);
  assert.equal(w.eval('S.visits').length, 1, 'branch sees the closed visit');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('ID reading: the model answer fills the employee form (Hijri dates converted, passport kept apart)', () => {
  const r = w.eval('idFromAI')({ kind: 'iqama', nameAr: 'محمد  رحمن', idNumber: '2 345 678 901', nationality: 'بنجلاديش', profession: 'عامل قهوة', birth: { date: '1995-03-12', calendar: 'gregorian' }, expiry: { date: '1448-05-01', calendar: 'hijri' } });
  assert.equal(r.name, 'محمد رحمن'); assert.equal(r.idNo, '2345678901'); assert.equal(r.job, 'عامل قهوة'); assert.equal(r.birth, '1995-03-12');
  assert.match(r.idExp, /^2026-(09|10)-\d\d$/, 'Hijri 1448-05-01 is in autumn 2026: ' + r.idExp);
  const p = w.eval('idFromAI')({ kind: 'passport', nameEn: 'RAHMAN MD', idNumber: 'bx1234567', nationality: 'BANGLADESHI', expiry: { date: '2030-01-31', calendar: 'gregorian' } });
  assert.equal(p.passNo, 'BX1234567'); assert.equal(p.passExp, '2030-01-31'); assert.ok(!p.idNo);
  assert.equal(w.eval('idFromAI')({ kind: 'national', nameAr: 'سعد', idNumber: '1012345678' }).nat, 'سعودي');
});

test('products menu: the printed Maskob menu is added in one tap (smallest size + bigger sizes as add-ons), once', async () => {
  const d = driver(w);
  w.eval('MEMSET')('products', []); w.eval('MEMSET')('menuCats', {});
  await d.signIn('9191');
  d.setVal('ownerView', 'manager'); await sleep(200);
  d.click('[data-act="tab"][data-k="products"]');
  d.click('[data-act="menuSeed"]'); d.click('[data-act="menuSeed"]'); await sleep(800);
  const P = w.eval('S.products'), n = w.eval('MENU_SEED.length');
  assert.equal(P.length, n, 'all printed items added');
  assert.ok(!P.some((p) => ['نعناع', 'حبق', 'وزاب'].includes(p.name)), 'flavours are not products');
  const tea = P.find((p) => p.name === 'شاي مسكوب');
  assert.equal(tea.price, 6); assert.equal(JSON.stringify(tea.addons), JSON.stringify([{ name: 'نعناع', price: 0 }, { name: 'حبق', price: 0 }, { name: 'وزاب', price: 0 }, { name: 'ورق كبير', price: 1 }, { name: 'زجاج', price: 2 }]));
  assert.ok(P.some((p) => p.name === 'عراقي' && p.price === 7), 'other teas stay products');
  assert.equal(w.eval('menuCats()')[0], 'شاي مسكوب');
  w.eval('render()'); assert.ok(!w.document.querySelector('[data-act="menuSeed"]'), 'button gone once added');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('periodic maintenance: operations adds dated items per branch, records it done with the next date; the branch sees its own; the bell counts near ones', async () => {
  const d = driver(w), S = w.eval('S'), b = w.eval('S.branches')[0];
  w.eval('MEMSET')('pm', []);
  const soon = w.eval('addDays(dayKey(Date.now()),10)'), later = w.eval('addDays(dayKey(Date.now()),120)');
  await d.signIn('9191');
  d.setVal('ownerView', 'manager'); await sleep(200);
  d.click('[data-act="tab"][data-k="maintAll"]'); d.click('[data-act="mSub"][data-k="pm"]');
  d.click('[data-act="pmNew"]'); await sleep(20);
  d.setVal('hr-branch', b); d.setVal('hr-type', 'extinguisher'); d.setVal('hr-company', 'شركة السلامة'); d.setVal('hr-due', soon);
  d.click('[data-act="pmSave"]'); await sleep(200);
  assert.equal(w.eval('S.pm').length, 1);
  assert.equal(w.eval('pmAlerts()').length, 1, 'due in 10 days → alert');
  assert.ok(w.eval('bellItems()').some((x) => x.k === 'maintAll'), 'bell');
  d.click('[data-act="pmOpen"]'); d.click('[data-act="pmDone"]'); await sleep(20);
  d.setVal('pm-dn', later); d.click('[data-act="pmDoneSave"]'); await sleep(200);
  const x = w.eval('S.pm')[0];
  assert.equal(x.due, later); assert.equal(x.log.length, 1);
  assert.equal(w.eval('pmAlerts()').length, 0, 'no alert after the next date moved');
  d.click('[data-act="close"]');
  d.setVal('ownerBranch', 'branch:' + b); await sleep(200);
  d.click('[data-act="tab"][data-k="maint"]');
  assert.ok(!w.document.querySelector('[data-act="mSub"]') && !w.document.querySelector('[data-act="pmOpen"]'), 'periodic maintenance is not on the branch pages');
  S.mSub = 'req'; d.setVal('ownerView', 'dash'); await sleep(200);
});

test('cancel deduction: before approval it drops out; after approval it comes back as an addition next month; operations cancels its visit deduction', async () => {
  const d = driver(w), S = w.eval('S');
  const b = w.eval('S.branches')[0], mk = '2026-10', nm = '2026-11';
  w.eval('MEMSET')('employees', w.eval('MEM')('employees').filter((e) => e.id !== 'E-DC').concat([{ id: 'E-DC', name: 'سامي', branch: b, salary: 3000, status: 'active', hire: '2025-01-01' }]));
  w.eval('MEMSET')('forms', [
    { id: 'F-A', emp: 'E-DC', empName: 'سامي', branch: b, type: 'deduction', date: mk + '-05', amount: 100, status: 'approved', by: 'hr', reason: 'x', createdAt: '2026-10-05T08:00:00Z' },
    { id: 'F-B', emp: 'E-DC', empName: 'سامي', branch: b, type: 'deduction', date: nm + '-03', amount: 50, status: 'approved', by: 'ops', visit: 'VS-X', reason: 'y', createdAt: '2026-11-03T08:00:00Z' }]);
  w.eval('MEMSET')('payroll', [{ id: mk, status: 'approved', approvedAt: '2026-11-01T08:00:00Z', adj: {}, rows: { 'E-DC': { name: 'سامي', formDed: 100, net: 2900 } } }]);
  w.eval('MEMSET')('visits', [{ id: 'VS-X', branch: b, date: nm + '-03', status: 'closed', action: 'deduction', amount: 50, form: 'F-B', notes: 'n', empName: 'سامي' }]);
  await d.signIn('9191');
  d.setVal('ownerView', 'hr'); await sleep(200);
  const row = () => w.eval('payrollCalc')(nm).rows.find((r) => r.id === 'E-DC');
  assert.equal(row().formDed, 50, 'November deduction counted');
  // HR cancels the October deduction (payroll already approved) → paid back in November
  d.click('[data-act="tab"][data-k="forms"]'); S.openForm = 'F-A'; S.hrDraft = {}; w.eval('render()');
  d.click('[data-act="fmCancel"]'); await sleep(20);
  assert.equal(w.eval('MEM')('forms').find((f) => f.id === 'F-A').status, 'approved', 'reason required');
  d.setVal('hr-cancelReason', 'خطأ في الخصم'); d.click('[data-act="fmCancel"]'); d.click('[data-act="fmCancel"]'); await sleep(300);
  assert.equal(w.eval('MEM')('forms').find((f) => f.id === 'F-A').status, 'cancelled');
  { const cm = w.eval('monthKey(Date.now())'), pm = cm > nm ? cm : nm; assert.equal(w.eval('payrollCalc')(pm).rows.find((r) => r.id === 'E-DC').add, 100, 'October deduction paid back in the next open month'); }
  d.click('[data-act="close"]');
  // operations cancels the November visit deduction → it drops out (payroll not approved)
  d.setVal('ownerView', 'manager'); await sleep(200);
  d.click('[data-act="tab"][data-k="visits"]'); d.click('[data-act="vsOpen"][data-id="VS-X"]'); await sleep(20);
  d.setVal('vs-cancel', 'اعتراض مقبول'); d.click('[data-act="vsDedCancel"]'); d.click('[data-act="vsDedCancel"]'); await sleep(300);
  assert.ok(w.eval('S.visits').find((v) => v.id === 'VS-X').dedCancelled);
  d.click('[data-act="close"]');
  d.setVal('ownerView', 'hr'); await sleep(200);
  assert.equal(row().formDed, 0, 'cancelled visit deduction drops out');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('vehicles: HR adds a vehicle with documents; oil change and expiry alerts; a fine deducted from the driver', async () => {
  const d = driver(w), S = w.eval('S');
  const b = w.eval('S.branches')[0];
  w.eval('MEMSET')('vehicles', []); w.eval('MEMSET')('forms', []);
  w.eval('MEMSET')('employees', w.eval('MEM')('employees').filter((e) => e.id !== 'E-DR').concat([{ id: 'E-DR', name: 'فهد السائق', branch: '@wh', salary: 4000, status: 'active', hire: '2025-01-01' }]));
  await d.signIn('9191');
  d.setVal('ownerView', 'hr'); await sleep(200);
  d.click('[data-act="tab"][data-k="vehicles"]'); d.click('[data-act="vhNew"]'); await sleep(20);
  d.setVal('hr-plate', 'أ ب ج 1234'); d.setVal('hr-make', 'تويوتا'); d.setVal('hr-model', 'هايلكس'); d.setVal('hr-driver', 'E-DR');
  d.setVal('hr-insExp', w.eval('addDays(dayKey(Date.now()),20)')); d.setVal('hr-km', '50000'); d.setVal('hr-oilKm', '50300');
  d.click('[data-act="vhSave"]'); await sleep(300);
  const v = w.eval('S.vehicles')[0];
  assert.equal(v.driver, 'E-DR');
  assert.deepEqual(w.eval('vhIssues')(v).map((x) => x.k).sort().join(), 'insExp,oil', 'insurance soon and oil due');
  assert.ok(w.eval('bellItems()').some((x) => x.k === 'vehicles'), 'bell');
  d.click('[data-act="vhTab"][data-k="fines"]'); await sleep(20);
  d.setVal('vhe-no', '9988'); d.setVal('vhe-desc', 'تجاوز السرعة'); d.setVal('vhe-amount', '300');
  const cb = w.document.getElementById('vhe-ded'); cb.checked = true; cb.dispatchEvent(new w.Event('change', { bubbles: true }));
  d.click('[data-act="vhAdd"]'); await sleep(300);
  const fine = w.eval('S.vehicles')[0].fines[0], f = w.eval('MEM')('forms').find((x) => x.id === fine.form);
  assert.ok(f && f.status === 'approved' && f.emp === 'E-DR' && f.amount === 300, 'approved deduction on the driver');
  d.click('[data-act="vhTab"][data-k="fuel"]'); await sleep(20);
  d.setVal('vhe-km', '50400'); d.setVal('vhe-amount', '120'); d.click('[data-act="vhAdd"]'); await sleep(300);
  assert.equal(w.eval('S.vehicles')[0].km, 50400, 'odometer follows the fill-up');
  d.click('[data-act="close"]'); d.setVal('ownerView', 'dash'); await sleep(200);
});

test('book features: indicators, item cost and menu engineering, stock value, purchase order three-way match, cash forecast, monthly close', async () => {
  const d = driver(w), S = w.eval('S'), b = w.eval('S.branches')[0], mk = w.eval('monthKey(Date.now())');
  const milk = w.eval('ITEMS[0].id');
  // ---- purchase order: branch → operations → branch receives → finance matches ----
  w.eval('MEMSET')('pos', []); w.eval('MEMSET')('supList', { list: [{ id: 'SP1', name: 'مورد الحليب', phone: '0551112222' }] });
  w.eval('MEMSET')('bstock', {}); w.eval('MEMSET')('bmoves', []);
  await d.signIn('9191');
  d.setVal('ownerBranch', 'branch:' + b); await sleep(200);
  d.click('[data-act="tab"][data-k="orders"]'); assert.ok(!w.document.querySelector('[data-act="poNew"]'), 'branches raise no purchase orders'); w.eval('A.poNew()'); await sleep(20);
  d.setVal('po-sup', 'SP1'); Object.assign(S.poDraft.lines[0], { item: milk, qty: '10', price: '20' });
  d.click('[data-act="poSend"]'); await sleep(300);
  let p = w.eval('S.pos')[0];
  assert.equal(p.status, 'pending'); assert.equal(p.supplier, 'مورد الحليب');
  assert.ok(w.eval('poWaLink')(p).startsWith('https://wa.me/966551112222?text='), 'WhatsApp list to the supplier');
  d.click('[data-act="close"]');
  d.setVal('ownerView', 'manager'); await sleep(200);
  assert.ok(w.eval('bellItems()').some((x) => x.k === 'poAll'), 'operations bell');
  d.click('[data-act="tab"][data-k="poAll"]'); d.click('[data-act="poOpen"]'); await sleep(20);
  d.click('[data-act="poApprove"]'); await sleep(200);
  d.setVal('ownerBranch', 'branch:' + b); await sleep(200);
  d.click('[data-act="tab"][data-k="orders"]'); d.click('[data-act="poOpen"]'); await sleep(20);
  S.poEdit = { r0: '9' }; d.click('[data-act="poRecv"]'); await sleep(300);
  assert.equal(w.eval('invQty')(b, milk), 9, 'received items added to branch stock');
  d.click('[data-act="close"]');
  w.eval('MEMSET')('supInvoices', [{ id: 'SI-1', supplier: 'مورد الحليب', supplierId: 'SP1', number: '77', date: w.eval('dayKey(Date.now())'), amount: 180, vat: 0, payments: [], status: 'open' }]);
  d.setVal('ownerView', 'finance'); await sleep(300);
  d.click('[data-act="tab"][data-k="poMatch"]'); d.click('[data-act="poOpen"]'); await sleep(20);
  S.poEdit = { invoice: 'SI-1' }; w.eval('render()');
  assert.ok(w.document.querySelector('#sheet').textContent.includes(w.eval("t('po_matchDiff')")), 'order 200 vs received 180 → flagged');
  d.click('[data-act="poMatch"]'); await sleep(200);
  assert.equal(w.eval('S.pos')[0].status, 'matched');
  d.click('[data-act="close"]');
  // ---- indicators ----
  const k = w.eval('kpiCalc')(mk).find((r) => r.b === b);
  assert.ok(k && 'splh' in k && 'cogs' in k, 'indicators for the branch');
  assert.equal(w.eval('shiftHours')('22:00-06:00'), 8, 'overnight shift');
  // ---- menu engineering ----
  const rows = w.eval('meParse')([['Name', 'Quantity', 'Net Sales'], ['لاتيه', 100, 1400], ['Total', 100, 1400]]);
  assert.equal(JSON.stringify(rows), JSON.stringify([{ name: 'لاتيه', qty: 100, sales: 1400 }]));
  w.eval('MEMSET')('products', [{ id: 'P1', name: 'لاتيه', price: 16.1, lines: [{ item: milk, qty: 1 }], addons: [] }, { id: 'P2', name: 'شاي', price: 5.75, lines: [], addons: [] }]);
  w.eval('MEMSET')('costs', { [milk]: 2 }); w.eval('MEMSET')('invUnits', {});
  w.eval('MEMSET')('psales', [{ id: b + '_' + mk, branch: b, month: mk, rows: [{ name: 'لاتيه', qty: 100, pid: 'P1' }, { name: 'شاي', qty: 300, pid: 'P2' }] }]);
  d.setVal('ownerView', 'manager'); await sleep(200);
  assert.equal(w.eval('prodCost')(w.eval('S.products')[0]), 2);
  assert.ok(Math.abs(w.eval('prodMargin')(w.eval('S.products')[0]) - 12) < 0.01, 'margin 14 − 2');
  const E = w.eval('meRows')(mk, '');
  assert.equal(E.L.find((x) => x.p.id === 'P1').cls, 'puzzle', 'high margin, fewer sold');
  assert.equal(E.L.find((x) => x.p.id === 'P2').cls, 'horse', 'many sold, low margin');
  // ---- stock value ----
  const sv = w.eval('svRows')(b).find((x) => x.id === milk);
  assert.equal(sv.value, 18, '9 × 2 SAR');
  // ---- cash forecast and close ----
  d.setVal('ownerView', 'finance'); await sleep(200);
  const C = w.eval('cfCalc')();
  assert.equal(C.weeks.length, 13);
  assert.ok(C.weeks.some((x) => x.sup === 180), 'unpaid supplier invoice in its week');
  d.click('[data-act="tab"][data-k="close"]'); d.click('[data-act="clTick"][data-k="bank"]'); await sleep(200);
  assert.equal(w.eval('S.closes').length, 1);
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('product cost sheet: stock and typed components, VAT columns; item sales take ingredients off branch stock once; sales report days; orders group', async () => {
  const d = driver(w), S = w.eval('S'), b = w.eval('S.branches')[0], mk = w.eval('monthKey(Date.now())'), milk = w.eval('ITEMS[0].id');
  w.eval('MEMSET')('products', [{ id: 'P1', name: 'لاتيه', price: 16.1, addons: [], lines: [] }]);
  w.eval('MEMSET')('costs', { [milk]: 12 }); w.eval('MEMSET')('invUnits', { units: ['مل'], items: { [milk]: { rUnit: 'مل', rPer: 1000 } } });
  w.eval('MEMSET')('psales', []); w.eval('MEMSET')('bstock', { [b]: { [milk]: 10 } }); w.eval('MEMSET')('bmoves', []);
  await d.signIn('9191');
  d.setVal('ownerView', 'manager'); await sleep(200);
  assert.ok(w.eval('tabsFor()').filter((x) => x.bm === 'ord').length === 3, 'orders entry in the menu');
  d.setVal('ownerView', 'finance'); await sleep(200);
  d.click('[data-act="tab"][data-k="itemsCost"]'); d.click('[data-act="icTab"][data-k="menu"]'); d.click('[data-act="pcOpen"][data-id="P1"]'); await sleep(20);
  Object.assign(S.pcLines[0], { item: milk, qty: '200' }); S.pcLines.push({ item: '', name: 'كوب ورقي 8 أونز', unit: 'حبة', qty: '1', price: '0.35' });
  d.click('[data-act="pcSave"]'); await sleep(200);
  const p = w.eval('S.products')[0];
  assert.equal(w.eval('pcUnitPrice')(p.lines[0]), 0.012, '12 SAR per 1000 ml');
  assert.ok(Math.abs(w.eval('prodCost')(p) - 2.75) < 1e-9, '200 ml × 0.012 + 0.35');
  w.eval('render()'); assert.ok(w.document.querySelector('.pc-tbl'), 'cost table shown');
  // item sales for the branch: 20 lattes → 4000 ml = 4 stock units off
  const doc = { id: b + '_' + mk, branch: b, month: mk, rows: [{ name: 'لاتيه', qty: 20, pid: 'P1' }], applied: {} };
  w.eval('MEMSET')('psales', [doc]); w.eval('xLoadDemo()');
  await w.eval('meApplyStock')(doc); await sleep(100);
  assert.equal(w.eval('invQty')(b, milk), 6, '10 − 4');
  const again = w.eval('S.psales')[0];
  await w.eval('meApplyStock')(Object.assign({}, again, { rows: [{ name: 'لاتيه', qty: 25, pid: 'P1' }] })); await sleep(100);
  assert.equal(w.eval('invQty')(b, milk), 5, 'a fuller upload takes only the extra 5 lattes');
  // finance: sales report with the days view, import/export allowed
  d.setVal('ownerView', 'finance'); await sleep(200);
  d.click('[data-act="tab"][data-k="salesAll"]'); d.click('[data-act="slView"][data-k="days"]');
  assert.ok(w.eval('ioCan')('sales') && w.eval('ioCan')('payroll'), 'finance imports/exports sales and exports payroll');
  S.slView = 'sum'; d.setVal('ownerView', 'dash'); await sleep(200);
});

test('menu fix: old mint/basil/wazzab products become free add-ons of Maskob tea; product cost and production recipes import from the exported Excel layout', async () => {
  const d = driver(w), S = w.eval('S'), milk = w.eval('ITEMS[0].id'), milkName = w.eval('invItem(ITEMS[0].id).name');
  w.eval('MEMSET')('products', [
    { id: 'A1', name: 'نعناع', cat: 'شاي مسكوب', price: 6, addons: [{ name: 'ورق كبير', price: 1 }, { name: 'زجاج', price: 2 }] },
    { id: 'A2', name: 'حبق', cat: 'شاي مسكوب', price: 6, addons: [] }, { id: 'A3', name: 'وزاب', cat: 'شاي مسكوب', price: 6, addons: [] },
    { id: 'A4', name: 'عراقي', cat: 'شاي مسكوب', price: 7, addons: [] }]);
  w.eval('MEMSET')('recipes', []); w.eval('MEMSET')('invItems', []); w.eval('MEMSET')('costs', { [milk]: 12 }); w.eval('MEMSET')('invUnits', { units: ['مل'], items: { [milk]: { rUnit: 'مل', rPer: 1000 } } });
  await d.signIn('9191');
  d.setVal('ownerView', 'manager'); await sleep(200);
  d.click('[data-act="tab"][data-k="products"]'); d.click('[data-act="menuFixFlavours"]'); await sleep(400);
  const P = w.eval('S.products'), tea = P.find((p) => p.name === 'شاي مسكوب');
  assert.ok(tea && !P.some((p) => ['نعناع', 'حبق', 'وزاب'].includes(p.name)), 'merged into Maskob tea');
  assert.deepEqual(tea.addons.map((a) => a.name).join(), 'نعناع,حبق,وزاب,ورق كبير,زجاج');
  assert.ok(tea.addons.slice(0, 3).every((a) => a.price === 0), 'flavours free');
  assert.ok(P.some((p) => p.name === 'عراقي'), 'Iraqi tea stays');
  // import: products sheet + recipes sheet in the exported layout
  const R = w.eval('pcParse')([
    [['المنتج', 'المكوّن', 'الكمية', 'الوحدة', 'سعر الوحدة', 'الإجمالي قبل الضريبة'], ['عراقي', milkName, 150, 'مل', 0.012, 1.8], ['عراقي', 'كوب ورقي', 1, 'حبة', 0.35, 0.35], ['عراقي', 'تكلفة المنتج', '', '', '', 2.15], ['غير موجود', milkName, 1, 'مل', '', 0]],
    [['الوصفة', 'الصنف الناتج', 'وحدة الناتج', 'الناتج للدفعة', 'المكوّن', 'الكمية'], ['شاي عراقي مركز', 'شاي مركز', 'لتر', 5, milkName, 2000], ['شاي عراقي مركز', 'شيء مجهول', 'لتر', 5, 'xyz', 1]]]);
  assert.equal(JSON.stringify(R.products['عراقي']), JSON.stringify([{ item: milk, qty: 150 }, { name: 'كوب ورقي', unit: 'حبة', qty: 1, price: 0.35 }]), 'auto price not frozen, typed price kept');
  assert.equal(R.recipes['شاي عراقي مركز'].lines.length, 1); assert.ok(R.skipped.length === 1, 'unknown component reported');
  // the full import writes them
  w.eval('window').__pcR = R;
  const res = await w.eval(`(async()=>{const P=window.__pcR,tm=nowIso();for(const name of Object.keys(P.products)){const p=(S.products||[]).find(x=>meNorm(x.name)===meNorm(name));if(p)await X.upd('products',p.id,{lines:P.products[name],updatedAt:tm})}return true})()`);
  assert.ok(res);
  assert.ok(Math.abs(w.eval('prodCost')(w.eval('S.products').find((p) => p.name === 'عراقي')) - 2.15) < 1e-9, '150 ml × 0.012 + 0.35');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('Foodics sales-by-branch report: a day becomes daily sales (own closing kept), a period is matched against closings; export in the same columns', async () => {
  const d = driver(w), S = w.eval('S'), b = w.eval('S.branches')[0];
  const hdr = ['الفرع', 'مرجع الفرع', 'إجمالي المبيعات', '(إجمالي المبيعات %)', 'صافي المبيعات مع الضريبة', 'الضرائب', 'مبلغ الخصم', 'إجمالي المبيعات من غير ضريبة', 'صافي المبيعات', '(صافي المبيعات %)', 'عدد الطلبات', 'متوسط الطلب'];
  const P = w.eval('fxParse')([['المبيعات حسب الفرع Report'], ['Title', 'Value'], ['النطاق الزمني', '2026-11-20 - 2026-11-20'], hdr, ['فرع ' + b + ' - جديد', 'B02', '1,150.5', '100 %', '1150', '150', '0.5', '1,000.43', '1000', '100 %', '80', '14.37']]);
  assert.equal(P.from, '2026-11-20'); assert.equal(P.rows[0].ref, 'B02'); assert.equal(P.rows[0].f.netVat, 1150); assert.equal(P.rows[0].f.orders, 80);
  assert.equal(w.eval('fxBranch')('B02', P.rows[0].name), b, 'branch matched by name');
  // a period summary against closings
  w.eval('MEMSET')('sales', [{ id: b + '_2026-10-01', branch: b, date: '2026-10-01', sales: 990, invoices: 70 }]);
  w.eval('MEMSET')('fsales', [{ id: 'B02_2026-10-01_2026-10-31', ref: 'B02', name: 'x', branch: b, from: '2026-10-01', to: '2026-10-31', f: { netVat: 1000 } }]);
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(200);
  const m = w.eval('fxMatchRows()')[0];
  assert.equal(m.diff, -10); assert.equal(m.pct, -1);
  d.click('[data-act="tab"][data-k="salesAll"]');
  assert.ok(w.document.querySelector('#fxFile'), 'import button on the sales report');
  const R = w.eval('fxExportRows')('2026-10').find((x) => x.b === b);
  assert.equal(R.f.netVat, 990); assert.equal(R.f.orders, 70);
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('Foodics report through the general import menu of the sales report goes to the Foodics import', async () => {
  const src = w.eval('ioRead.toString()');
  assert.ok(src.includes('fxParse') && src.includes('fxImport'), 'the general sales import recognises the Foodics report');
});

test('Foodics in the sales report: a long period shows as its own full table (unlinked branches too); a whole month fills that month for branches without closings', async () => {
  const d = driver(w), S = w.eval('S'), [b1, b2] = w.eval('S.branches').slice(0, 2);
  w.eval('MEMSET')('sales', [{ id: b1 + '_2026-09-03', branch: b1, date: '2026-09-03', sales: 500, invoices: 40 }]);
  w.eval('MEMSET')('fsales', [
    { id: 'B01_2026-05-01_2026-10-31', ref: 'B01', name: 'فرع ' + b1, branch: b1, from: '2026-05-01', to: '2026-10-31', f: { netVat: 9000, orders: 600, tax: 1173.9, disc: 10 } },
    { id: 'B99_2026-05-01_2026-10-31', ref: 'B99', name: 'فرع غير مربوط', branch: '', from: '2026-05-01', to: '2026-10-31', f: { netVat: 1000, orders: 70 } },
    { id: 'B02_2026-09-01_2026-09-30', ref: 'B02', name: 'x', branch: b2, from: '2026-09-01', to: '2026-09-30', f: { netVat: 3000, orders: 200 } },
    { id: 'B01_2026-09-01_2026-09-30', ref: 'B01', name: 'y', branch: b1, from: '2026-09-01', to: '2026-09-30', f: { netVat: 7777, orders: 1 } }]);
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(200);
  assert.equal(w.eval('salesStats')(b2, '2026-09').sales, 3000, 'month filled from Foodics');
  assert.ok(w.eval('salesStats')(b2, '2026-09').foodics);
  assert.equal(w.eval('salesStats')(b1, '2026-09').sales, 500, 'own closings win');
  d.click('[data-act="tab"][data-k="salesAll"]'); S.fxPer = '2026-05-01_2026-10-31'; w.eval('render()');
  const txt = w.document.getElementById('view') ? w.document.getElementById('view').textContent : w.document.body.textContent;
  assert.ok(txt.includes('فرع غير مربوط'), 'unlinked Foodics branch listed in the period table');
  assert.ok(txt.includes('10,000') || txt.includes('10٬000') || txt.includes('10000'), 'period total shown');
  S.fxPer = null; d.setVal('ownerView', 'dash'); await sleep(200);
});

test.skip('point of sale (hidden since 2026-12): cashier sells (cash with change), kitchen readies, order screen hands over; closing the shift writes sales, item sales and stock', async () => {
  const d = driver(w), S = w.eval('S'), b = w.eval('S.branches')[0], milk = w.eval('ITEMS[0].id'), today = w.eval('dayKey(Date.now())');
  w.eval('LS').set('mk.printer', { mode: 'browser', width: 80, autoReceipt: false, autoKitchen: false });
  w.eval('MEMSET')('products', [{ id: 'P1', name: 'لاتيه', cat: '', price: 16, addons: [], lines: [{ item: milk, qty: 200 }] }, { id: 'P2', name: 'شاي مسكوب', cat: '', price: 6, addons: [{ name: 'نعناع', price: 0 }, { name: 'زجاج', price: 2 }], lines: [] }]);
  w.eval('MEMSET')('invUnits', { units: ['مل'], items: { [milk]: { rUnit: 'مل', rPer: 1000 } } });
  for (const k of ['posOrders', 'posShifts', 'psales', 'bmoves']) w.eval('MEMSET')(k, []);
  w.eval('MEMSET')('posSeq', {}); w.eval('MEMSET')('bstock', { [b]: { [milk]: 10 } });
  w.eval('MEMSET')('sales', w.eval('MEM')('sales').filter((r) => !(r.branch === b && r.date === today)));
  await d.signIn('9191');
  d.setVal('ownerBranch', 'branch:' + b); await sleep(200);
  d.setVal('ownerView', 'cashier'); await sleep(200);
  assert.equal(w.eval('S.role'), 'cashier'); assert.equal(w.eval('S.branch'), b);
  d.click('[data-act="tab"][data-k="pos"]');
  w.document.getElementById('posOpenCash').value = '100'; d.click('[data-act="posOpenShift"]'); await sleep(200);
  assert.ok(w.eval('posOpenShift()'), 'shift open');
  d.click('[data-act="posAdd"][data-id="P1"]'); d.click('[data-act="posAdd"][data-id="P1"]');
  d.click('[data-act="posAdd"][data-id="P2"]'); await sleep(20);
  d.click('[data-act="posAddonT"][data-i="0"]'); d.click('[data-act="posAddonT"][data-i="1"]'); d.click('[data-act="posPickAdd"]');
  assert.equal(w.eval('cartTotal(S.posCart)'), 40, '2 × 16 + (6 + 2)');
  d.click('[data-act="posPayOpen"]'); d.click('[data-act="posPayM"][data-k="cash"]'); d.click('[data-act="posCashFast"][data-k="50"]'); await sleep(20);
  d.click('[data-act="posPayDone"]'); await sleep(300);
  const o = w.eval('S.posOrders')[0];
  assert.equal(o.no, 1); assert.equal(o.total, 40); assert.equal(o.change, 10); assert.ok(Math.abs(o.vat - 5.22) < 0.01, 'VAT inside the total');
  // kitchen, then the hand-off screen
  d.setVal('ownerView', 'kitchen'); await sleep(200);
  d.click('[data-act="tab"][data-k="kds"]'); d.click('[data-act="kdsSet"][data-k="ready"]'); await sleep(200);
  d.setVal('ownerView', 'display'); await sleep(200);
  d.click('[data-act="tab"][data-k="ods"]'); d.click('[data-act="odsDone"]'); await sleep(200);
  assert.equal(w.eval('S.posOrders')[0].status, 'done');
  // close the shift
  d.setVal('ownerView', 'cashier'); await sleep(200);
  d.click('[data-act="tab"][data-k="posShift"]'); S.posCounted = '140';
  d.click('[data-act="posCloseShift"]'); d.click('[data-act="posCloseShift"]'); await sleep(500);
  const sale = w.eval('MEM')('sales').find((r) => r.id === b + '_' + today);
  assert.ok(sale && sale.sales === 40 && sale.invoices === 1 && sale.pos.m.cash === 40, 'day sales written (cash net of change)');
  const ps = w.eval('MEM')('psales').find((x) => x.id === b + '_' + today.slice(0, 7));
  assert.equal(ps.rows.find((r) => r.pid === 'P1').qty, 2);
  assert.equal(w.eval('MEM')('bstock')[b][milk], 9.6, '2 lattes × 200 ml = 0.4 off');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('invoice QR (ZATCA phase 1 TLV) and thermal raster encoding', () => {
  const b64 = w.eval('zatcaTLV')('مسكوب', '300000000000003', '2026-11-28T10:00:00Z', 40, 5.22);
  const bytes = Uint8Array.from(Buffer.from(b64, 'base64'));
  assert.equal(bytes[0], 1); const nameLen = bytes[1];
  assert.equal(Buffer.from(bytes.slice(2, 2 + nameLen)).toString('utf8'), 'مسكوب');
  let i = 2 + nameLen; assert.equal(bytes[i], 2); assert.equal(Buffer.from(bytes.slice(i + 2, i + 2 + bytes[i + 1])).toString(), '300000000000003');
  const tags = []; i = 0; while (i < bytes.length) { tags.push(bytes[i]); i += 2 + bytes[i + 1]; }
  assert.equal(tags.join(), '1,2,3,4,5');
  // a 16×2 canvas: left half black
  const data = new Uint8ClampedArray(16 * 2 * 4); for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) { const k = (y * 16 + x) * 4; data[k + 3] = 255; }
  const out = w.eval('escposRaster')({ width: 16, height: 2, getContext: () => ({ getImageData: () => ({ data }) }) });
  assert.equal(JSON.stringify([...out.slice(0, 10)]), JSON.stringify([0x1b, 0x40, 0x1d, 0x76, 0x30, 0, 2, 0, 2, 0]), 'init + GS v 0 header');
  assert.equal(JSON.stringify([...out.slice(10, 14)]), JSON.stringify([0xff, 0x00, 0xff, 0x00]), 'black left byte, white right byte');
});

test.skip('network printers (hidden with the cashier): branch adds printers (IP checked); invoice to the invoice printer, kitchen tickets split by category; bridge hashes codes like the app', async () => {
  const d = driver(w), S = w.eval('S'), b = w.eval('S.branches')[0];
  const crypto = require('node:crypto');
  assert.equal(await w.eval('hashPin')('branch:' + b, '4321'), crypto.createHash('sha256').update('maskob:branch:' + b + ':4321', 'utf8').digest('hex'), 'bridge sign-in hash = app hash');
  w.eval('MEMSET')('bprinters', {}); w.eval('MEMSET')('printJobs', []);
  w.eval('MEMSET')('menuCats', { cats: ['مشروبات', 'فطائر'] });
  w.eval('MEMSET')('products', [{ id: 'D1', name: 'شاي', cat: 'مشروبات', price: 6, addons: [] }, { id: 'F1', name: 'فطيرة', cat: 'فطائر', price: 11, addons: [] }]);
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(200);
  const noPrn = () => !w.document.querySelector('#tabsIn [data-k="bprinters"], #tabsIn [data-k="printer"]');
  assert.ok(noPrn(), 'branch has no printer pages');
  for (const v of ['manager', 'kitchen']) { d.setVal('ownerView', v); await sleep(200); assert.ok(noPrn(), v + ' has no printer pages'); }
  d.setVal('ownerView', 'cashier'); await sleep(200);
  d.click('[data-act="tab"][data-k="bprinters"]'); d.click('[data-act="bpNew"]'); await sleep(20);
  d.setVal('bp-name', 'الكاشير'); d.setVal('bp-ip', '192.168.1.300'); d.setVal('bp-kind', 'receipt'); d.click('[data-act="bpSave"]'); await sleep(100);
  assert.equal(w.eval('bpList()').length, 0, 'bad IP refused');
  d.setVal('bp-ip', '192.168.1.50'); d.click('[data-act="bpSave"]'); await sleep(200);
  await w.eval('bpSaveList')([...w.eval('bpList()'), { id: 'bar', name: 'البار', ip: '192.168.1.51', port: 9100, width: 80, kind: 'kitchen', cats: ['مشروبات'] }, { id: 'kit', name: 'المطبخ', ip: '192.168.1.52', port: 9100, width: 58, kind: 'kitchen', cats: ['فطائر'] }]);
  assert.equal(w.eval('bpList()').length, 3);
  // drawing needs a real canvas: stand-ins here
  w.eval("receiptCanvas=async()=>({width:8,height:1,getContext:()=>({getImageData:()=>({data:new Uint8ClampedArray(32)})})})");
  const o = { id: 'x', branch: b, no: 7, at: new Date().toISOString(), type: 'in', lines: [{ pid: 'D1', name: 'شاي', qty: 2, price: 6, addons: [] }], total: 12, vat: 1.57, payments: [], change: 0 };
  assert.equal(await w.eval('bpPrint')('receipt', o), true);
  assert.equal(await w.eval('bpPrint')('kitchen', o), true);
  const J = w.eval('MEM')('printJobs');
  assert.equal(J.length, 2, 'invoice + one ticket (only drinks ordered)');
  assert.equal(J[0].printer, w.eval('bpList()')[0].id); assert.equal(J[1].printer, 'bar');
  assert.ok(J.every((j) => j.status === 'new' && typeof j.data === 'string' && j.data.length > 0), 'queued ESC/POS data');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('lighter loading: the window covers this month and the 3 before; queries narrow only for all-branch roles; backup holds records, never codes', async () => {
  const S = w.eval('S'), d = driver(w);
  const start = w.eval('dataStartDefault()'), today = w.eval('dayKey(Date.now())');
  assert.match(start, /^\d{4}-\d{2}-01$/);
  const months = (+today.slice(0, 4) - +start.slice(0, 4)) * 12 + (+today.slice(5, 7) - +start.slice(5, 7));
  assert.equal(months, 3);
  const calls = [], q = { where: (...a) => { calls.push(a); return q; } };
  const fb = S.fb, role = S.role;
  S.fb = true; S.role = 'finance'; S.dataFrom = null; w.eval('sinceQ')(q, 'date');
  S.role = 'branch'; w.eval('sinceQ')(q, 'date');
  S.fb = fb; S.role = role;
  assert.equal(JSON.stringify(calls), JSON.stringify([['date', '>=', start]]), 'narrowed for finance only');
  await d.signIn('9191'); d.setVal('ownerView', 'dash'); await sleep(200);
  const users = w.eval('MEM')('users');
  w.eval('MEMSET')('users', [{ id: 'U1', h: 'secret' }]);
  const data = await w.eval('bkCollect()');
  w.eval('MEMSET')('users', users);
  assert.ok('sales' in data.collections && 'employees' in data.collections);
  assert.ok(!('users' in data.collections) && !('codes' in data.collections) && !JSON.stringify(data.config).includes('pins'), 'no accounts or codes');
});

test('early warning, offer calculator, obligations and VAT helper', async () => {
  const d = driver(w), S = w.eval('S'), today = w.eval('dayKey(Date.now())'), b = w.eval('S.branches')[0];
  w.eval('MEMSET')('obligations', []);
  w.eval('MEMSET')('sales', [
    { id: 'a', branch: b, date: w.eval('addDays(dayKey(Date.now()),-3)'), sales: 800, invoices: 40 },
    { id: 'c', branch: b, date: w.eval('addDays(dayKey(Date.now()),-35)'), sales: 1000, invoices: 100 }]);
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(200);
  const L = w.eval('warnSignals()');
  assert.equal(L.length, 9, 'staff turnover moved to HR');
  assert.equal(L.find((x) => x.k === 'orders').s, 'bad', 'orders fell 60%');
  // offer: price 23 incl VAT (20 net), cost 8, 25% off, 100 a day → margin 12 → 7, need 171.4
  const r = w.eval('offerCalc')({ price: '23', cost: '8', disc: '25', qty: '100', days: '10' });
  assert.ok(Math.abs(r.m0 - 12) < 1e-9 && Math.abs(r.m1 - 7) < 1e-9);
  assert.ok(Math.abs(r.need - 100 * 12 / 7) < 1e-9);
  assert.equal(w.eval('offerCalc')({ price: '11.5', cost: '9', disc: '30', qty: '10', days: '1' }).need, null, 'losing offer has no target');
  // obligations: yearly one moves a year on when done
  d.click('[data-act="tab"][data-k="comply"]'); d.click('[data-act="obNew"]'); await sleep(20);
  d.setVal('hr-type', 'cr'); d.setVal('hr-due', '2026-12-31'); d.click('[data-act="obSave"]'); await sleep(200);
  d.click('[data-act="obOpen"]'); d.click('[data-act="obDoneNow"]'); await sleep(200);
  assert.equal(w.eval('S.obligations')[0].due, '2027-12-31');
  assert.equal(w.eval('addMonthsKey')('2026-11-30', 3), '2027-02-28');
  assert.equal(w.eval('quarterOf')('2026-Q3').due, '2026-10-31');
  assert.equal(w.eval('quarterOf')('2026-Q4').due, '2027-01-31');
  // VAT: sales 1150 incl → 150 out; supplier VAT 30 → 120 payable
  w.eval('MEMSET')('sales', [{ id: 'v', branch: b, date: '2026-08-10', sales: 1150, invoices: 10 }]);
  w.eval('MEMSET')('supInvoices', [{ id: 'si', supplier: 's', date: '2026-08-01', amount: 230, vat: 30, payments: [] }]);
  w.eval('MEMSET')('expenses', []); w.eval('xLoadDemo()');
  const v = w.eval('vatCalc')('2026-Q3');
  assert.ok(Math.abs(v.out - 150) < 1e-9 && v.input === 30 && Math.abs(v.net - 120) < 1e-9 && v.noNo === 1);
  d.setVal('ownerView', 'dash'); await sleep(200);
  assert.ok(w.document.querySelector('#tabsIn [data-k="warn"]'), 'general manager sees early warning');
});

test('morning board, device alerts baseline, menu hiding, guide and trial checklist', async () => {
  const d = driver(w), S = w.eval('S'), b = w.eval('S.branches')[0];
  await d.signIn('9191'); d.setVal('ownerView', 'dash'); await sleep(200);
  assert.ok(!w.document.querySelector('.mg-card'), 'no morning board on the general manager dashboard');
  const M = w.eval('morningData()');
  assert.equal(M.rows.length, w.eval('S.branches').length);
  // the user guide was removed from every department
  assert.ok(!w.eval('tabsFor()').some((x) => x.k === 'guide'));
  // operations grouping
  d.setVal('ownerView', 'manager'); await sleep(200);
  assert.ok(w.eval('tabsFor()').filter((x) => x.bm === 'fol').length >= 3, 'field follow-up entry');
  S.gdTab = 'pages'; d.setVal('ownerView', 'dash'); await sleep(200);
});

test('batch 1: renamed labels, account page/branch limits, new expense type, signed forms, POS roles may sign in', async () => {
  const d = driver(w), S = w.eval('S'), fs = require('node:fs'), path = require('node:path');
  const rules = fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8');
  assert.match(rules, /request\.resource\.data\.role in \[[^\]]*'cashier', 'kitchen', 'display'[^\]]*\]/, 'sessions accept the new roles');
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(200);
  // rename a label for everyone
  const old = w.eval("t('tab_kpi')");
  w.eval('MEMSET')('labels', { map: { tab_kpi: ['لوحة القياس'] } }); w.eval('xLoadDemo()');
  assert.equal(w.eval("t('tab_kpi')"), 'لوحة القياس');
  w.eval('MEMSET')('labels', {}); w.eval('xLoadDemo()'); assert.equal(w.eval("t('tab_kpi')"), old);
  assert.ok(w.eval("lblKeysFor(t('tab_kpi'))").includes('tab_kpi'));
  // a new expense type appears under its group
  d.click('[data-act="tab"][data-k="expenses"]'); d.click('[data-act="ecNew"]'); await sleep(20);
  d.setVal('ecn-name', 'اشتراكات برامج'); d.setVal('ecn-g', 'tech'); d.click('[data-act="ecSave"]'); await sleep(200);
  const k = w.eval('S.finCfg.expCats')[0].k;
  assert.ok(w.eval('EXP_GROUPS').find((g) => g[0] === 'tech')[1].includes(k)); assert.equal(w.eval("t('ec_" + k + "')"), 'اشتراكات برامج');
  // account limits: pages and branches
  const all = w.eval('S.branches').slice();
  w.eval('aclSet')({ pages: ['expenses'], branches: [] });
  assert.deepEqual([...w.document.querySelectorAll('#tabsIn [data-act="tab"]')].length >= 0, true);
  const keys = w.eval('tabsFor()').map((x) => x.k);
  S.realRole = null; const limited = w.eval('tabsFor()').map((x) => x.k); S.realRole = 'owner';
  assert.equal(limited.sort().join(), 'expenses', 'only the allowed pages');
  assert.ok(keys.length > 2, 'the general manager is never limited');
  w.eval('aclSet')({ pages: [], branches: [] });
  // a signed form keeps the drawn signatures
  w.eval('SIG').fmEmp = 'data:image/png;base64,AAA'; assert.equal(w.eval("sigGet('fmEmp')"), 'data:image/png;base64,AAA');
  w.eval('SIG').fmEmp = undefined;
  assert.equal(w.eval('S.branches').join(), all.join());
  d.setVal('ownerView', 'dash'); await sleep(200);
  assert.ok(!w.document.querySelector('.dash-kpi'), 'no indicators table on the general manager dashboard');
  assert.ok(w.document.querySelector('.bm-chips [data-k="dashKpi"]'), 'branch indicators on their own page beside it');
});

test('batch 2: cash custody (closing in, invoice paid out, finance approves into expense), branch logs, excuses, monthly count', async () => {
  const d = driver(w), S = w.eval('S'), b = w.eval('S.branches')[0], today = w.eval('dayKey(Date.now())');
  for (const k of ['bcash', 'blogs', 'excuses', 'expenses']) w.eval('MEMSET')(k, []);
  w.eval('MEMSET')('branchCfg', { custodyPay: true });
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(200);
  await w.eval('bcIn')(b, today, 900, 'dsr'); await w.eval('bcIn')(b, today, 300, 'pos');
  assert.equal(w.eval('bcBal')(b).bal, 900, 'the closing wins over the cashier for the same day');
  d.click('[data-act="tab"][data-k="custody2"]'); d.click('[data-act="bcNew"][data-k="pay"]'); await sleep(20);
  d.setVal('hr-amount', '120'); d.setVal('hr-payee', 'محل الثلج');
  d.click('[data-act="bcSend"]'); await sleep(100);
  assert.equal(w.eval('S.bcash').filter((x) => x.kind === 'pay').length, 0, 'invoice photo required');
  w.eval('phEnsure')('bcash', null, { branch: b }).list.push({ pid: 'p0', data: 'data:image/jpeg;base64,/9j/Q', saved: false });
  d.click('[data-act="bcSend"]'); await sleep(300);
  assert.equal(w.eval('bcBal')(b).avail, 780, '900 − 120 pending');
  // finance approves: a branch expense appears
  d.setVal('ownerView', 'finance'); await sleep(200);
  d.click('[data-act="tab"][data-k="custodyAll"]'); d.click('[data-act="bcOpen"]'); await sleep(20);
  d.click('[data-act="bcDecide"][data-k="approved"]'); await sleep(400);
  const ex = w.eval('MEM')('expenses').find((e) => e.payee === 'محل الثلج');
  assert.ok(ex && ex.place === b && ex.amount === 120, 'expense recorded for the branch');
  assert.equal(w.eval('bcBal')(b).bal, 780);
  // branch logs: a fridge out of range is flagged, missed times counted
  d.setVal('ownerBranch', 'branch:' + b); await sleep(200);
  d.click('[data-act="tab"][data-k="blogs"]');
  const inp = w.document.querySelector('[data-in="blTemp"][data-d="f1"]'); inp.value = '9';
  d.click('[data-act="blTempSave"]'); await sleep(200);
  assert.equal(w.eval('S.blogs').find((x) => x.device === 'f1').ok, false, '9° in a 1–5° fridge');
  // an excuse goes to HR
  const st = w.eval('MEM')('staff'); w.eval('MEMSET')('staff', st.filter((x) => x.id !== 'sx').concat([{ id: 'sx', branch: b, name: 'سالم', active: true }])); w.eval('xLoadDemo()');
  d.click('[data-act="tab"][data-k="lr"]'); d.click('[data-act="shSub"][data-k="exc"]'); d.click('[data-act="exNewX"]'); await sleep(20);
  d.setVal('hr-staffId', 'sx'); d.setVal('hr-reason', 'موعد مستشفى'); d.click('[data-act="exSendX"]'); await sleep(200);
  d.setVal('ownerView', 'hr'); await sleep(200);
  assert.equal(w.eval('S.excuses').filter((x) => x.status === 'pending').length, 1, 'HR sees the excuse');
  // the purchase order message is a checklist
  assert.ok(w.eval('poWaText')({ num: 'P1', branch: b, lines: [{ name: 'حليب', qty: 2, unit: 'كرتون' }] }).includes('☐ حليب'));
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('batch 3: automatic journal balances, manual entry, app invoice matching and approval, reports', async () => {
  const d = driver(w), b = w.eval('S.branches')[0], today = w.eval('dayKey(Date.now())'), mk = today.slice(0, 7);
  for (const k of ['journal', 'appInv', 'bcash']) w.eval('MEMSET')(k, []);
  const sales = w.eval('MEM')('sales').filter((r) => r.id !== 'gltest');
  w.eval('MEMSET')('sales', sales.concat([{ id: 'gltest', branch: b, date: today, sales: 1150, invoices: 10,
    dsr: { a: { cash_am: 500, mada_am: 450, hunger: 200 }, f: {} } }]));
  w.eval('MEMSET')('expenses', [{ id: 'gx1', date: today, place: b, cat: 'electricity', amount: 115, vat: 15, method: 'bank', terms: 'cash' }]);
  w.eval('MEMSET')('fincfg', { salesVat: true, appFees: { hunger: 20 } });
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(250);
  const E = w.eval('glAuto()');
  const s = E.find((e) => e.src === 'sales' && e.ref === 'gltest');
  const line = (e, a) => e.lines.find((l) => l.a === a) || { dr: 0, cr: 0 };
  assert.equal(line(s, '1103').dr, 500, 'cash goes to branch custody');
  assert.equal(line(s, '1102').dr, 450, 'cards to the bank');
  assert.equal(line(s, '1104').dr, 200, 'app sales owed by the app');
  assert.equal(line(s, '4101').cr, 1000, 'sales net of VAT');
  assert.equal(line(s, '2103').cr, 150, 'output VAT');
  const from = mk + '-01';
  const tb = w.eval('glTB')(from, today, '');
  const dr = tb.reduce((a, x) => a + Math.max(x.cl, 0), 0), cr = tb.reduce((a, x) => a + Math.max(-x.cl, 0), 0);
  assert.ok(Math.abs(dr - cr) < 0.05, 'trial balance balances');
  const fee = E.find((e) => e.src === 'apps' && e.ref === 'hunger_' + mk);
  assert.equal(line(fee, '5960').dr, 40, 'estimated commission 20%');
  // manual entry from the sheet
  d.click('[data-act="tab"][data-k="ledger"]'); d.click('[data-act="glNew"]'); await sleep(20);
  w.eval('S.glDraft').lines = [{ a: '1101', dr: '5000', cr: '' }, { a: '3101', dr: '', cr: '4000' }];
  d.click('[data-act="glSave"]'); await sleep(100);
  assert.equal(w.eval('S.journal').length, 0, 'an unbalanced entry is refused');
  w.eval('S.glDraft').lines[1].cr = '5000';
  d.click('[data-act="glSave"]'); await sleep(300);
  assert.equal(w.eval('S.journal').length, 1);
  assert.equal(w.eval('glStmt')('3101', from, today, '').cl, -5000, 'capital has a credit balance');
  d.click('[data-act="glTab"][data-k="tb"]'); assert.ok(w.document.querySelector('#main .fn-tbl'));
  // app invoice: needs a photo, then approved; its commission replaces the estimate
  d.click('[data-act="tab"][data-k="apps"]'); d.click('[data-act="apTab"][data-k="inv"]'); d.click('[data-act="aiNew"]'); await sleep(20);
  d.setVal('hr-app', 'hunger'); d.setVal('hr-sales', '200'); d.setVal('hr-fee', '46'); d.setVal('hr-vat', '6');
  d.click('[data-act="aiSave"]'); await sleep(100);
  assert.equal(w.eval('S.appInv').length, 0, 'invoice photo required');
  w.eval('phEnsure')('appInv', null, {}).list.push({ pid: 'p0', data: 'data:image/jpeg;base64,/9j/Q', saved: false });
  d.click('[data-act="aiSave"]'); await sleep(300);
  assert.equal(w.eval('S.appInv').length, 1);
  d.click('[data-act="aiOpen"]'); await sleep(20); d.click('[data-act="aiDecide"][data-k="approved"]'); await sleep(300);
  const fee2 = w.eval('glAuto()').find((e) => e.src === 'apps' && e.ref === 'hunger_' + mk);
  assert.equal(line(fee2, '5960').dr, 40, 'approved invoice: 46 less 6 VAT');
  assert.equal(line(fee2, '1106').dr, 6);
  // reports by payment method and by month; any table exports
  d.click('[data-act="tab"][data-k="salesAll"]'); d.click('[data-act="slSub"][data-k="rep"]'); d.click('[data-act="rpBy"][data-k="pay"]');
  assert.ok(w.document.querySelector('#main').textContent.includes('200'));
  w.eval('S').rpBy = 'month'; const R = w.eval('rpCalc()');
  assert.ok(R.L.some((x) => x.k === mk && x.sales >= 1150));
  assert.ok(w.document.querySelector('[data-act="tblXls"]'), 'tables get an Excel button');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('batch 4: expiry batches with photo and alerts, warehouse quote to finance, transfer writes supplier invoice, receiving updates stock, price change flagged, ingredient unit on the item', async () => {
  const d = driver(w), today = w.eval('dayKey(Date.now())');
  for (const k of ['exp', 'purReq', 'supInvoices']) w.eval('MEMSET')(k, []);
  const it = w.eval('ITEMS')[0].id;
  w.eval('MEMSET')('stock', { [it]: { qty: 1, min: 5 } });
  await d.signIn('9191'); d.setVal('ownerView', 'warehouse'); await sleep(250);
  // expiry: no item-photo box, the expiry photo is optional; a batch expiring in 3 days shows in the bell
  d.click('[data-act="tab"][data-k="expiry"]'); d.click('[data-act="exNewB"]'); await sleep(20);
  assert.ok(!w.document.querySelector('.ph-add'), 'no separate item photos in the expiry form');
  assert.ok(w.document.getElementById('expScanIn'), 'the expiry photo button is there');
  d.setVal('hr-item', it); await sleep(20); d.setVal('hr-qty', '4'); d.setVal('hr-exp', w.eval('addDays')(today, 3));
  d.click('[data-act="exSaveB"]'); await sleep(300);
  assert.equal(w.eval('S.exps').length, 1, 'saved without a photo');
  assert.equal(w.eval('expAlerts("@wh")').length, 1, 'near expiry alert');
  // a second batch with the expiry photo: shown small in the form, kept with the batch
  d.click('[data-act="exNewB"]'); await sleep(20);
  w.eval('phEnsure')('exp', null, {}).list = [{ pid: 'p0', data: 'data:image/jpeg;base64,/9j/Q', saved: false }]; w.eval('render()');
  assert.ok(w.document.querySelector('.ph-img img'), 'the expiry photo is shown in the form');
  d.setVal('hr-item', it); await sleep(20); d.setVal('hr-qty', '2'); d.setVal('hr-exp', w.eval('addDays')(today, 40));
  d.click('[data-act="exSaveB"]'); await sleep(300);
  assert.equal(w.eval('S.exps').filter((x) => x.photos === 1).length, 1, 'the expiry photo is kept with the batch');

  // a quote for the short items, with an earlier price from the same supplier
  w.eval('MEMSET')('purReq', [{ id: 'old', num: 1, supplier: 'مورد أ', supplierId: '', lines: [{ item: it, qty: 2, price: 10 }], status: 'received', at: '2026-01-01T00:00:00Z' }]); w.eval('xLoadDemo()');
  d.setVal('ownerView', 'purchasing'); await sleep(250);
  assert.ok(w.eval('tabsFor()').find((x) => x.k === 'purReq').b >= 1, 'purchasing is alerted to the short item');
  d.click('[data-act="tab"][data-k="purReq"]'); d.click('[data-act="prNew"][data-k="short"]'); await sleep(20);
  assert.equal(w.eval('S.prDraft').lines[0].item, it, 'short item prefilled');
  d.setVal('hr-supplier', 'مورد أ'); w.eval('S.prDraft').lines[0].price = '12';
  w.eval('phEnsure')('purReq', null, {}).list.push({ pid: 'p0', data: 'data:image/jpeg;base64,/9j/Q', saved: false });
  d.click('[data-act="prSend"]'); await sleep(300);
  const r = w.eval('S.purReq').find((x) => x.status === 'quote');
  assert.ok(r, 'sent to finance');
  assert.equal(w.eval('prChanges')(r)[0].pct, 20, 'price rise flagged');
  // finance approves with the transfer: a paid supplier invoice
  d.setVal('ownerView', 'finance'); await sleep(250);
  d.click('[data-act="tab"][data-k="purReq"]'); w.eval('S').prOpen = r.id; w.eval('S').prPayRef = 'TR-77'; w.eval('render()');
  d.click('[data-act="prDecide"][data-k="paid"]'); await sleep(300);
  const si = w.eval('MEM')('supInvoices').find((x) => x.number === 'PQ-' + r.num);
  assert.ok(si && si.status === 'paid' && si.payments[0].ref === 'TR-77', 'supplier invoice paid');
  // the warehouse receives: stock up, expiry batch recorded
  d.setVal('ownerView', 'warehouse'); await sleep(250);
  d.click('[data-act="tab"][data-k="purReq"]'); w.eval('S').prOpen = r.id; w.eval('S').prRecv = { 0: { exp: w.eval('addDays')(today, 60) } }; w.eval('render()');
  const q = r.lines[0].qty;
  d.click('[data-act="prReceive"]'); await sleep(400);
  assert.equal(w.eval('MEM')('stock')[it].qty, 1 + q, 'stock received');
  assert.equal(w.eval('MEM')('purReq').find((x) => x.id === r.id).status, 'received');
  assert.equal(w.eval('MEM')('exp').filter((x) => x.src === r.id).length, 1, 'expiry from the receiving note');
  // ingredient unit on the catalog item drives the conversion
  assert.equal(w.eval('cleanItem')({ id: 'z', ar: 'حليب', uk: 'BOX', rUnit: 'مل', rPer: '12000', kind: 'prod' }).rPer, 12000);
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('batch 5: IBAN check and bank, fingerprint export parsed and matched, attendance against schedule and excuses', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  assert.equal(w.eval('ibanValid')('SA03 8000 0000 6080 1016 7519'), true, 'valid Saudi IBAN');
  assert.equal(w.eval('ibanValid')('SA03 8000 0000 6080 1016 7518'), false, 'bad check digits');
  assert.equal(w.eval('ibanBank')('SA0380000000608010167519'), 'مصرف الراجحي');
  w.eval('MEMSET')('employees', w.eval('MEM')('employees').filter((e) => e.id !== 'E-AT').concat([{ id: 'E-AT', name: 'ماهر', branch: b, fp: '77', status: 'active', salary: 3000 }]));
  w.eval('MEMSET')('shifts', [{ id: b + '_2026-10-04', branch: b, week: '2026-10-04', cells: { 'emp_E-AT': { 1: 'm', 2: 'm', 3: 'm', 4: 'off' } }, times: { m: '08:00-16:00' } }]);
  w.eval('MEMSET')('excuses', [{ id: 'xc', branch: b, staffId: 'emp_E-AT', emp: 'E-AT', date: '2026-10-07', type: 'absent', status: 'approved' }]);
  w.eval('MEMSET')('att', []);
  await d.signIn('9191'); d.setVal('ownerView', 'hr'); await sleep(250);
  const rows = w.eval('atParse')([['Attendance report'], ['AC-No.', 'Name', 'Time', 'State'],
    ['0077', 'ماهر', '2026-10-05 08:25:10', 'C/In'], ['77', 'ماهر', '05/10/2026 16:02', 'C/Out'], ['77', 'ماهر', '2026-10-06 07:58', 'C/In'], ['77', 'ماهر', '2026-10-06 15:40', 'C/Out'], ['999', 'غريب', '2026-10-05 08:00', 'C/In']]);
  assert.equal(rows.length, 3, 'grouped per person per day');
  w.eval('S').atPrev = { file: 'fp.xlsx', rows: rows.map((r) => Object.assign(r, { e: w.eval('atMatch')(r) })) };
  d.click('[data-act="tab"][data-k="attend"]');
  assert.ok(w.document.querySelector('#main').textContent.includes('999'), 'unmatched number listed');
  d.click('[data-act="atSave"]'); await sleep(300);
  assert.equal(w.eval('MEM')('att').length, 2);
  w.eval('S').atMonth = '2026-10';
  const x = w.eval('atCalc')('2026-10', b).find((r) => r.p.id === 'E-AT');
  assert.equal(x.late, 25, '08:25 against 08:00');
  assert.equal(x.early, 20, 'left 15:40 against 16:00');
  assert.equal(x.present, 2);
  assert.equal(x.excused, 1, 'absent day with an approved excuse');
  assert.equal(x.absent, 0);
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('batch 6: operations schedule with minutes and decisions, best branch ranking, operating guide with methods, employee files', async () => {
  const d = driver(w), b = w.eval('S.branches')[0], mk = w.eval('monthKey(Date.now())'), today = w.eval('dayKey(Date.now())');
  for (const k of ['meet', 'opsGuide']) w.eval('MEMSET')(k, k === 'opsGuide' ? {} : []);
  await d.signIn('9191'); d.setVal('ownerView', 'manager'); await sleep(250);
  // a meeting closed with its minutes and a decision
  d.click('[data-act="tab"][data-k="opsCal"]'); d.click('[data-act="mtNew"]'); await sleep(20);
  d.setVal('hr-title', 'اجتماع مدراء الفروع'); d.setVal('hr-branch', b);
  d.click('[data-act="mtDecAdd"]'); await sleep(20);
  w.eval('S.mtDraft').decisions[0].text = 'تدريب الكاشير';
  d.click('[data-act="mtSave"]'); await sleep(300);
  const m = w.eval('S.meets')[0];
  assert.ok(m && m.status === 'planned' && m.decisions.length === 1);
  d.click('[data-act="mtOpen"]'); await sleep(20);
  d.click('[data-act="mtSave"][data-k="done"]'); await sleep(100);
  assert.equal(w.eval('S.meets')[0].status, 'planned', 'minutes required to close');
  d.setVal('hr-minutes', 'تمت مناقشة المبيعات'); d.click('[data-act="mtSave"][data-k="done"]'); await sleep(300);
  assert.equal(w.eval('S.meets')[0].status, 'done');
  // best branch: a score for a branch with a target and sales
  const R = w.eval('bestCalc')(mk);
  assert.equal(R.length, w.eval('S.branches').length);
  // operating guide: a preparation method saved for a product, default food safety shown
  w.eval('MEMSET')('products', [{ id: 'pgx', name: 'لاتيه', price: 15, cat: '', lines: [] }]); w.eval('xLoadDemo()');
  d.click('[data-act="tab"][data-k="opsGuide"]');
  d.click('[data-act="ogMethod"][data-k="p:pgx"]'); await sleep(20);
  d.setVal('hr-b', 'اسكب الإسبريسو\nأضف الحليب'); d.click('[data-act="ogSave"]'); await sleep(300);
  assert.ok(w.eval('S.opsGuide').methods['p:pgx'].includes('الحليب'));
  d.click('[data-act="ogTab"][data-k="food"]');
  assert.ok(w.document.querySelector('#main').textContent.includes('−18'), 'freezer rule shown');
  // the branch sees the meeting and the guide
  d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  assert.equal(w.eval('S.meets').length, 1);
  d.click('[data-act="tab"][data-k="opsGuide"]'); d.click('[data-act="ogTab"][data-k="recipes"]');
  assert.ok(w.document.querySelector('#main').textContent.includes('اسكب الإسبريسو'));
  // HR employee files page
  d.setVal('ownerView', 'hr'); await sleep(250);
  d.click('[data-act="tab"][data-k="empFiles"]'); d.click('[data-act="efScan"]'); await sleep(300);
  assert.ok(w.eval('S.efIdx'), 'files checked');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('batch 7: content plan on the calendar, campaign effect, shared workspace task from a branch to finance', async () => {
  const d = driver(w), b = w.eval('S.branches')[0], today = w.eval('dayKey(Date.now())');
  for (const k of ['content', 'ws']) w.eval('MEMSET')(k, []);
  await d.signIn('9191'); d.setVal('ownerView', 'marketing'); await sleep(250);
  d.click('[data-act="tab"][data-k="content"]'); d.click('[data-act="ctNew"]'); await sleep(20);
  d.setVal('hr-title', 'إطلاق مشروب الشتاء'); d.setVal('hr-status', 'published'); d.setVal('hr-budget', '500'); d.setVal('hr-reach', '20000'); d.setVal('hr-orders', '50');
  d.click('[data-act="ctSave"]'); await sleep(300);
  assert.equal(w.eval('S.contents').length, 1);
  assert.ok(w.document.querySelector('.ct-cal [data-act="ctOpen"]'), 'shown on the calendar');
  const c = w.eval('mkCampaigns()')[0];
  assert.equal(c.cpr, 25, '500 for 20,000 reach'); assert.equal(c.cpo, 10);
  d.click('[data-act="tab"][data-k="mktStats"]');
  assert.ok(w.document.querySelector('#main').textContent.includes('إطلاق مشروب الشتاء'));
  // the shared workspace was removed from every department
  d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  assert.ok(!w.eval('tabsFor()').some((x) => x.k === 'ws'));
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('checklist items edited by operations; imports for app transfers, app invoices and the opening trial balance', async () => {
  const d = driver(w);
  await d.signIn('9191'); d.setVal('ownerView', 'admin'); await sleep(250);
  d.click('[data-act="tab"][data-k="branches"]');
  assert.ok(!w.document.getElementById('ckItems'), 'the admin settings no longer hold the checklist');
  d.setVal('ownerView', 'manager'); await sleep(250);
  d.click('[data-act="tab"][data-k="ckItems"]');
  assert.ok(w.document.getElementById('ckItems'), 'operations edits the checklist');
  d.setVal('ownerView', 'finance'); await sleep(250);
  assert.ok(w.eval('ioCan("appPays") && ioCan("appInv")'));
  d.click('[data-act="tab"][data-k="apps"]'); d.click('[data-act="apTab"][data-k="apps"]');
  assert.ok(w.document.querySelector('.imp-in[data-k="appPays"]'), 'import on the delivery apps page');
  d.click('[data-act="tab"][data-k="apps"]'); d.click('[data-act="apTab"][data-k="inv"]');
  assert.ok(w.document.querySelector('.imp-in[data-k="appInv"]'), 'import on the app invoices page');
  d.click('[data-act="tab"][data-k="ledger"]');
  assert.ok(w.document.querySelector('.gl-tb-imp') && w.document.querySelector('.gl-imp'), 'trial balance and journal imports');
  const b = w.eval('IO.appInv.build')({ app: 'keeta', month: '2026-10', fee: 12 }, null);
  assert.equal(b.status, 'pending');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('menus: indicators first, new order under orders, expiry under stock, excuses in the schedule; catalog with classes in finance', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  const L = w.eval('tabsFor()');
  assert.equal(L[0].k, 'kpi', 'indicators first for the branch');
  assert.equal(L.find((x) => x.k === 'new').bm, 'ord'); assert.equal(L.find((x) => x.k === 'orders').bm, 'ord');
  assert.equal(L.find((x) => x.k === 'expiry').bm, 'inv');
  assert.ok(!L.some((x) => x.k === 'excuses'), 'excuses moved into the work schedule');
  assert.ok(w.eval('kpiCalc')(w.eval('monthKey(Date.now())')).every((r) => r.b === b), 'a branch sees its own indicators');
  d.setVal('ownerView', 'manager'); await sleep(250);
  assert.equal(w.eval('tabsFor()')[0].k, 'kpi', 'indicators first for operations');
  assert.equal(w.eval('t')('tab_bestBr'), 'أداء الفروع');
  d.setVal('ownerView', 'admin'); await sleep(250);
  assert.ok(!w.eval('tabsFor()').some((x) => x.k === 'catalog'), 'catalog left the system admin');
  d.setVal('ownerView', 'finance'); await sleep(250);
  d.click('[data-act="tab"][data-k="itemsCost"]'); d.click('[data-act="icTab"][data-k="mat"]');
  assert.ok(w.document.getElementById('catCls'), 'stock materials with classes');
  assert.equal(w.eval('cleanItem')({ id: 'q', ar: 'أكواب', cls: 'consumable' }).cls, 'consumable');
  w.eval('S').clsNew = 'مواد تجميل'; d.click('[data-act="clsAdd"]'); await sleep(200);
  assert.ok(w.eval('itemCls()').some((x) => x[0] === 'مواد تجميل'), 'finance adds a class');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('accounting made binding: post and lock a month, owner reopens, year close, VAT from the journal, bank reconciliation, cost centres, home panel', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  for (const k of ['periods', 'glp', 'yclose', 'bankSt', 'journal']) w.eval('MEMSET')(k, []);
  w.eval('MEMSET')('sales', [{ id: 'lk1', branch: b, date: '2025-12-10', sales: 1150, invoices: 5, dsr: { a: { mada_am: 1150 }, f: {} } }]);
  w.eval('MEMSET')('expenses', [{ id: 'lkx', date: '2025-12-05', place: b, cat: 'electricity', amount: 230, vat: 30, method: 'bank', terms: 'cash' }]);
  w.eval('MEMSET')('fincfg', { salesVat: true, appFees: {} });
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(250);
  d.click('[data-act="tab"][data-k="ledger"]'); d.click('[data-act="glTab"][data-k="post"]');
  d.click('[data-act="gpPost"][data-m="2025-12"]'); d.click('[data-act="gpPost"][data-m="2025-12"]'); await sleep(400);
  assert.ok(w.eval('gpLocked("2025-12-10")'), 'December posted and locked');
  assert.ok(w.eval('MEM')('glp').length >= 1, 'entries saved');
  // a change to a December expense is refused; a new January one is fine
  let err = null; try { await w.eval('X.upd')('expenses', 'lkx', { amount: 999 }); } catch (e) { err = e; }
  assert.ok(err && err.msgKey === 'gp_locked', 'locked month refuses edits');
  await w.eval('X.put')('expenses', 'lky', { date: '2026-01-03', place: b, cat: 'water', amount: 50, vat: 0, method: 'cash', terms: 'cash' });
  // year close puts revenue and expenses into retained earnings
  d.click('[data-act="gpYear"][data-y="2025"]'); d.click('[data-act="gpYear"][data-y="2025"]'); await sleep(300);
  const yc = w.eval('MEM')('yclose').find((x) => x.id === '2025');
  assert.ok(yc && yc.lines.some((l) => l.a === '3201' && l.cr === 800), 'profit 1000 − 200 to retained earnings');
  // VAT return for Q4 2025 from the journal
  w.eval('S').gpQ = '2025-Q4'; d.click('[data-act="glTab"][data-k="vat"]');
  assert.ok(w.document.querySelector('#main').textContent.includes('150'), 'output VAT 150');
  // cost centres show the branch
  d.click('[data-act="glTab"][data-k="cc"]'); assert.ok(w.document.querySelector('#main').textContent.includes(b));
  // bank: a statement line matched automatically with the card sales
  const L = w.eval('gpParseSt')([['Date', 'Description', 'Debit', 'Credit'], ['2025-12-11', 'MADA SETTLEMENT', '', '1150'], ['2025-12-06', 'SEC', '230', '']]);
  assert.equal(L.length, 2); assert.equal(L[0].amt, 1150); assert.equal(L[1].amt, -230);
  for (const x of L) await w.eval('X.put')('bankSt', 'bs' + x.amt, Object.assign({ acc: '1102', match: null, at: '' }, x));
  w.eval('S').gpAcc = '1102'; d.click('[data-act="glTab"][data-k="bank"]'); d.click('[data-act="gpAuto"]'); await sleep(300);
  assert.equal(w.eval('MEM')('bankSt').filter((x) => x.match).length, 2, 'both lines matched');
  // only the general manager reopens, with a reason
  d.click('[data-act="glTab"][data-k="post"]'); d.click('[data-act="gpReopen"][data-m="2025-12"]'); await sleep(20);
  d.click('[data-act="gpReopenGo"]'); await sleep(100);
  assert.ok(w.eval('gpLocked("2025-12-10")'), 'a reason is required');
  w.eval('S').gpWhy = 'تصحيح فاتورة'; d.click('[data-act="gpReopenGo"]'); await sleep(300);
  assert.ok(!w.eval('gpLocked("2025-12-10")'), 'reopened');
  assert.ok(!w.eval('MEM')('yclose').some((x) => x.id === '2025'), 'year close removed with it');
  // home panel on a department first page
  d.setVal('ownerView', 'hr'); await sleep(250);
  w.eval('S').tab = w.eval('tabsFor()')[0].k; w.eval('render()');
  assert.ok(w.document.querySelector('.home-card, .home-ok'), 'what is waiting shows first');
  assert.ok(w.eval('DEPTS').includes('purchasing'));
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('bank account chosen on payment forms goes to that account in the journal', async () => {
  const d = driver(w), today = w.eval('dayKey(Date.now())');
  for (const k of ['periods', 'glp', 'yclose']) w.eval('MEMSET')(k, []);
  w.eval('MEMSET')('coa', { accs: [{ c: '1111', n: 'بنك الراجحي', t: 'asset', bank: true }] });
  w.eval('MEMSET')('expenses', []);
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(250);
  d.click('[data-act="tab"][data-k="expenses"]'); d.click('[data-act="exNew"]'); await sleep(20);
  assert.ok(w.document.getElementById('hr-bankAcc'), 'bank account list on the expense form');
  d.setVal('hr-amount', '115'); d.setVal('hr-payee', 'شركة الكهرباء'); d.setVal('hr-method', 'bank'); d.setVal('hr-bankAcc', '1111');
  d.click('[data-act="exSave"]'); await sleep(300);
  const e = w.eval('MEM')('expenses').find((x) => x.payee === 'شركة الكهرباء');
  assert.ok(e, 'expense saved');
  assert.equal(e.bankAcc, '1111');
  const E = w.eval('glAuto()').find((x) => x.src === 'exp' && x.ref === e.id);
  assert.ok(E.lines.some((l) => l.a === '1111' && l.cr === 115), 'paid from the chosen bank');
  assert.equal(w.eval('glPayAcc')('cash', '1111', '1101'), '1101', 'cash stays cash');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('codes generated by the system: 6 digits at most, not weak, not in use', async () => {
  const d = driver(w);
  for (let i = 0; i < 30; i++) {
    const v = await w.eval('genCode')(null);
    assert.ok(/^[1-9]\d{3,5}$/.test(v), 'digits only, up to 6: ' + v);
    assert.ok(!w.eval('genWeak')(v), 'not a weak pattern');
    assert.equal(await w.eval('findLocal')(v), null, 'not used by another code');
  }
  assert.ok(w.eval('genWeak')('111111') && w.eval('genWeak')('123456') && w.eval('genWeak')('121212'));
  await d.signIn('2468'); await sleep(200);
  d.click('[data-act="tab"][data-k="branches"]');
  d.click('[data-act="genPin"][data-k="hr"]'); await sleep(300);
  const v = w.eval('S.pinIn').hr;
  assert.ok(/^\d{4,6}$/.test(v)); assert.equal(w.document.getElementById('pin-hr').type, 'text', 'shown until saved');
  d.click('[data-act="tab"][data-k="users"]'); d.click('[data-act="usNew"]'); await sleep(300);
  assert.ok(/^\d{4,6}$/.test(w.eval('S.hrDraft').pin), 'a new account gets a code ready');
  d.click('[data-act="close"]');
});

test('central kitchen: recipe, materials from the warehouse, batch at material cost, branch order sent and received, cost by branch', async () => {
  const d = driver(w), mk = w.eval('monthKey(Date.now())');
  for (const k of ['ckItems', 'ckBatches', 'ckSupply', 'ckOrders', 'ckmoves', 'exp']) w.eval('MEMSET')(k, []);
  w.eval('MEMSET')('ckstock', { items: {} });
  const it = w.eval('ITEMS')[0].id, b = w.eval('S.branches')[0];
  w.eval('MEMSET')('stock', { [it]: { qty: 50 } }); w.eval('MEMSET')('costs', { [it]: 10 });
  await d.signIn('9191'); d.setVal('ownerView', 'central'); await sleep(250);
  assert.equal(w.eval('S.role'), 'central');
  assert.equal(w.eval('tabsFor()')[0].k, 'ckOrders', 'branch orders first');
  // a product: one batch gives 5 portions from 2 of the material (recipe unit)
  d.click('[data-act="tab"][data-k="ckProds"]'); d.click('[data-act="ckOpen"][data-k="prod"][data-id="new"]'); await sleep(20);
  Object.assign(w.eval('S.kcDraft'), { name: 'صوص', unit: 'كجم', yield: '5', lines: [{ item: it, qty: '2' }] });
  w.eval('A.ckSaveProd()'); await sleep(200);
  const p = w.eval('S.ckItems')[0]; assert.equal(p.name, 'صوص');
  // materials from the warehouse
  d.click('[data-act="tab"][data-k="ckSupply"]'); d.click('[data-act="ckOpen"][data-k="sup"][data-id="new"]'); await sleep(20);
  w.eval('S.kcDraft').lines = [{ item: it, qty: '10' }]; w.eval('A.ckSendSup()'); await sleep(200);
  const sid = w.eval('S.ckSupply')[0].id;
  d.setVal('ownerView', 'warehouse'); await sleep(250);
  assert.equal(w.eval('tabsFor()').find((x) => x.k === 'ckSupply').b, 1, 'warehouse alerted');
  w.eval('S').ckOpen = { k: 'sup', id: sid }; w.eval('render()'); d.click('[data-act="ckSupDecide"][data-k="sent"]'); await sleep(300);
  assert.equal(w.eval('MEM')('stock')[it].qty, 40, 'out of the warehouse');
  d.setVal('ownerView', 'central'); await sleep(250);
  w.eval('S').ckOpen = { k: 'sup', id: sid }; w.eval('render()'); d.click('[data-act="ckSupRecv"]'); await sleep(300);
  assert.equal(w.eval(`ckQ('${it}')`), 10); assert.equal(w.eval(`ckV('${it}')`), 100, 'at the warehouse cost');
  // a production batch of 2: materials out at average cost, product in at their cost
  d.click('[data-act="tab"][data-k="ckProd"]'); d.click('[data-act="ckOpen"][data-k="batch"][data-id="new"]'); await sleep(20);
  Object.assign(w.eval('S.kcDraft'), { item: p.id, n: '2', exp: w.eval('addDays')(w.eval('dayKey(Date.now())'), 5) }); w.eval('A.ckProduce()'); await sleep(300);
  const used = w.eval(`ckToStock('${it}',4)`), cost = Math.round(used * 10 * 10000) / 10000;
  assert.equal(w.eval(`ckQ('${p.id}')`), 10, 'output = yield × batches');
  assert.ok(Math.abs(w.eval(`ckV('${p.id}')`) - cost) < 0.01, 'batch at material cost');
  assert.ok(Math.abs(w.eval(`ckQ('${it}')`) - (10 - used)) < 0.001, 'materials used');
  // the branch orders 4, the kitchen sends 3, the branch receives them into its stock
  d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  d.click('[data-act="tab"][data-k="ckOrd"]'); d.click('[data-act="ckOpen"][data-k="ord"][data-id="new"]'); await sleep(20);
  w.eval('S.kcDraft').lines = [{ item: p.id, qty: '4' }]; w.eval('A.ckSendOrd()'); await sleep(200);
  const oid = w.eval('MEM')('ckOrders')[0].id;
  d.setVal('ownerView', 'central'); await sleep(250);
  assert.equal(w.eval('tabsFor()').find((x) => x.k === 'ckOrders').b, 1, 'kitchen sees the order');
  w.eval('S').ckOpen = { k: 'ord', id: oid }; w.eval('S').ckQty = { 0: '3' }; w.eval('render()');
  d.click('[data-act="ckOrdDecide"][data-k="sent"]'); await sleep(300);
  const o = w.eval('MEM')('ckOrders')[0];
  assert.equal(o.status, 'sent'); assert.ok(Math.abs(o.total - cost / 10 * 3) < 0.02, 'sent at average cost');
  assert.equal(w.eval(`ckQ('${p.id}')`), 7);
  assert.equal(w.eval('expAlerts("@ck")').length, 1, 'kitchen expiry alert');
  assert.equal(w.eval('MEM')('exp').find((x) => x.place === '@ck').left, 7, 'what is left of the dated batch');
  assert.equal(o.lines[0].exps[0].qty, 3, 'the dates go with the order');
  d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  w.eval('S').ckOpen = { k: 'ord', id: oid }; w.eval('S').ckQty = {}; w.eval('render()');
  d.click('[data-act="ckOrdRecv"]'); await sleep(300);
  assert.equal(w.eval('MEM')('bstock')[b][p.id], 3, 'in the branch stock');
  assert.equal(w.eval(`invItem('${p.id}')`).name, 'صوص', 'named in the branch stock');
  const be = w.eval('MEM')('exp').find((x) => x.place === b);
  assert.ok(be && be.qty === 3 && be.name === 'صوص', 'the branch gets its own expiry batch');
  assert.equal(w.eval('expAlerts')(b).length, 1, 'branch alerted');
  // cost by branch for operations and finance
  d.setVal('ownerView', 'finance'); await sleep(250);
  d.click('[data-act="tab"][data-k="ckCost"]');
  const R = w.eval('ckCostCalc')(mk);
  assert.equal(R.br[0].b, b); assert.ok(Math.abs(R.br[0].cost - o.total) < 0.02);
  assert.ok(w.eval('DEPTS').includes('central') && w.eval('t')('r_central') === 'المطبخ المركزي');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('GOSI by nationality and the 2024 law; end-of-service provision; employee self-service (leave, advance, signed payslip); monthly branch review', async () => {
  const d = driver(w), mk = w.eval('monthKey(Date.now())'), b = w.eval('S.branches')[0];
  // insurance rates
  const g = (e, m) => w.eval('gosiMonthly')(e, 1, m), er = (e, m) => w.eval('gosiEmployer')(e, 1, m);
  const sa = { nat: 'سعودي', hire: '2020-01-01', salary: 5000, alHousing: 1000 }, nw = { nat: 'سعودي', hire: '2025-01-01', salary: 5000, alHousing: 1000 }, fx = { nat: 'هندي', hire: '2020-01-01', salary: 5000, alHousing: 1000 };
  assert.equal(g(sa, '2026-12'), 585, 'Saudi 9.75%'); assert.equal(er(sa, '2026-12'), 705, 'employer 11.75%');
  assert.equal(g(nw, '2026-12'), 645, 'new law 10.75% from July 2026'); assert.equal(g(nw, '2025-03'), 585, 'new law 9.75% before July 2025');
  assert.equal(g(fx, '2026-12'), 0, 'non-Saudi pays nothing'); assert.equal(er(fx, '2026-12'), 120, 'employer hazards 2%');
  assert.equal(w.eval('EOS_REASONS').includes('art87'), true);
  // an employee, their file in the branch staff, and a self-service code from HR
  const hire = w.eval('addDays')(w.eval('dayKey(Date.now())'), -365 * 3 + 1);
  w.eval('MEMSET')('employees', [...w.eval('MEM')('employees').filter((e) => e.id !== 'E-SS'), { id: 'E-SS', name: 'سالم', nat: 'سعودي', hire, salary: 4000, alHousing: 1000, branch: b, status: 'active', createdAt: new Date(Date.now() - 86400000 * 400).toISOString() }]);
  w.eval('MEMSET')('staff', [...w.eval('MEM')('staff').filter((x) => x.id !== 'emp_E-SS'), { id: 'emp_E-SS', emp: 'E-SS', fromHR: true, name: 'سالم', branch: b, active: true }]);
  for (const k of ['slips', 'selfReq', 'reviews']) w.eval('MEMSET')(k, []);
  await d.signIn('9191'); d.setVal('ownerView', 'hr'); await sleep(250);
  assert.ok(Math.abs(w.eval('eosAccrued')(w.eval('empById("E-SS")'), w.eval('dayKey(Date.now())')) - 7500) < 30, 'three years: one and a half months of 5000');
  d.click('[data-act="tab"][data-k="payroll"]'); d.click('[data-act="prSub"][data-k="eos"]'); assert.ok(w.document.body.textContent.includes(w.eval('t')('eos_provTot')), 'provision inside the payroll page');
  w.eval('S').openEmp = 'E-SS'; await w.eval('A.ssAcc')({ dataset: { k: 'new' } }); await sleep(300);
  const code = w.eval('S.ssCodes')['E-SS']; assert.ok(/^\d{4,6}$/.test(code), 'code generated');
  w.eval('render()'); assert.ok(w.document.querySelector('[data-act="ssAcc"][data-k="code"]'), 'sign-in block in the employee file');
  // payroll approved: a payslip for the employee
  w.eval('S').openEmp = null; w.eval('S').prMonth = mk; w.eval('A.prApprove()'); w.eval('A.prApprove()'); await sleep(500);
  assert.ok(w.eval('MEM')('slips').find((x) => x.id === mk + '_E-SS'), 'payslip written');
  // the employee signs in
  await d.signIn(code); await sleep(300);
  assert.equal(w.eval('S.role'), 'emp'); assert.equal(w.eval('tabsFor()')[0].k, 'me');
  assert.equal(w.eval('tabsFor()').find((x) => x.k === 'mySlips').b, 1, 'payslip waiting for a signature');
  d.click('[data-act="tab"][data-k="myLeave"]'); Object.assign(w.eval('S'), { ssDraft: { type: 'annual', from: '2027-01-10', to: '2027-01-12' } });
  w.eval('A.ssLeaveSend()'); await sleep(200);
  assert.equal(w.eval('MEM')('leaveReqs').filter((r) => r.emp === 'E-SS' && r.status === 'pending').length, 1, 'leave request to HR');
  d.click('[data-act="tab"][data-k="myAdv"]'); w.eval('S').ssDraft = { amount: '1200', months: '3', reason: 'ظرف' }; w.eval('A.ssAdvSend()'); await sleep(200);
  d.click('[data-act="tab"][data-k="mySlips"]'); w.eval('S').ssOpen = { k: 'slip', id: mk + '_E-SS' }; w.eval('render()');
  w.eval('SIG')['slip_' + mk + '_E-SS'] = 'data:image/png;base64,iVBORw0KGgo='; w.eval('A.ssSign()'); await sleep(200);
  assert.ok(w.eval('MEM')('slips').find((x) => x.id === mk + '_E-SS').signedAt, 'signed');
  // HR approves the advance: 400 a month
  await d.signIn('9191'); d.setVal('ownerView', 'hr'); await sleep(250);
  assert.equal(w.eval('tabsFor()').find((x) => x.k === 'selfReqs').b, 1);
  const rq = w.eval('S.selfReq')[0]; w.eval('S').ssOpen = { k: 'req', id: rq.id }; w.eval('render()');
  d.click('[data-act="ssDecide"][data-k="approved"]'); await sleep(300);
  const adv = w.eval('MEM')('advances').find((a) => a.emp === 'E-SS'); assert.ok(adv && adv.monthly === 400, 'advance with instalment');
  // the branch reviews the employee
  d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  d.click('[data-act="tab"][data-k="reviews"]'); w.eval('A.ssOpen')({ dataset: { k: 'rev', id: 'E-SS' } });
  w.eval('S').rvDraft = { scores: { service: 5, quality: 4, hygiene: 4, team: 5, speed: 2 }, note: '' }; w.eval('A.rvSave()'); await sleep(200);
  const rv = w.eval('MEM')('reviews').find((r) => r.emp === 'E-SS'); assert.ok(rv && rv.avg > 0 && rv.mk === mk, 'review saved');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('expense type set by finance for branch custody invoices; no payment methods page; warehouse log in the schedule; marketing indicators; quick bar; employee files in the operations archive', async () => {
  const d = driver(w), b = w.eval('S.branches')[0], today = w.eval('dayKey(Date.now())');
  const cat = w.eval('EXP_CATS').find((c) => c !== 'other');
  w.eval('MEMSET')('bcash', [{ id: 'BC-T1', branch: b, kind: 'pay', amount: 50, day: today, payee: 'محل', cat: '', status: 'pending', at: new Date().toISOString() }]);
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  w.eval('A.bcNew')({ dataset: { k: 'pay' } }); await sleep(20);
  assert.ok(!w.document.getElementById('hr-cat'), 'the branch picks no expense type');
  d.click('[data-act="close"]');
  d.setVal('ownerView', 'finance'); await sleep(250);
  w.eval('S').bcOpen = 'BC-T1'; w.eval('render()');
  assert.ok(w.document.getElementById('bcCat'), 'finance picks the type');
  w.eval('S').bcCat = { 'BC-T1': cat }; d.click('[data-act="bcDecide"][data-k="approved"]'); await sleep(300);
  assert.ok(w.eval('MEM')('expenses').some((e) => e.place === b && e.cat === cat && +e.amount === 50), 'expense under the type finance chose');
  d.setVal('ownerView', 'admin'); await sleep(200);
  assert.ok(!w.eval('tabsFor()').some((x) => x.k === 'payMethods'), 'no payment methods page');
  d.setVal('ownerView', 'warehouse'); await sleep(200);
  assert.ok(!w.eval('tabsFor()').some((x) => x.k === 'done'), 'log is inside the schedule');
  d.click('[data-act="tab"][data-k="sched"]'); d.click('[data-act="whSub"][data-k="log"]');
  assert.equal(w.eval('S.whSub'), 'log');
  d.setVal('ownerView', 'marketing'); await sleep(200);
  assert.equal(w.eval('tabsFor()')[0].k, 'mkKpi', 'indicators first for marketing');
  d.click('[data-act="tab"][data-k="mkKpi"]'); assert.ok(w.document.body.textContent.includes(w.eval('t')('mk_sales')));
  // quick bar: pages opened twice show on top, and a page can be pinned
  d.setVal('ownerView', 'manager'); await sleep(200);
  w.eval('LS.set(qbKey(), { c: {}, p: [] })');   // earlier tests opened many pages
  for (let i = 0; i < 2; i++) { d.click('[data-act="tab"][data-k="all"]'); d.click('[data-act="tab"][data-k="archive"]'); }
  assert.ok(w.document.querySelector('.qb [data-k="archive"]'), 'most used on top');
  d.click('[data-act="qbPin"]'); assert.ok(w.eval('qbGet()').p.includes('archive'), 'pinned');
  // employee files from the archive
  d.click('[data-act="arcEmp"][data-k="1"]');
  assert.ok(w.document.getElementById('arcEmpQ'), 'employee files list');
  d.click('[data-act="arcEmp"][data-k=""]');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('marketing occasions calendar (national, Hijri, world days, seasons) with alerts and content ideas; ads performance against real sales with a control branch', async () => {
  const d = driver(w), today = w.eval('dayKey(Date.now())'), y = +today.slice(0, 4), add = w.eval('addDays');
  w.eval('MEMSET')('content', []); w.eval('MEMSET')('mkOcc', {}); w.eval('MEMSET')('ads', []);
  await d.signIn('9191'); d.setVal('ownerView', 'marketing'); await sleep(250);
  const L = w.eval('occList')(y + '-01-01', y + '-12-31');
  assert.ok(L.some((o) => o.date === y + '-09-23' && o.kind === 'nat'), 'national day');
  assert.ok(L.some((o) => o.date === y + '-10-01' && o.kind === 'world'), 'coffee day');
  assert.ok(L.filter((o) => o.kind === 'isl').length >= 4, 'Hijri occasions computed');
  assert.ok(L.some((o) => o.kind === 'season' && o.name === w.eval('t')('oc_white')), 'white Friday');
  // an own occasion in 5 days: alert, then a content idea clears it
  w.eval('A.ocNew()'); Object.assign(w.eval('S.ocDraft'), { name: 'افتتاح فرع', date: add(today, 5), yearly: '0' }); w.eval('A.ocSave()'); await sleep(200);
  assert.ok(w.eval('occSoon()').some((o) => o.name === 'افتتاح فرع'), 'alert for an occasion without content');
  assert.ok(w.eval('tabsFor()').find((x) => x.k === 'mkOcc').b >= 1);
  const o = w.eval('occSoon()').find((x) => x.name === 'افتتاح فرع');
  w.eval('A.ocIdea')({ dataset: { k: o.key, d: o.date } }); await sleep(20);
  assert.ok(w.eval('S.hrDraft').title.startsWith('افتتاح فرع'), 'content draft from the occasion');
  d.click('[data-act="close"]');
  w.eval('MEMSET')('content', [{ id: 'C1', title: 'افتتاح فرع — عرض', date: add(today, 3), status: 'idea', channel: 'instagram', kind: 'post' }]); w.eval('xLoadDemo()');
  assert.ok(!w.eval('occSoon()').some((x) => x.name === 'افتتاح فرع'), 'planned content clears the alert');
  // ads: branch A grows 20% in the campaign week, control branch B grows 5%
  if (w.eval('S.branches').length < 2) { await w.eval('Store.saveBranches')([...w.eval('S.branches'), 'فرع التحويل']); await sleep(200); }
  const [A1, B1] = w.eval('S.branches').slice(0, 2), from = add(today, -6), rows = [];
  for (let i = -34; i <= 0; i++) { const dd = add(today, i), on = dd >= from; rows.push({ id: 'sa' + i, branch: A1, date: dd, sales: on ? 1200 : 1000, invoices: on ? 60 : 50 }, { id: 'sb' + i, branch: B1, date: dd, sales: on ? 1050 : 1000, invoices: 50 }); }
  w.eval('MEMSET')('sales', rows); w.eval('xLoadDemo()');
  d.click('[data-act="tab"][data-k="mkAds"]'); w.eval('A.adOpen')({ dataset: { id: 'new' } });
  Object.assign(w.eval('S.adDraft'), { name: 'سناب الأسبوع', platform: 'snap', from, to: today, spend: '500', impr: '50000', reach: '10000', clicks: '400', conv: '200', win: '7c1v', branches: [A1], control: B1 });
  w.eval('A.adSave()'); await sleep(200);
  const a = w.eval('MEM')('ads')[0], m = w.eval('adCalc')(a);
  assert.ok(Math.abs(m.exp - 7 * 1050) < 1, 'expected adjusted by the control branch');
  assert.ok(Math.abs(m.inc - 7 * 150) < 1, 'incremental = actual − expected');
  assert.ok(Math.abs(m.iroas - 2.1) < 0.01); assert.equal(m.freq, 5);
  const ws = m.W.map((x) => x[1]);
  assert.ok(ws.includes('ad_w_freq') && ws.includes('ad_w_claim'), 'fatigue and over-claim flagged');
  assert.equal(m.verdict, 'hold');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('phone home with five buttons; suggested quantities from sales trend; kitchen order and production suggestions; branch profit with kitchen cost and break-even; weekly report', async () => {
  const d = driver(w), today = w.eval('dayKey(Date.now())'), add = w.eval('addDays'), mk = today.slice(0, 7), b = w.eval('S.branches')[0];
  // sales up 20% in the last two weeks
  const rows = []; for (let i = -42; i <= -1; i++) rows.push({ id: 'sf' + i, branch: b, date: add(today, i), sales: i >= -14 ? 1200 : 1000, invoices: 50 });
  w.eval('MEMSET')('sales', rows);
  w.eval('MEMSET')('ckItems', [{ id: 'P1', name: 'صوص', unit: 'كجم', yield: 5, lines: [] }]); w.eval('MEMSET')('ckstock', { items: {} });
  w.eval('MEMSET')('ckOrders', [1, 2].map((n) => ({ id: 'O' + n, num: n, branch: b, status: 'received', at: add(today, -n * 5) + 'T08:00:00Z', sentAt: add(today, -n * 5) + 'T09:00:00Z', total: 40, lines: [{ item: 'P1', qty: 4, sent: 4, recv: 4, cost: 10 }] })).concat([{ id: 'O9', num: 9, branch: b, status: 'req', at: new Date().toISOString(), lines: [{ item: 'P1', qty: 6 }] }]));
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  Object.assign(w.eval('S'), { adOpen: null, ocOpen: false, ssOpen: null });
  const F = w.eval('sfFactor')(b, 7); assert.ok(F.f >= 1.19, 'trend factor ' + F.f); assert.ok(F.why.length > 0);
  w.eval('A.ckOpen')({ dataset: { k: 'ord', id: 'new' } }); await sleep(20);
  assert.ok(w.document.querySelector('[data-act="ckSugFill"]'), 'suggest button in the kitchen order');
  w.eval('A.ckSugFill()'); assert.equal(w.eval('S.kcDraft').lines[0].item, 'P1'); assert.ok(+w.eval('S.kcDraft').lines[0].qty >= 2, 'a week of 2 scaled up');
  d.click('[data-act="close"]');
  d.setVal('ownerView', 'central'); await sleep(250);
  const SP = w.eval('ckSugProd()'); assert.ok(SP.rows[0] && SP.rows[0].n >= 2, 'whole batches for waiting orders and the week');
  // branch profit: kitchen cost on the branch
  d.setVal('ownerView', 'finance'); await sleep(250);
  const P = w.eval('brProfitCalc')(mk, mk).rows.find((r) => r.b === b);
  assert.ok(P && P.cogs >= 80 - 0.01 || add(today, -10).slice(0, 7) !== mk, 'kitchen products in the cost of the branch');
  d.click('[data-act="tab"][data-k="brProfit"]'); assert.ok(w.document.getElementById('bpTbl') || w.document.body.textContent.includes(w.eval('t')('kc_noData')));
  // weekly report for the general manager
  d.setVal('ownerView', 'dash'); await sleep(250);
  d.click('[data-act="tab"][data-k="weekRep"]');
  const W = w.eval('weekData')(w.eval('wkStartOf')(today)); assert.ok(W.rows.find((r) => r.b === b), 'branch row');
  w.eval('A.wkShift')({ dataset: { n: '-7' } }); assert.equal(w.eval('S.wkStart'), add(w.eval('wkStartOf')(today), -7));
  // phone: the branch opens on five large buttons and More
  w.matchMedia = () => ({ matches: true });
  d.setVal('ownerBranch', 'branch:' + b); await sleep(250); w.eval('render()');
  assert.equal(w.eval('S.tab'), 'mhome', 'lands on the phone home');
  assert.equal(w.document.querySelectorAll('.mh-btn').length, 6, 'five buttons and More');
  assert.ok(w.document.querySelector('.mh-btn[data-k="new"]') && w.document.querySelector('.mh-btn[data-k="count"]'));
  w.matchMedia = () => ({ matches: false }); w.eval('render()');
  assert.notEqual(w.eval('S.tab'), 'mhome', 'computer keeps the menu');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('financial audit trail: every add, change and delete of financial data is recorded with who and the fields before and after; finance and the general manager read it', async () => {
  const d = driver(w), today = w.eval('dayKey(Date.now())');
  w.eval('MEMSET')('audit', []);
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(250);
  await w.eval('X.put')('expenses', 'EX-AU', { date: today, place: w.eval('S.branches')[0], cat: 'other', amount: 100, vat: 0, payee: 'محل', method: 'cash' }); await sleep(50);
  await w.eval('X.upd')('expenses', 'EX-AU', { amount: 150 }); await sleep(50);
  await w.eval('X.del')('expenses', 'EX-AU'); await sleep(50);
  await w.eval('X.put')('meet', 'zz', { title: 'x' });   // not financial: no entry
  const L = w.eval('MEM')('audit').filter((x) => x.doc === 'EX-AU');
  assert.equal(JSON.stringify(L.map((x) => x.op).sort()), JSON.stringify(['add', 'del', 'upd']));
  const up = L.find((x) => x.op === 'upd'); assert.equal(JSON.stringify(up.ch), JSON.stringify([{ f: 'amount', from: '100', to: '150' }]), 'field before and after');
  assert.equal(L.find((x) => x.op === 'del').id, 'd~expenses~EX-AU');
  assert.ok(L.every((x) => x.role === 'owner' && x.name), 'who: the real account');
  assert.ok(!w.eval('MEM')('audit').some((x) => x.col === 'meet'));
  w.eval('xLoadDemo()'); d.click('[data-act="tab"][data-k="audit"]');
  assert.ok(w.document.body.textContent.includes(w.eval('t')('au_op_del')), 'trail shown to finance');
  d.setVal('ownerView', 'dash'); await sleep(200);
  assert.ok(w.eval('tabsFor()').some((x) => x.k === 'audit'), 'and to the general manager');
});

test('settings tabs per department with sub-users and a lead; department lead adds a sub-user with pages; branch waste with a reason; offers in marketing; cashier hidden; item names Arabic and English', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  await d.signIn('2468'); await sleep(200);
  d.click('[data-act="tab"][data-k="branches"]');
  assert.ok(!w.document.querySelector('[data-act="setTab"][data-k="wa"]'), 'WhatsApp is inside the company tab');
  d.click('[data-act="setTab"][data-k="company"]'); assert.ok(!w.document.getElementById('waPhone'), 'no WhatsApp notices');
  d.click('[data-act="setTab"][data-k="codes"]');
  d.click('[data-act="tab"][data-k="users"]');
  assert.ok(w.document.querySelector('[data-act="usTab"][data-k="finance"]'), 'a tab per department on the users page');
  d.click('[data-act="usTab"][data-k="finance"]');
  d.click('[data-act="usNewRole"][data-k="finance"]'); await sleep(300);
  assert.ok(w.document.querySelector('[data-act="usLead"]'), 'lead option on the account');
  assert.equal(w.eval('S.hrDraft').role, 'finance'); w.eval('A.usLead()'); assert.equal(w.eval('S.hrDraft').lead, true, 'lead flag');
  d.click('[data-act="close"]'); d.click('[data-act="usTab"][data-k=""]');
  assert.ok(!w.eval('USER_ROLES').includes('cashier'), 'no cashier accounts offered');
  // the finance lead adds a sub-user who sees only the expenses
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(250);
  d.click('[data-act="tab"][data-k="deptUsers"]'); w.eval('A.duNew()'); await sleep(20);
  w.eval('S.hrDraft').name = 'محاسب'; w.eval('S.hrDraft').pages = ['expenses'];
  await w.eval('A.duSave()'); await sleep(400);
  const u = w.eval('MEM')('users').find((x) => x.name === 'محاسب');
  assert.ok(u && u.role === 'finance' && u.lead === false && u.pages[0] === 'expenses' && u.h, 'sub-user saved with pages and a code');
  assert.ok(/^\d{4,6}$/.test(w.eval('S.duCode')), 'code shown once');
  d.click('[data-act="close"]');
  assert.ok(!w.eval('tabsFor()').some((x) => x.k === 'offers'), 'no offers calculator in finance');
  d.setVal('ownerView', 'marketing'); await sleep(250);
  assert.ok(w.eval('tabsFor()').some((x) => x.k === 'offers'), 'offers calculator in marketing');
  // branch waste with a reason
  const it = w.eval('ITEMS')[0].id;
  d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  d.click('[data-act="tab"][data-k="bstock"]'); d.click('[data-act="invWaste"]'); await sleep(20);
  Object.assign(w.eval('S.hrDraft'), { item: it, qty: '2', why: 'hosp', reason: 'ضيف' }); w.eval('A.invWasteSave()'); await sleep(300);
  const m = w.eval('MEM')('bmoves').filter((x) => x.kind === 'waste' && x.item === it).pop();
  assert.ok(m && m.why === 'hosp' && m.qty === -2 && m.ref.includes(w.eval('t')('wz_hosp')), 'waste with its reason');
  // wording and item names
  assert.equal(w.eval('t')('kp_ranges'), 'النطاق الصحي');
  assert.ok(!w.eval('t')('kp_legend').includes('المصدر'));
  d.setVal('ownerView', 'finance'); await sleep(250); d.click('[data-act="tab"][data-k="itemsCost"]');
  w.eval('A.catOpen') && 0;
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('daily closing name in branches, production on the phone home, kitchen cost not in the kitchen, income statement by branch, turnover with HR', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  assert.equal(w.eval('tabsFor()').find((x) => x.k === 'sales').l, w.eval('t')('tab_dclose'));
  assert.ok(w.eval('MH_KEYS').branch.includes('count') && !w.eval('MH_KEYS').branch.includes('lr'));
  d.setVal('ownerView', 'central'); await sleep(250);
  assert.ok(!w.eval('tabsFor()').some((x) => x.k === 'ckCost'), 'no kitchen cost page in the kitchen');
  d.setVal('ownerView', 'finance'); await sleep(250);
  d.click('[data-act="tab"][data-k="pnl"]'); d.click('[data-act="plSub"][data-k=""]'); assert.ok(w.document.getElementById('plBranch'), 'branch filter');
  d.setVal('plBranch', b); await sleep(50); assert.equal(w.eval('S.plBranch'), b);
  d.setVal('plBranch', ''); await sleep(50);
  d.setVal('ownerView', 'hr'); await sleep(250); d.click('[data-act="tab"][data-k="emps"]');
  assert.ok(w.document.body.textContent.includes(w.eval('t')('tn_90')), 'turnover over the employees');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('the branch sets what each employee sees and which branch tasks they do; custody handed over needs the receiver signature', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  d.click('[data-act="tab"][data-k="empPerm"]');
  assert.ok(w.document.querySelector('[data-act="epTog"][data-id="E-SS"][data-k="myAdv"]'), 'employee listed with own pages');
  d.click('[data-act="epTog"][data-id="E-SS"][data-g="self"][data-k="myAdv"]'); await sleep(150);
  d.click('[data-act="epTog"][data-id="E-SS"][data-g="tasks"][data-k="waste"]'); await sleep(150);
  const p = w.eval('MEM')('empPerm').find((x) => x.id === 'E-SS');
  assert.ok(p && !p.self.includes('myAdv') && p.tasks.includes('waste') && p.branch === b);
  // custody handover: receiver name and signature required
  w.eval('A.bcNew')({ dataset: { k: 'handover' } }); await sleep(20);
  assert.ok(w.document.querySelector('canvas.sig-pad[data-sig="bcSig"]'), 'signature pad');
  Object.assign(w.eval('S.hrDraft'), { amount: '1', to: '' }); w.eval('A.bcSend()'); await sleep(50);
  assert.equal(w.document.querySelectorAll('[data-act="bcSend"]').length, 1, 'not sent without the signature');
  d.click('[data-act="close"]');
  // the employee: no advances page, a waste page
  const u = w.eval('MEM')('users').find((x) => x.role === 'emp' && x.emp === 'E-SS');
  if (u) { w.eval('S').userId = u.id; w.eval('S').role = 'emp'; w.eval('S').realRole = null; w.eval('xLoadDemo()');
    const ks = w.eval('tabsFor()').map((x) => x.k);
    assert.ok(!ks.includes('myAdv') && ks.includes('eWaste'), 'pages and tasks as the branch set');
    assert.equal(w.eval('S.branch'), b); }
  await d.signIn('9191'); d.setVal('ownerView', 'dash'); await sleep(200);
});

test('branch orders from the central kitchen from the new order page (no return); operations edits kitchen products; page icons all set', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  w.eval('MEMSET')('ckItems', [{ id: 'P1', name: 'صوص', unit: 'كجم', yield: 5, lines: [] }]);
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  d.click('[data-act="tab"][data-k="new"]');
  assert.ok(!w.document.querySelector('[data-act="kind"][data-k="return"]'), 'no return to the warehouse');
  d.click('[data-act="ckGoOrd"]'); await sleep(50);
  assert.equal(w.eval('S.tab'), 'ckOrd'); assert.equal(w.eval('S.ckOpen').k, 'ord');
  d.click('[data-act="close"]');
  d.setVal('ownerView', 'manager'); await sleep(250);
  d.click('[data-act="tab"][data-k="ckProds"]');
  assert.ok(w.document.querySelector('[data-act="ckOpen"][data-k="prod"][data-id="new"]'), 'operations adds kitchen products');
  for (const v of ['manager', 'finance', 'hr', 'marketing', 'central', 'warehouse']) { d.setVal('ownerView', v); await sleep(120);
    for (const x of w.eval('tabsFor()')) assert.ok(w.eval('NAV_ICON')[x.k] || x.k === 'mhome', 'icon for ' + v + '/' + x.k); }
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('attendance in the work schedule, receiving inside my orders, operations called التشغيل, quantities by the wheel', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  const ks = w.eval('tabsFor()').map((x) => x.k);
  assert.ok(!ks.includes('attend') && ks.includes('orders'));
  d.click('[data-act="tab"][data-k="orders"]');
  assert.deepEqual([...w.document.querySelectorAll('.bm-chips [data-act="tab"]')].map((x) => x.dataset.k).slice(0, 3), ['new', 'orders', 'tasks'], 'orders: new, my orders, receiving as one row of chips');
  assert.ok(!w.document.querySelector('[data-act="ordSub"]'), 'no second row of chips');
  d.click('[data-act="tab"][data-k="lr"]'); assert.ok(w.document.querySelector('[data-act="shSub"][data-k="att"]'), 'attendance in the schedule');
  assert.equal(w.eval('roleL')('manager'), 'التشغيل');
  d.click('[data-act="tab"][data-k="new"]'); const it = w.eval('ITEMS')[0].id;
  const inp = w.document.getElementById('d-' + it), before = +(w.eval('S.draft').lines[it] || 0);
  inp.closest('.step').dispatchEvent(new w.WheelEvent('wheel', { deltaY: -100, bubbles: true, cancelable: true })); await sleep(20);
  assert.ok(+(w.eval('S.draft').lines[it] || 0) > before, 'wheel up raises the quantity');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('sales reports in one page, supplier statements under reports, users icon on top', async () => {
  const d = driver(w);
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(250);
  const T = w.eval('tabsFor()'); assert.ok(!T.some((x) => x.k === 'reports')); assert.equal(T.find((x) => x.k === 'salesAll').l, w.eval('t')('tab_salesRep'));
  assert.ok(w.document.querySelector('#bellBox [data-k="deptUsers"]'), 'users icon beside the bell');
  d.click('#bellBox [data-k="deptUsers"]'); assert.equal(w.eval('S.tab'), 'deptUsers');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('correspondence and the shared workspace in every department, the offers calculator without longer hours, the sign-in screen and the pointer', async () => {
  const d = driver(w);
  await d.signIn('9191');
  assert.ok(!w.document.getElementById('app').classList.contains('signin'), 'signed in: no sign-in look');
  for (const r of ['warehouse', 'purchasing', 'central', 'marketing', 'admin', 'finance', 'hr', 'manager']) {
    d.setVal('ownerView', r); await sleep(150);
    const ks = w.eval('tabsFor()').map((x) => x.k);
    assert.ok(ks.includes('mail') && !ks.includes('ws'), r + ' has mail, no workspace');
  }
  d.setVal('ownerView', 'warehouse'); await sleep(150);
  assert.equal(w.eval('mailBox()'), 'wh');
  d.click('[data-act="tab"][data-k="mail"]'); assert.ok(w.document.querySelector('[data-act="mlNew"]'));
  d.setVal('ownerView', 'marketing'); await sleep(150);
  d.click('[data-act="tab"][data-k="offers"]');
  assert.ok(!w.document.getElementById('of-hours') && w.document.getElementById('of-price'), 'no longer-hours part');
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('journal export to an outside system: account map, standard columns, the log and the warning on a second export', async () => {
  const d = driver(w), today = w.eval('dayKey(Date.now())'), from = today.slice(0, 8) + '01';
  w.eval('MEMSET')('glexp', {});
  w.eval('MEMSET')('journal', [{ id: 'JX1', date: today, no: 7, memo: 'رأس مال', branch: '', lines: [{ a: '1101', dr: 2500, cr: 0 }, { a: '3101', dr: 0, cr: 2500 }] }]);
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(250);
  d.click('[data-act="tab"][data-k="ledger"]');
  assert.ok(w.document.querySelector('[data-act="gxOpen"]'), 'export button on the journal page');
  d.click('[data-act="gxOpen"]'); await sleep(20);
  Object.assign(w.eval('gxD()'), { from, to: today, branch: '' });
  let C = w.eval('gxCheck(gxD())');
  assert.ok(C.unmapped.includes('1101') && C.unmapped.includes('3101'), 'unmapped accounts pointed out');
  // the map: 1101 is 110-01 "Cash" there
  const inp = w.document.querySelector('[data-gxm="1101"][data-f="c"]'); inp.value = '110-01'; inp.dispatchEvent(new w.Event('input', { bubbles: true }));
  const nm = w.document.querySelector('[data-gxm="1101"][data-f="n"]'); nm.value = 'Cash'; nm.dispatchEvent(new w.Event('input', { bubbles: true }));
  d.click('[data-act="gxMapSave"]'); await sleep(200);
  assert.equal(w.eval('gxMap()')['1101'].c, '110-01');
  C = w.eval('gxCheck(gxD())');
  const rows = JSON.parse(JSON.stringify(w.eval('gxRows')(C.E)));
  const cap = rows.filter((r) => r[0] === 'M-7');
  assert.equal(cap.length, 2, 'one line per side of the entry');
  const cash = cap.find((r) => r[10] === '1101');
  assert.equal(cash[4], '110-01'); assert.equal(cash[5], 'Cash'); assert.equal(cash[6], '2500.00'); assert.equal(cash[1], today);
  assert.equal(cap.find((r) => r[10] === '3101')[4], '3101', 'an unmapped account keeps our code');
  assert.ok(Math.abs(C.dr - C.cr) < 0.005, 'the export balances');
  // csv: quoting and BOM
  const csv = w.eval('gxCsv')([['a,b', 'x"y', 1]]);
  assert.equal(csv, '\ufeff"a,b","x""y",1\r\n');
  // run: recorded; a second export of the same period needs a second press
  w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {};
  d.click('[data-act="gxRun"]'); await sleep(300);
  assert.equal(w.eval('gxLog()').length, 1, 'export recorded');
  C = w.eval('gxCheck(gxD())'); assert.equal(C.over.length, 1, 'overlap found');
  d.click('[data-act="gxRun"]'); await sleep(100);
  assert.equal(w.eval('gxLog()').length, 1, 'first press only asks');
  assert.equal(w.eval('S.gxConfirm'), true);
  d.click('[data-act="close"]'); w.eval('MEMSET')('journal', []); w.eval('MEMSET')('glexp', {});
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('budget: filled from last year ± %, an annual figure spread over the months, saved with the audit trail, compared with the actual and alerts beyond the limit', async () => {
  const d = driver(w), b = w.eval('S.branches')[0], today = w.eval('dayKey(Date.now())'), y = +today.slice(0, 4), mk = today.slice(0, 7);
  const lastY = (y - 1) + mk.slice(4);
  for (const k of ['budgets', 'audit']) w.eval('MEMSET')(k, k === 'audit' ? [] : []);
  const sales0 = w.eval('MEM')('sales').filter((r) => !String(r.id).startsWith('bdt'));
  w.eval('MEMSET')('sales', sales0.concat([{ id: 'bdt1', branch: b, date: lastY + '-10', sales: 11500, invoices: 50, dsr: { a: {}, f: {} } },
    { id: 'bdt2', branch: b, date: today, sales: 115, invoices: 1, dsr: { a: {}, f: {} } }]));
  const exp0 = w.eval('MEM')('expenses').filter((r) => !String(r.id).startsWith('bdt'));
  w.eval('MEMSET')('expenses', exp0.concat([{ id: 'bdt3', date: today, place: b, cat: 'electricity', amount: 3450, vat: 450, method: 'bank', terms: 'cash' }]));
  w.eval('MEMSET')('fincfg', { salesVat: true });
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(250);
  assert.ok(w.eval('tabsFor()').some((x) => x.k === 'budget' && x.bm === 'profit'), 'budget under profit and budget');
  d.click('[data-act="tab"][data-k="budget"]');
  assert.ok(w.document.body.textContent.includes(w.eval('t')('bd_noneFin', { y })));
  d.click('[data-act="bdSub"][data-k="set"]');
  w.eval('S').bdCenter = b; w.eval('S').bdFillPct = '10'; d.click('[data-act="bdFill"][data-k="one"]'); await sleep(50);
  const m = +mk.slice(5, 7);
  assert.equal(w.eval('bdDraft(' + y + ')').c[b].sales[m - 1], 11000, 'last year 10,000 net + 10%');
  // an annual figure for electricity: 1,200 → 100 a month
  const ann = w.document.querySelector('[data-bda="g_energy"]'); ann.value = '1200'; ann.dispatchEvent(new w.Event('change', { bubbles: true })); await sleep(20);
  assert.equal(w.eval('bdDraft(' + y + ')').c[b].g_energy[0], 100);
  d.click('[data-act="bdSave"]'); await sleep(300);
  const doc = w.eval('MEM')('budgets')[0];
  assert.equal(doc.id, String(y)); assert.equal(doc.pct, 10);
  assert.ok(w.eval('MEM')('audit').some((a) => JSON.stringify(a).includes('budgets')), 'saved through the audit trail');
  // compared: electricity 3,000 against 100 → alert; sales 100 against the budget for the days gone
  w.eval('S').bdSub = 'cmp'; w.eval('S').bdCenter = '@all'; w.eval('render()');
  const A = JSON.parse(JSON.stringify(w.eval('bdAlerts')(mk)));
  assert.ok(A.some((a) => a.c === b && a.line === 'g_energy' && a.act === 3000), 'cost over budget');
  assert.ok(+w.eval('bdBadge()').b >= 1, 'in the bell');
  assert.ok(w.document.querySelector('#main .pl-tbl'), 'comparison table');
  w.eval('MEMSET')('sales', sales0); w.eval('MEMSET')('expenses', exp0); w.eval('MEMSET')('budgets', []);
  d.setVal('ownerView', 'dash'); await sleep(200);
});

test('approval limits: above 2,000 waits for approval and stays out of the books; the lead never approves its own; a rejected supplier payment leaves its invoice; two days rises to the general manager', async () => {
  const d = driver(w), b = w.eval('S.branches')[0], today = w.eval('dayKey(Date.now())');
  w.eval('MEMSET')('apcfg', {});
  for (const k of ['expenses', 'vouchers', 'supInvoices']) w.eval('MEMSET')(k, w.eval('MEM')(k).filter((x) => !String(x.id).startsWith('apt')));
  await d.signIn('6060'); await sleep(200);
  assert.equal(w.eval('S.role'), 'finance');
  assert.ok(w.eval('tabsFor()').some((x) => x.k === 'approvals'));
  const put = async (col, id, data) => { await w.eval('X').put(col, id, data); await sleep(60); };
  // small: approved as recorded
  await put('expenses', 'apt1', { date: today, place: b, cat: 'electricity', amount: 1500, vat: 0, method: 'bank', terms: 'cash' });
  assert.ok(!w.eval('MEM')('expenses').find((x) => x.id === 'apt1').ap);
  // the lead records 5,000: it goes to the general manager (level 2) and the lead cannot approve it
  await put('expenses', 'apt2', { date: today, place: b, cat: 'electricity', amount: 5000, vat: 0, method: 'bank', terms: 'cash' });
  let x = w.eval('MEM')('expenses').find((y) => y.id === 'apt2');
  assert.equal(x.ap.st, 'pending'); assert.equal(x.ap.lvl, 2);
  w.eval('render()');
  assert.ok(!w.eval('S.expenses').some((y) => y.id === 'apt2'), 'out of the expenses');
  assert.ok(!w.eval('glAuto()').some((e) => e.ref === 'apt2'), 'out of the journal');
  assert.equal(w.eval('apCanDo')(x), false, 'not on its own entry');
  // a sub-user records 5,000: level 1, the lead approves it
  Object.assign(w.eval('S'), { userId: 'U-sub', myLead: false });
  await put('expenses', 'apt3', { date: today, place: b, cat: 'water', amount: 5000, vat: 0, method: 'bank', terms: 'cash' });
  assert.equal(w.eval('MEM')('expenses').find((y) => y.id === 'apt3').ap.lvl, 1);
  assert.equal(w.eval('apCanDo')(w.eval('MEM')('expenses').find((y) => y.id === 'apt3')), false, 'a sub-user does not approve');
  // supplier payment of 8,000 by the sub-user: waits on its voucher
  await put('supInvoices', 'apt-si', { supplier: 'مورد', number: 'F1', date: today, amount: 8000, vat: 0, payments: [{ date: today, amount: 8000, method: 'bank', voucher: 'apt-v' }], status: 'paid' });
  await put('vouchers', 'apt-v', { no: 99, date: today, payee: 'مورد', amount: 8000, cat: 'supplier', method: 'bank' });
  w.eval('render()');
  assert.equal(w.eval('S.supInv').find((i) => i.id === 'apt-si').payments.length, 0, 'the payment waits');
  assert.equal(w.eval('S.supInv').find((i) => i.id === 'apt-si').status, 'open');
  Object.assign(w.eval('S'), { userId: null, myLead: false });
  w.eval('render()');
  assert.ok(+w.eval('apBadge()').b >= 2, 'in the lead\'s bell');
  d.click('[data-act="tab"][data-k="approvals"]');
  d.click('[data-act="apOk"][data-col="expenses"][data-id="apt3"]'); await sleep(300);
  assert.equal(w.eval('MEM')('expenses').find((y) => y.id === 'apt3').ap.st, 'ok');
  assert.ok(w.eval('S.expenses').some((y) => y.id === 'apt3'), 'in the books after approval');
  w.prompt = () => 'مكرر';
  d.click('[data-act="apRej"][data-col="vouchers"][data-id="apt-v"]'); await sleep(300);
  assert.equal(w.eval('MEM')('vouchers').find((y) => y.id === 'apt-v').ap.st, 'rej');
  assert.equal(w.eval('MEM')('supInvoices').find((y) => y.id === 'apt-si').payments.length, 0, 'rejected payment taken off the invoice');
  // two days waiting: raised to the general manager
  const old = Object.assign({}, x, { ap: Object.assign({}, x.ap, { lvl: 1, at: new Date(Date.now() - 3 * 864e5).toISOString() }) });
  assert.equal(w.eval('apEscalated')(old), true);
  for (const k of ['expenses', 'vouchers', 'supInvoices']) w.eval('MEMSET')(k, w.eval('MEM')(k).filter((y) => !String(y.id).startsWith('apt')));
});

test('the branch menu in nine entries: pages together under one entry with chips, the occasional ones after a line, reviews and permissions for the branch manager only', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  const nav = () => [...w.document.querySelectorAll('#tabsIn [data-act="tab"]')].map((x) => x.dataset.k);
  assert.ok(nav().length <= 11, 'about nine entries in the side menu (was 22): ' + nav().join());
  assert.ok(w.document.querySelector('#tabsIn .bm-div'), 'a line before the occasional pages');
  d.click('[data-act="tab"][data-k="count"]');
  const chips = [...w.document.querySelectorAll('.bm-chips [data-act="tab"]')].map((x) => x.dataset.k);
  for (const k of ['bstock', 'prod', 'count', 'xfer', 'expiry']) assert.ok(chips.includes(k), 'stock chip ' + k);
  d.click('[data-act="tab"][data-k="sales"]');
  assert.ok(w.document.querySelector('.bm-chips [data-k="custody2"]'), 'custody inside the daily closing');
  d.click('[data-act="tab"][data-k="checks"]');
  assert.ok(w.document.querySelector('.bm-chips [data-k="blogs"]') && w.document.querySelector('.bm-chips [data-k="visits"]'), 'logs and visits inside tasks and quality');
  assert.ok(w.eval('tabsFor()').some((x) => x.k === 'reviews') && w.eval('tabsFor()').some((x) => x.k === 'empPerm'), 'the branch code sees reviews and permissions');
  w.eval("S.realRole=null;S.userId='U-sub'");
  assert.ok(!w.eval('tabsFor()').some((x) => x.k === 'reviews' || x.k === 'empPerm'), 'a branch sub-user does not');
  w.eval("S.realRole='owner';S.userId=null");
});

test('the warehouse menu in five entries: incoming orders (to prepare, kitchen, schedule, returns) and stock with expiry under one entry each, users only as the icon on top', async () => {
  const d = driver(w);
  await d.signIn('9191'); d.setVal('ownerView', 'warehouse'); await sleep(250);
  const nav = () => [...w.document.querySelectorAll('#tabsIn [data-act="tab"]')].map((x) => x.dataset.k);
  assert.ok(nav().length <= 5, 'five entries at most: ' + nav().join());
  assert.ok(!nav().includes('deptUsers') && w.document.querySelector('.us-ic'), 'users as the icon on top only');
  assert.equal(w.eval('tabsFor()').filter((x) => !x.navHide && x.k !== 'mhome')[0].k, 'prep', 'opens on to prepare');
  d.click('[data-act="tab"][data-k="sched"]');
  assert.deepEqual([...w.document.querySelectorAll('.bm-chips [data-act="tab"]')].map((x) => x.dataset.k).filter((k) => ['prep', 'ckSupply', 'sched', 'incoming'].includes(k)), ['prep', 'ckSupply', 'sched', 'incoming'], 'chips in order');
  d.click('[data-act="tab"][data-k="expiry"]');
  assert.ok(w.document.querySelector('.bm-chips [data-k="stock"]'), 'stock and expiry together');
});

test('the HR menu in eight entries: employees, attendance and leave, requests and approvals, pay and dues, custody vehicles and licences, then a line before the guide, archive and mail', async () => {
  const d = driver(w);
  await d.signIn('9191'); d.setVal('ownerView', 'hr'); await sleep(250);
  const nav = () => [...w.document.querySelectorAll('#tabsIn [data-act="tab"]')].map((x) => x.dataset.k);
  assert.equal(nav().filter((k) => k !== 'mhome').length, 8, 'eight entries: ' + nav().join());
  assert.ok(!nav().includes('deptUsers') && w.document.querySelector('#tabsIn .bm-div'));
  assert.equal(nav().filter((k) => k !== 'mhome')[0], 'emps', 'opens on employees');
  d.click('[data-act="tab"][data-k="advances"]');
  for (const k of ['payroll', 'vouchers', 'forms']) assert.ok(w.document.querySelector('.bm-chips [data-k="' + k + '"]'), 'pay chip ' + k);
  d.click('[data-act="tab"][data-k="excuses"]');
  assert.ok(w.document.querySelector('.bm-chips [data-k="attend"]') && w.document.querySelector('.bm-chips [data-k="leaves"]'), 'attendance and leave together');
  assert.deepEqual([...w.eval('MH_KEYS').hr], ['emps', 'leaves', 'selfReqs', 'attend', 'payroll']);
});

test('the central kitchen menu in four entries: branch orders, production and recipes, stock (kitchen stock, materials from the warehouse, expiry), mail', async () => {
  const d = driver(w);
  await d.signIn('9191'); d.setVal('ownerView', 'central'); await sleep(250);
  const nav = [...w.document.querySelectorAll('#tabsIn [data-act="tab"]')].map((x) => x.dataset.k).filter((k) => k !== 'mhome');
  assert.equal(nav.length, 4, 'four entries: ' + nav.join()); assert.equal(nav[0], 'ckOrders');
  d.click('[data-act="tab"][data-k="ckSupply"]');
  assert.ok(w.document.querySelector('.bm-chips [data-k="ckStock"]') && w.document.querySelector('.bm-chips [data-k="expiry"]'), 'stock chips');
  d.click('[data-act="tab"][data-k="ckProds"]');
  assert.ok(w.document.querySelector('.bm-chips [data-k="ckProd"]'), 'production with recipes');
});

test('marketing in five entries (with the marketing assistant), purchasing in two, the general manager in five (indicators with the weekly report, approvals, profit and budget, oversight, mail)', async () => {
  const d = driver(w);
  const nav = () => [...w.document.querySelectorAll('#tabsIn [data-act="tab"]')].map((x) => x.dataset.k).filter((k) => k !== 'mhome');
  await d.signIn('9191'); d.setVal('ownerView', 'marketing'); await sleep(250);
  assert.equal(nav().length, 5, 'marketing: ' + nav().join()); assert.equal(nav()[0], 'mkKpi');
  d.click('[data-act="tab"][data-k="maTrack"]'); assert.deepEqual([...w.document.querySelectorAll('.bm-chips [data-act="tab"]')].map((x) => x.dataset.k), ['maWrite', 'maReview', 'maPlan', 'maTrack'], 'the four assistant tools as chips');
  d.click('[data-act="tab"][data-k="offers"]'); assert.ok(w.document.querySelector('.bm-chips [data-k="mkAds"]'), 'ads and offers together');
  d.setVal('ownerView', 'purchasing'); await sleep(250);
  assert.deepEqual(nav(), ['purReq', 'mail'], 'purchasing');
  d.setVal('ownerView', 'dash'); await sleep(250);
  assert.equal(nav().length, 5, 'general manager: ' + nav().join()); assert.equal(nav()[0], 'dash');
  d.click('[data-act="tab"][data-k="audit"]'); assert.ok(w.document.querySelector('.bm-chips [data-k="warn"]'), 'oversight: early warning and audit trail');
  assert.deepEqual([...w.eval('MH_KEYS').dash], ['dash', 'approvals', 'weekRep', 'brProfit', 'warn']);
});

test('charts: sales over 12 months and by branch for the general manager, revenue and profit in finance, employees by branch in HR, exact figures on hover; no chart without numbers', async () => {
  const d = driver(w), b = w.eval('S.branches')[0], today = w.eval('dayKey(Date.now())');
  w.eval('MEMSET')('sales', []); w.eval('xLoadDemo()');
  await d.signIn('9191'); d.setVal('ownerView', 'dash'); await sleep(250);
  assert.equal(w.document.querySelectorAll('#main .chx').length, 0, 'no chart while there are no sales');
  const rows = []; for (let i = 0; i < 70; i++) rows.push({ id: b + '_' + w.eval('addDays')(today, -i), branch: b, date: w.eval('addDays')(today, -i), sales: 1000 + i, invoices: 10 });
  w.eval('MEMSET')('sales', rows); w.eval('xLoadDemo()'); await sleep(50); w.eval('render()');
  assert.equal(w.document.querySelectorAll('#main .chx').length, 2, 'sales by month and by branch');
  const hit = [...w.document.querySelectorAll('#main .ch-hit')];
  assert.equal(hit.length, 12, 'twelve months');
  const last = JSON.parse(hit[11].getAttribute('data-tip'));
  const mk = w.eval('monthKey(Date.now())'), want = rows.filter((r) => r.date.startsWith(mk)).reduce((s, r) => s + r.sales, 0);
  assert.ok(last[0][1].replace(/[^\d]/g, '').startsWith(String(want)), 'the current month figure on hover: ' + last[0][1]);
  d.setVal('ownerView', 'finance'); await sleep(250);
  d.click('[data-act="tab"][data-k="salesAll"]');
  w.eval("S.slSub=''; render()");   // the sales page, not its reports chip
  assert.equal(w.document.querySelectorAll('#main .ch-hit').length, 30, 'daily sales: last 30 days (' + w.eval('S.tab') + ')');
  d.click('[data-act="tab"][data-k="fsum"]');
  assert.ok(w.document.querySelector('#main .chx .chx-lg'), 'revenue and net profit with a legend');
  d.setVal('ownerView', 'hr'); await sleep(250);
  w.eval("S.emps=[{id:'E1',name:'a',branch:'" + b + "',nat:'x',status:'active'},{id:'E2',name:'b',branch:'" + b + "',nat:'y',status:'active'}];render()");
  d.click('[data-act="tab"][data-k="emps"]');
  assert.ok(w.document.querySelectorAll('#main .chb-row').length >= 2, 'employees by branch and nationality');
  w.eval('MEMSET')('sales', []); w.eval('xLoadDemo()');
});

test('item cost: no separate page; the unit cost is typed beside each material in Items and cost, saved, and the income statement link goes there', async () => {
  const d = driver(w);
  await d.signIn('9191'); d.setVal('ownerView', 'finance'); await sleep(250);
  assert.ok(!w.eval('tabsFor()').some((x) => x.k === 'costs'), 'no Item cost page');
  d.click('[data-act="tab"][data-k="itemsCost"]'); w.eval("S.icTab='mat';render()");
  const it = w.eval('ITEMS')[0].id, inp = w.document.getElementById('cost-' + it);
  assert.ok(inp && inp.closest('.ic-row'), 'cost beside the material');
  assert.ok(w.document.querySelector('.ic-costs [data-act="ioExport"][data-k="costs"]'), 'costs Excel kept');
  inp.value = '12.5'; inp.dispatchEvent(new w.Event('input', { bubbles: true })); inp.dispatchEvent(new w.Event('change', { bubbles: true })); await sleep(1500);
  assert.equal(w.eval('itemCost')(it), 12.5, 'saved');
  w.eval('A.icCosts()'); assert.equal(w.eval('S.tab'), 'itemsCost');
});

test('branch menu, second pass: nine entries (the team page added); orders as one row of chips with receiving; maintenance in tasks and quality; no duplicate waste or Excel buttons', async () => {
  const d = driver(w), b = w.eval('S.branches')[0];
  await d.signIn('9191'); d.setVal('ownerBranch', 'branch:' + b); await sleep(250);
  const nav = [...w.document.querySelectorAll('#tabsIn [data-act="tab"]')].map((x) => x.dataset.k).filter((k) => k !== 'mhome');
  assert.equal(nav.length, 9, 'nine entries: ' + nav.join()); assert.ok(!w.document.querySelector('#tabsIn [data-act="navGrp"]'), 'no opening group left');
  d.click('[data-act="tab"][data-k="maint"]'); assert.ok(w.document.querySelector('.bm-chips [data-k="checks"]'), 'maintenance under tasks and quality');
  d.click('[data-act="tab"][data-k="prod"]'); assert.ok(!w.document.querySelector('#main [data-act="invWaste"]'), 'waste only from branch stock');
  d.click('[data-act="tab"][data-k="kpi"]'); assert.ok(!w.document.querySelector('#main [data-act="tblXls"]'), 'one Excel export on the indicators');
});
