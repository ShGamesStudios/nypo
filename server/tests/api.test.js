const { test, describe, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'findingit-test-'));
process.env.FINDINGIT_DATA_FILE = path.join(tmpDir, 'test-db.json');
process.env.FINDINGIT_SKIP_SEED = '1';
process.env.JWT_SECRET = 'test-secret-key';

const { startServer } = require('../src/index');

let baseUrl = '';
let httpServer = null;

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

async function api(pathname, options = {}) {
  const res = await fetch(`${baseUrl}${pathname}`, options);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: res.status, data: json };
}

describe('FINDINGIT API End-to-End Integration Tests', () => {
  let aliceToken = '';
  let bobToken = '';
  let charlieToken = '';
  let lostItemId = '';
  let foundItemId = '';
  let claimId = '';

  before(async () => {
    const started = await startServer(0);
    httpServer = started.server;
    const port = httpServer.address().port;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    if (httpServer) {
      await new Promise((resolve) => httpServer.close(resolve));
    }
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  test('health endpoint returns ok and 10 categories', async () => {
    const res = await api('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.data.status, 'ok');
    assert.equal(res.data.categories.length, 10);
  });

  test('registers users, validates inputs, and logs in', async () => {
    const badReg = await api('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'A', email: 'bad', password: '123' })
    });
    assert.equal(badReg.status, 400);
    assert.ok(badReg.data.errors.email);
    assert.ok(badReg.data.errors.password);

    const aliceRes = await api('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: 'Alice Student',
        email: 'alice@school.edu',
        password: 'password123',
        community: 'North Campus'
      })
    });
    assert.equal(aliceRes.status, 201);
    aliceToken = aliceRes.data.token;

    const bobRes = await api('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: 'Bob Finder',
        email: 'bob@school.edu',
        password: 'password123',
        community: 'North Campus'
      })
    });
    assert.equal(bobRes.status, 201);
    bobToken = bobRes.data.token;

    const charlieRes = await api('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        displayName: 'Charlie Outsider',
        email: 'charlie@school.edu',
        password: 'password123',
        community: 'South Colony'
      })
    });
    assert.equal(charlieRes.status, 201);
    charlieToken = charlieRes.data.token;

    const loginRes = await api('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'alice@school.edu', password: 'password123' })
    });
    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.data.token);
  });

  test('validates item submission, rejects non-image files, and creates lost & found items with PNG upload', async () => {
    const today = new Date().toISOString().slice(0, 10);

    // Unauthenticated post fails
    const unauth = await api('/api/items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test' })
    });
    assert.equal(unauth.status, 401);

    // Invalid file upload rejected
    const badForm = new FormData();
    badForm.append('type', 'lost');
    badForm.append('name', 'Blue Water Bottle');
    badForm.append('category', 'Water Bottles');
    badForm.append('location', 'Library 2nd Floor');
    badForm.append('eventDate', today);
    badForm.append('description', 'Navy blue stainless bottle with mountain sticker.');
    badForm.append('image', new Blob(['not an image'], { type: 'text/plain' }), 'evil.txt');

    const badUpload = await api('/api/items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${aliceToken}` },
      body: badForm
    });
    assert.equal(badUpload.status, 400);

    // Alice posts Lost: Blue Water Bottle with valid PNG
    const lostForm = new FormData();
    lostForm.append('type', 'lost');
    lostForm.append('name', 'Blue Water Bottle');
    lostForm.append('category', 'Water Bottles');
    lostForm.append('location', 'Main Library 2nd Floor');
    lostForm.append('eventDate', today);
    lostForm.append('description', 'Insulated navy blue metal bottle with white sticker near base.');
    lostForm.append('image', new Blob([TINY_PNG], { type: 'image/png' }), 'bottle.png');

    const lostRes = await api('/api/items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${aliceToken}` },
      body: lostForm
    });
    assert.equal(lostRes.status, 201);
    lostItemId = lostRes.data.item.id;
    assert.ok(lostRes.data.item.imageUrl.startsWith('/uploads/'));
    assert.equal(lostRes.data.item.ownerEmail, undefined);
    assert.equal(lostRes.data.item.email, undefined);

    // Bob posts Found: Blue Bottle -> should trigger Smart Match with Alice's Lost item!
    const foundForm = new FormData();
    foundForm.append('type', 'found');
    foundForm.append('name', 'Blue Bottle');
    foundForm.append('category', 'Water Bottles');
    foundForm.append('location', 'Library Study Desk');
    foundForm.append('eventDate', today);
    foundForm.append('description', 'Found a navy blue metal bottle near the quiet reading room.');

    const foundRes = await api('/api/items', {
      method: 'POST',
      headers: { Authorization: `Bearer ${bobToken}` },
      body: foundForm
    });
    assert.equal(foundRes.status, 201);
    foundItemId = foundRes.data.item.id;
    assert.ok(foundRes.data.possibleMatches.length >= 1);
    assert.equal(foundRes.data.possibleMatches[0].item.id, lostItemId);
    assert.ok(foundRes.data.possibleMatches[0].score >= 50);
  });

  test('supports searching, filtering, sorting, and privacy protection', async () => {
    const searchRes = await api('/api/items?status=active&type=found&category=Water%20Bottles&q=reading');
    assert.equal(searchRes.status, 200);
    assert.equal(searchRes.data.items.length, 1);
    assert.equal(searchRes.data.items[0].id, foundItemId);
    assert.ok(searchRes.data.items[0].possibleMatchCount >= 1);
    assert.equal(searchRes.data.items[0].ownerEmail, undefined);
  });

  test('enforces safe owner-finder claims, privacy, approval, and messaging', async () => {
    // Bob cannot claim his own found item
    const selfClaim = await api('/api/claims', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bobToken}`
      },
      body: JSON.stringify({
        itemId: foundItemId,
        message: 'Trying to claim my own item'
      })
    });
    assert.equal(selfClaim.status, 400);

    // Alice claims Bob's found item ("This is Mine")
    const claimRes = await api('/api/claims', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${aliceToken}`
      },
      body: JSON.stringify({
        itemId: foundItemId,
        message: 'It has a white mountain sticker near the bottom!'
      })
    });
    assert.equal(claimRes.status, 201);
    claimId = claimRes.data.claim.id;

    // Charlie (unrelated user) cannot approve or message
    const charlieApprove = await api(`/api/claims/${claimId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${charlieToken}` }
    });
    assert.equal(charlieApprove.status, 403);

    const charlieMsg = await api(`/api/claims/${claimId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${charlieToken}`
      },
      body: JSON.stringify({ body: 'Snooping message' })
    });
    assert.equal(charlieMsg.status, 403);

    // Bob (owner of found item) approves Alice's claim
    const approveRes = await api(`/api/claims/${claimId}/approve`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${bobToken}` }
    });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.data.claim.status, 'approved');

    // Bob sends a private reply without exposing email/phone
    const msgRes = await api(`/api/claims/${claimId}/messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${bobToken}`
      },
      body: JSON.stringify({ body: 'Confirmed! Meet at the Library Security Desk at 4 PM.' })
    });
    assert.equal(msgRes.status, 201);

    // Alice sees the claim & reply, with no email/phone fields
    const aliceClaims = await api('/api/claims', {
      headers: { Authorization: `Bearer ${aliceToken}` }
    });
    assert.equal(aliceClaims.status, 200);
    assert.equal(aliceClaims.data.claims.length, 1);
    assert.equal(aliceClaims.data.claims[0].messages.length, 2);
    assert.equal(aliceClaims.data.claims[0].counterpart.email, undefined);
  });

  test('only owner can mark item as returned, removing from active & updating stats', async () => {
    const nonOwnerReturn = await api(`/api/items/${foundItemId}/return`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${aliceToken}` }
    });
    assert.equal(nonOwnerReturn.status, 403);

    const ownerReturn = await api(`/api/items/${foundItemId}/return`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${bobToken}` }
    });
    assert.equal(ownerReturn.status, 200);
    assert.equal(ownerReturn.data.item.status, 'returned');
    assert.equal(ownerReturn.data.stats.totalReturned, 1);

    const activeList = await api('/api/items?status=active');
    assert.equal(activeList.data.items.some((i) => i.id === foundItemId), false);

    const returnedList = await api('/api/items?status=returned');
    assert.equal(returnedList.data.items.some((i) => i.id === foundItemId), true);
  });
});
