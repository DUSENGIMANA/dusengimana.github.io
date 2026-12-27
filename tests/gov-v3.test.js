'use strict';
/* v3: representative changes, own organisation account, recommendation letters, completion and certificates, documents flag. */
const test = require('node:test');
const assert = require('node:assert');
process.env.ADMIN_PI_USERNAMES = 'user_admin';
const { loadServer } = require('../testlib/pi-fake');
const t = loadServer({ network: 'testnet', database: true, catalog: [] });
t.server.testHooks.legacyAgreement = false;
test.before(() => t.ready());

const post = (route, uid, body) => t.call('POST', route, { uid, body });
const admin = body => post('/api/admin/gov', 'admin', body);
const terms = { effectiveDate: '2027-01-01', termMonths: 24, platformRep: 'Founder', governingLaw: 'the laws of Rwanda' };
const form = { signatoryName: 'A B', signatoryTitle: 'Minister', officialEmail: 'a@b.rw', phone: '+250', address: 'Kigali', receivingPiUsername: 'user_g2', supportingDocuments: 'Letter', declarations: { signed: true, authority: true, accurate: true } };
const pdf = Buffer.from('%PDF-1.4 signed').toString('base64');
let orgId, pid, letterId;

test('set up an active organisation with an approved project', async () => {
  orgId = (await admin({ action: 'create_org', name: 'Ministry of Water', country: 'Rwanda' })).body.org.id;
  await admin({ action: 'add_member', orgId, username: 'user_g2', role: 'admin' });
  const ref = (await admin(Object.assign({ action: 'contract_send', orgId }, terms))).body.contract.ref;
  await post('/api/gov/contract/receive', 'g2', { ref });
  await post('/api/gov/contract/submit', 'g2', { ref, form, fileName: 's.pdf', fileBase64: pdf });
  assert.strictEqual((await admin({ action: 'contract_approve', orgId, ref })).statusCode, 200);
  const created = await post('/api/gov/project', 'g2', { title: 'Well', target: 100, minStake: 5, maxCap: 25 });
  assert.strictEqual(created.statusCode, 200, JSON.stringify(created.body));
  pid = created.body.project.id;
  await post('/api/gov/project/submit', 'g2', { id: pid });
  assert.strictEqual((await admin({ action: 'approve_project', projectId: pid })).statusCode, 200);
});

test('recommendation letters: only the government admin asks; only the platform admin decides', async () => {
  assert.strictEqual((await post('/api/gov/letter/request', 'p1', { purpose: 'Bank visit' })).statusCode, 403);
  assert.strictEqual((await post('/api/gov/letter/request', 'g2', { purpose: 'x' })).statusCode, 400);
  const asked = await post('/api/gov/letter/request', 'g2', { purpose: 'To show I represent the Ministry in this project' });
  assert.strictEqual(asked.statusCode, 200);
  letterId = asked.body.letter.id;
  assert.strictEqual((await post('/api/gov/mydocs', 'g2', {})).body.letters.length, 0, 'nothing to print before approval');
  assert.strictEqual((await post('/api/admin/gov', 'g2', { action: 'letter_decide', orgId, letterId, approve: true })).statusCode, 403);
  assert.strictEqual((await admin({ action: 'letter_decide', orgId, letterId, approve: false })).statusCode, 400, 'a reason is needed to decline');
  const ok = await admin({ action: 'letter_decide', orgId, letterId, approve: true });
  assert.strictEqual(ok.statusCode, 200);
  assert.match(ok.body.letter.no, /^CL-REC-/);
  assert.strictEqual((await admin({ action: 'letter_decide', orgId, letterId, approve: true })).statusCode, 409, 'decided only once');
  const mine = (await post('/api/gov/mydocs', 'g2', {})).body.letters;
  assert.strictEqual(mine.length, 1);
  assert.ok(mine[0].since, 'the date the person started representing the organisation is recorded');
  assert.strictEqual((await post('/api/gov/mydocs', 'p9', {})).body.letters.length, 0, 'others see nothing');
});

