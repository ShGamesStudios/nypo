const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { DATA_FILE } = require('../config');

function getDbFilePath() {
  return process.env.FINDINGIT_DATA_FILE
    ? path.resolve(process.env.FINDINGIT_DATA_FILE)
    : DATA_FILE;
}

function daysAgoIsoDate(daysAgo) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function daysAgoIsoTimestamp(daysAgo, extraHours = 0) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  d.setUTCHours(d.getUTCHours() + extraHours);
  return d.toISOString();
}

function createSeedData() {
  const passHash = bcrypt.hashSync('demo1234', 10);

  const users = [
    {
      id: 'user-aarav',
      email: 'aarav@campus.edu',
      passwordHash: passHash,
      displayName: 'Aarav Mehta',
      community: 'Sunrise College Campus',
      role: 'member',
      createdAt: daysAgoIsoTimestamp(14)
    },
    {
      id: 'user-priya',
      email: 'priya@colony.org',
      passwordHash: passHash,
      displayName: 'Priya Sharma',
      community: 'Greenwood Residential Colony',
      role: 'member',
      createdAt: daysAgoIsoTimestamp(12)
    },
    {
      id: 'user-rohan',
      email: 'rohan@school.edu',
      passwordHash: passHash,
      displayName: 'Rohan Verma',
      community: 'Oakridge High School',
      role: 'member',
      createdAt: daysAgoIsoTimestamp(10)
    }
  ];

  const items = [
    {
      id: 'item-1',
      ownerId: 'user-aarav',
      type: 'lost',
      status: 'active',
      name: 'Blue Water Bottle',
      category: 'Water Bottles',
      location: 'Main Library 2nd Floor',
      eventDate: daysAgoIsoDate(1),
      description: 'Insulated navy blue stainless steel water bottle (750ml) with a small mountain sticker near the bottom.',
      imageUrl: null,
      returnedAt: null,
      createdAt: daysAgoIsoTimestamp(1, 2),
      updatedAt: daysAgoIsoTimestamp(1, 2)
    },
    {
      id: 'item-2',
      ownerId: 'user-priya',
      type: 'found',
      status: 'active',
      name: 'Blue Bottle',
      category: 'Water Bottles',
      location: 'Main Library Reading Desk',
      eventDate: daysAgoIsoDate(1),
      description: 'Found a dark blue metal bottle left near the quiet study desks on the second floor. Handed to library front desk.',
      imageUrl: null,
      returnedAt: null,
      createdAt: daysAgoIsoTimestamp(1, 5),
      updatedAt: daysAgoIsoTimestamp(1, 5)
    },
    {
      id: 'item-3',
      ownerId: 'user-rohan',
      type: 'lost',
      status: 'active',
      name: 'Student ID Card',
      category: 'ID Cards',
      location: 'Cafeteria Courtyard',
      eventDate: daysAgoIsoDate(2),
      description: 'Oakridge High School student ID card inside a clear plastic lanyard sleeve with a blue strap.',
      imageUrl: null,
      returnedAt: null,
      createdAt: daysAgoIsoTimestamp(2, 1),
      updatedAt: daysAgoIsoTimestamp(2, 1)
    },
    {
      id: 'item-4',
      ownerId: 'user-aarav',
      type: 'found',
      status: 'active',
      name: 'ID Card with Blue Lanyard',
      category: 'ID Cards',
      location: 'Outside Cafeteria Bench',
      eventDate: daysAgoIsoDate(2),
      description: 'Picked up a student ID card in a transparent holder on the bench right outside the cafeteria.',
      imageUrl: null,
      returnedAt: null,
      createdAt: daysAgoIsoTimestamp(2, 4),
      updatedAt: daysAgoIsoTimestamp(2, 4)
    },
    {
      id: 'item-5',
      ownerId: 'user-priya',
      type: 'lost',
      status: 'active',
      name: 'Silver House Keys',
      category: 'Keys',
      location: 'Block B Parking Lot',
      eventDate: daysAgoIsoDate(3),
      description: 'Set of 3 silver house keys and a small mailbox key attached to a red woven keychain.',
      imageUrl: null,
      returnedAt: null,
      createdAt: daysAgoIsoTimestamp(3, 1),
      updatedAt: daysAgoIsoTimestamp(3, 1)
    },
    {
      id: 'item-6',
      ownerId: 'user-rohan',
      type: 'found',
      status: 'active',
      name: 'Wireless Earbuds Charging Case',
      category: 'Electronics',
      location: 'Auditorium Row C',
      eventDate: daysAgoIsoDate(2),
      description: 'White wireless earbuds case found under seat C-14 after the afternoon seminar. Still has LED indicator.',
      imageUrl: null,
      returnedAt: null,
      createdAt: daysAgoIsoTimestamp(2, 6),
      updatedAt: daysAgoIsoTimestamp(2, 6)
    },
    {
      id: 'item-7',
      ownerId: 'user-aarav',
      type: 'lost',
      status: 'active',
      name: 'Black Backpack with Calculus Notebook',
      category: 'Bags',
      location: 'Gate 2 Bus Stop',
      eventDate: daysAgoIsoDate(4),
      description: 'Matte black backpack containing a spiral-bound Calculus notebook and a geometry pouch.',
      imageUrl: null,
      returnedAt: null,
      createdAt: daysAgoIsoTimestamp(4, 2),
      updatedAt: daysAgoIsoTimestamp(4, 2)
    },
    {
      id: 'item-8',
      ownerId: 'user-priya',
      type: 'found',
      status: 'active',
      name: 'Badminton Racket in Black Cover',
      category: 'Sports Equipment',
      location: 'Colony Community Court',
      eventDate: daysAgoIsoDate(1),
      description: 'Found a Yonex badminton racket in a zip cover leaning against the water cooler near Court 1.',
      imageUrl: null,
      returnedAt: null,
      createdAt: daysAgoIsoTimestamp(1, 3),
      updatedAt: daysAgoIsoTimestamp(1, 3)
    },
    {
      id: 'item-9',
      ownerId: 'user-rohan',
      type: 'lost',
      status: 'returned',
      name: 'Scientific Calculator FX-991EX',
      category: 'Electronics',
      location: 'Physics Lab 104',
      eventDate: daysAgoIsoDate(7),
      description: 'Black Casio scientific calculator with initials written on the sliding protective cover.',
      imageUrl: null,
      returnedAt: daysAgoIsoTimestamp(5),
      createdAt: daysAgoIsoTimestamp(7),
      updatedAt: daysAgoIsoTimestamp(5)
    },
    {
      id: 'item-10',
      ownerId: 'user-priya',
      type: 'found',
      status: 'returned',
      name: 'Spiral Physics Textbook & Pencil Pouch',
      category: 'Books & Notebooks',
      location: 'Community Clubhouse Lounge',
      eventDate: daysAgoIsoDate(8),
      description: 'Hardcover physics reference book and zippered stationery pouch left on the study table.',
      imageUrl: null,
      returnedAt: daysAgoIsoTimestamp(6),
      createdAt: daysAgoIsoTimestamp(8),
      updatedAt: daysAgoIsoTimestamp(6)
    }
  ];

  const claims = [
    {
      id: 'claim-1',
      itemId: 'item-2',
      itemOwnerId: 'user-priya',
      claimantId: 'user-aarav',
      claimType: 'this_is_mine',
      status: 'pending',
      initialNote: 'Hi! I lost my navy blue 750ml bottle on the 2nd floor yesterday. It has a small white mountain sticker near the bottom.',
      createdAt: daysAgoIsoTimestamp(0, -3),
      updatedAt: daysAgoIsoTimestamp(0, -3)
    }
  ];

  const messages = [
    {
      id: 'msg-1',
      claimId: 'claim-1',
      senderId: 'user-aarav',
      body: 'Hi! I lost my navy blue 750ml bottle on the 2nd floor yesterday. It has a small white mountain sticker near the bottom.',
      createdAt: daysAgoIsoTimestamp(0, -3)
    }
  ];

  return { users, items, claims, messages };
}

class LocalStore {
  constructor() {
    this.mode = 'local';
  }

  _ensureLoaded() {
    const filePath = getDbFilePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    if (!fs.existsSync(filePath)) {
      const initial = process.env.FINDINGIT_SKIP_SEED === '1'
        ? { users: [], items: [], claims: [], messages: [] }
        : createSeedData();
      this._write(initial);
      return initial;
    }
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  }

  _write(data) {
    const filePath = getDbFilePath();
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tmp = `${filePath}.${crypto.randomUUID()}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  }

  async findUserByEmail(email) {
    const db = this._ensureLoaded();
    return db.users.find((u) => u.email.toLowerCase() === email.toLowerCase()) || null;
  }

  async findUserById(id) {
    const db = this._ensureLoaded();
    return db.users.find((u) => u.id === id) || null;
  }

  async createUser({ email, passwordHash, displayName, community, role = 'member' }) {
    const db = this._ensureLoaded();
    const user = {
      id: `user-${crypto.randomUUID()}`,
      email: email.toLowerCase(),
      passwordHash,
      displayName,
      community: community || 'Main Campus',
      role,
      createdAt: new Date().toISOString()
    };
    db.users.push(user);
    this._write(db);
    return user;
  }

  async listItems() {
    const db = this._ensureLoaded();
    const usersById = new Map(db.users.map((u) => [u.id, u]));
    return db.items.map((item) => {
      const owner = usersById.get(item.ownerId);
      return {
        ...item,
        ownerDisplayName: owner ? owner.displayName : 'Community Member',
        ownerCommunity: owner ? owner.community : 'Campus'
      };
    });
  }

  async getItemById(id) {
    const db = this._ensureLoaded();
    const item = db.items.find((i) => i.id === id);
    if (!item) return null;
    const owner = db.users.find((u) => u.id === item.ownerId);
    return {
      ...item,
      ownerDisplayName: owner ? owner.displayName : 'Community Member',
      ownerCommunity: owner ? owner.community : 'Campus'
    };
  }

  async createItem({ ownerId, type, name, category, location, eventDate, description, imageUrl }) {
    const db = this._ensureLoaded();
    const now = new Date().toISOString();
    const item = {
      id: `item-${crypto.randomUUID()}`,
      ownerId,
      type,
      status: 'active',
      name,
      category,
      location,
      eventDate,
      description,
      imageUrl: imageUrl || null,
      returnedAt: null,
      createdAt: now,
      updatedAt: now
    };
    db.items.push(item);
    this._write(db);
    return this.getItemById(item.id);
  }

  async markItemReturned(itemId) {
    const db = this._ensureLoaded();
    const idx = db.items.findIndex((i) => i.id === itemId);
    if (idx === -1) return null;
    const now = new Date().toISOString();
    db.items[idx] = {
      ...db.items[idx],
      status: 'returned',
      returnedAt: now,
      updatedAt: now
    };
    this._write(db);
    return this.getItemById(itemId);
  }

  async deleteItem(itemId) {
    const db = this._ensureLoaded();
    const exists = db.items.some((i) => i.id === itemId);
    if (!exists) return false;
    const removedClaimIds = new Set(
      db.claims.filter((c) => c.itemId === itemId).map((c) => c.id)
    );
    db.items = db.items.filter((i) => i.id !== itemId);
    db.claims = db.claims.filter((c) => c.itemId !== itemId);
    db.messages = db.messages.filter((m) => !removedClaimIds.has(m.claimId));
    this._write(db);
    return true;
  }

  async findExistingClaim(itemId, claimantId) {
    const db = this._ensureLoaded();
    return db.claims.find((c) => c.itemId === itemId && c.claimantId === claimantId) || null;
  }

  async getClaimById(claimId) {
    const db = this._ensureLoaded();
    return db.claims.find((c) => c.id === claimId) || null;
  }

  async createClaim({ itemId, itemOwnerId, claimantId, claimType, initialNote }) {
    const db = this._ensureLoaded();
    const now = new Date().toISOString();
    const claim = {
      id: `claim-${crypto.randomUUID()}`,
      itemId,
      itemOwnerId,
      claimantId,
      claimType,
      status: 'pending',
      initialNote,
      createdAt: now,
      updatedAt: now
    };
    const msg = {
      id: `msg-${crypto.randomUUID()}`,
      claimId: claim.id,
      senderId: claimantId,
      body: initialNote,
      createdAt: now
    };
    db.claims.push(claim);
    db.messages.push(msg);
    this._write(db);
    return claim;
  }

  async updateClaimStatus(claimId, status) {
    const db = this._ensureLoaded();
    const idx = db.claims.findIndex((c) => c.id === claimId);
    if (idx === -1) return null;
    db.claims[idx] = {
      ...db.claims[idx],
      status,
      updatedAt: new Date().toISOString()
    };
    this._write(db);
    return db.claims[idx];
  }

  async listClaimsForUser(userId) {
    const db = this._ensureLoaded();
    const usersById = new Map(db.users.map((u) => [u.id, u]));
    const itemsById = new Map(db.items.map((i) => [i.id, i]));

    return db.claims
      .filter((c) => c.itemOwnerId === userId || c.claimantId === userId)
      .map((claim) => {
        const item = itemsById.get(claim.itemId);
        const owner = usersById.get(claim.itemOwnerId);
        const claimant = usersById.get(claim.claimantId);
        const thread = db.messages
          .filter((m) => m.claimId === claim.id)
          .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
          .map((m) => {
            const sender = usersById.get(m.senderId);
            return {
              id: m.id,
              claimId: m.claimId,
              senderId: m.senderId,
              senderName: sender ? sender.displayName : 'Member',
              isSelf: m.senderId === userId,
              body: m.body,
              createdAt: m.createdAt
            };
          });

        return {
          id: claim.id,
          itemId: claim.itemId,
          claimType: claim.claimType,
          status: claim.status,
          initialNote: claim.initialNote,
          direction: claim.itemOwnerId === userId ? 'incoming' : 'outgoing',
          createdAt: claim.createdAt,
          updatedAt: claim.updatedAt,
          item: item
            ? {
                id: item.id,
                name: item.name,
                type: item.type,
                status: item.status,
                category: item.category,
                location: item.location,
                eventDate: item.eventDate,
                imageUrl: item.imageUrl
              }
            : null,
          counterpart: claim.itemOwnerId === userId
            ? {
                displayName: claimant ? claimant.displayName : 'Community Member',
                community: claimant ? claimant.community : 'Campus'
              }
            : {
                displayName: owner ? owner.displayName : 'Community Member',
                community: owner ? owner.community : 'Campus'
              },
          messages: thread
        };
      })
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  }

  async addClaimMessage({ claimId, senderId, body }) {
    const db = this._ensureLoaded();
    const now = new Date().toISOString();
    const msg = {
      id: `msg-${crypto.randomUUID()}`,
      claimId,
      senderId,
      body,
      createdAt: now
    };
    db.messages.push(msg);
    const claimIdx = db.claims.findIndex((c) => c.id === claimId);
    if (claimIdx !== -1) {
      db.claims[claimIdx].updatedAt = now;
    }
    this._write(db);
    const sender = db.users.find((u) => u.id === senderId);
    return {
      id: msg.id,
      claimId: msg.claimId,
      senderId: msg.senderId,
      senderName: sender ? sender.displayName : 'Member',
      isSelf: true,
      body: msg.body,
      createdAt: msg.createdAt
    };
  }
}

module.exports = { LocalStore };