test('a project cannot be completed until the funding was paid with a transaction id', async () => {
  assert.strictEqual((await post('/api/admin/gov', 'g2', { action: 'complete_project', projectId: pid })).statusCode, 403);
  assert.strictEqual((await admin({ action: 'complete_project', projectId: pid })).statusCode, 409);
  t.server.govTransfers.set('tr_1', { id: 'tr_1', projectId: pid, orgId, status: 'sending', amount: 100, createdAt: Date.now() });
  assert.strictEqual((await admin({ action: 'complete_project', projectId: pid })).statusCode, 409, 'sending is not paid');
  t.server.govTransfers.set('tr_1', { id: 'tr_1', projectId: pid, orgId, status: 'paid', txid: 'tx_abc', amount: 100, createdAt: Date.now() });
  const done = await admin({ action: 'complete_project', projectId: pid, note: 'Handed over' });
  assert.strictEqual(done.statusCode, 200, JSON.stringify(done.body));
  assert.match(done.body.project.completion.no, /^CL-COOP-/);
  assert.strictEqual(done.body.project.completion.representatives[0].username, 'user_g2');
  assert.strictEqual((await admin({ action: 'complete_project', projectId: pid })).statusCode, 409, 'only once');
});

test('the representative at completion gets the certificate at once, even after being replaced', async () => {
  assert.strictEqual((await post('/api/gov/mydocs', 'g2', {})).body.certificates.length, 1);
  assert.strictEqual((await admin({ action: 'replace_member', orgId, oldUsername: 'user_g2', newUsername: 'user_g3', reason: 'x' })).statusCode, 400);
  assert.strictEqual((await post('/api/admin/gov', 'g2', { action: 'replace_member', orgId, oldUsername: 'user_g2', newUsername: 'user_g3', reason: 'Posted elsewhere' })).statusCode, 403);
  const r = await admin({ action: 'replace_member', orgId, oldUsername: 'user_g2', newUsername: 'user_g3', reason: 'Posted elsewhere' });
  assert.strictEqual(r.statusCode, 200, JSON.stringify(r.body));
  assert.strictEqual((await post('/api/gov/me', 'g2', {})).body.member, false, 'the old account loses the government portal');
  const me3 = (await post('/api/gov/me', 'g3', {})).body;
  assert.strictEqual(me3.member, true);
  assert.strictEqual(me3.role, 'admin');
  assert.strictEqual(me3.org.pastMembers[0].username, 'user_g2');
  assert.strictEqual(me3.org.pastMembers[0].reason, 'Posted elsewhere');
  const old = await post('/api/gov/mydocs', 'g2', {});
  assert.strictEqual(old.body.certificates.length, 1, 'the former representative keeps the certificate');
  assert.strictEqual(old.body.letters.length, 1, 'and the letter that was issued to them');
  assert.strictEqual((await post('/api/gov/mydocs', 'g3', {})).body.certificates.length, 0, 'the new representative did not represent at completion');
  assert.strictEqual((await admin({ action: 'replace_member', orgId, oldUsername: 'user_g3', newUsername: 'user_g2', reason: 'Back again' })).statusCode, 200);
});

test('an organisation with its own Pi account can represent itself', async () => {
  const r = await admin({ action: 'set_org_account', orgId, username: 'user_ministry_water', note: 'Pi account verified by Pi Network (as shown to the admin)' });
  assert.strictEqual(r.statusCode, 200);
  const me = (await post('/api/gov/me', 'ministry_water', {})).body;
  assert.strictEqual(me.member, true);
  assert.strictEqual(me.role, 'admin');
  assert.match(me.org.orgAccount.statement, /cannot see Pi verification/);
  assert.strictEqual((await post('/api/admin/gov', 'g2', { action: 'set_org_account', orgId, username: 'x' })).statusCode, 403);
  const other = (await admin({ action: 'create_org', name: 'Other', country: 'Kenya' })).body.org.id;
  assert.strictEqual((await admin({ action: 'set_org_account', orgId: other, username: 'user_ministry_water' })).statusCode, 409, 'one account, one organisation');
});

test('documents are public on Testnet; the flag is reported by /api/config', async () => {
  assert.strictEqual((await t.call('GET', '/api/config', {})).body.documentsPublic, true);
});
