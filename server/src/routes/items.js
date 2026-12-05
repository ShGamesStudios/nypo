const express = require('express');
const fs = require('fs');
const path = require('path');
const store = require('../db');
const { UPLOAD_DIR } = require('../config');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const { handleUploadMiddleware, saveLocalImage } = require('../middleware/upload');
const { validateItemInput } = require('../services/validation');
const { findMatchesForItem, computeMatchSummaryMap } = require('../services/matching');

const router = express.Router();

/**
 * Strips all private identifiers (emails, phone numbers, internal hashes).
 */
function toPublicItem(item, currentUserId = null, matchSummary = null) {
  return {
    id: item.id,
    type: item.type,
    status: item.status,
    name: item.name,
    category: item.category,
    location: item.location,
    eventDate: item.eventDate,
    description: item.description,
    imageUrl: item.imageUrl || null,
    returnedAt: item.returnedAt || null,
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
    ownerDisplayName: item.ownerDisplayName || 'Community Member',
    ownerCommunity: item.ownerCommunity || 'Campus',
    isOwner: Boolean(currentUserId && item.ownerId === currentUserId),
    possibleMatchCount: matchSummary ? matchSummary.possibleMatchCount : 0,
    topMatchScore: matchSummary ? matchSummary.topMatchScore : 0
  };
}

function computeStats(items) {
  let totalLost = 0;
  let totalFound = 0;
  let activeLost = 0;
  let activeFound = 0;
  let totalReturned = 0;

  for (const item of items) {
    if (item.type === 'lost') totalLost += 1;
    if (item.type === 'found') totalFound += 1;
    if (item.status === 'active' && item.type === 'lost') activeLost += 1;
    if (item.status === 'active' && item.type === 'found') activeFound += 1;
    if (item.status === 'returned') totalReturned += 1;
  }

  return {
    totalLost,
    totalFound,
    activeLost,
    activeFound,
    totalReturned,
    totalActive: activeLost + activeFound
  };
}

router.get('/stats', async (_req, res, next) => {
  try {
    const items = await store.listItems();
    return res.json(computeStats(items));
  } catch (err) {
    return next(err);
  }
});

router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const allItems = await store.listItems();
    const activeItems = allItems.filter((i) => i.status === 'active');
    const matchMap = computeMatchSummaryMap(activeItems);

    const claims = await store.listClaimsForUser(req.user.id);
    const pendingIncomingByItem = new Map();
    for (const c of claims) {
      if (c.direction === 'incoming' && c.status === 'pending') {
        pendingIncomingByItem.set(c.itemId, (pendingIncomingByItem.get(c.itemId) || 0) + 1);
      }
    }

    const mine = allItems
      .filter((item) => item.ownerId === req.user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((item) => ({
        ...toPublicItem(item, req.user.id, matchMap.get(item.id)),
        pendingClaimsCount: pendingIncomingByItem.get(item.id) || 0
      }));

    return res.json({ items: mine });
  } catch (err) {
    return next(err);
  }
});

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const {
      status = 'active',
      type = 'all',
      category = 'all',
      q = '',
      sort = 'newest',
      limit
    } = req.query;

    const allItems = await store.listItems();
    const activeItems = allItems.filter((i) => i.status === 'active');
    const matchMap = computeMatchSummaryMap(activeItems);

    let filtered = allItems;

    if (status && status !== 'all') {
      filtered = filtered.filter((i) => i.status === status);
    }

    if (type && type !== 'all') {
      filtered = filtered.filter((i) => i.type === type.toLowerCase());
    }

    if (category && category !== 'all') {
      filtered = filtered.filter((i) => i.category === category);
    }

    const searchTerm = typeof q === 'string' ? q.trim().toLowerCase() : '';
    if (searchTerm) {
      filtered = filtered.filter((item) => {
        const haystack = [
          item.name,
          item.category,
          item.location,
          item.description
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(searchTerm);
      });
    }

    if (sort === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    } else if (sort === 'eventDate') {
      filtered.sort((a, b) => String(b.eventDate).localeCompare(String(a.eventDate)));
    } else {
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    const parsedLimit = Number(limit);
    if (Number.isInteger(parsedLimit) && parsedLimit > 0) {
      filtered = filtered.slice(0, parsedLimit);
    }

    const currentUserId = req.user ? req.user.id : null;
    const publicItems = filtered.map((item) =>
      toPublicItem(item, currentUserId, matchMap.get(item.id))
    );

    return res.json({ items: publicItems, total: publicItems.length });
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const item = await store.getItemById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    const allItems = await store.listItems();
    const matches = findMatchesForItem(item, allItems, 5).map((m) => ({
      score: m.score,
      confidence: m.confidence,
      reasons: m.reasons,
      item: toPublicItem(m.item, req.user ? req.user.id : null)
    }));

    let userExistingClaim = null;
    if (req.user && req.user.id !== item.ownerId) {
      const existing = await store.findExistingClaim(item.id, req.user.id);
      if (existing) {
        userExistingClaim = {
          id: existing.id,
          status: existing.status,
          createdAt: existing.createdAt
        };
      }
    }

    return res.json({
      item: toPublicItem(item, req.user ? req.user.id : null, {
        possibleMatchCount: matches.length,
        topMatchScore: matches.length ? matches[0].score : 0
      }),
      possibleMatches: matches,
      userExistingClaim
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireAuth, handleUploadMiddleware, async (req, res, next) => {
  try {
    const { valid, errors, data } = validateItemInput(req.body || {});
    if (!valid) {
      return res.status(400).json({ error: 'Please fix the validation errors.', errors });
    }

    let imageUrl = null;
    if (req.file) {
      if (store.mode === 'supabase' && typeof store.uploadImage === 'function') {
        imageUrl = await store.uploadImage(req.file);
      } else {
        imageUrl = saveLocalImage(req.file);
      }
    }

    const created = await store.createItem({
      ownerId: req.user.id,
      type: data.type,
      name: data.name,
      category: data.category,
      location: data.location,
      eventDate: data.eventDate,
      description: data.description,
      imageUrl
    });

    const allItems = await store.listItems();
    const matches = findMatchesForItem(created, allItems, 5).map((m) => ({
      score: m.score,
      confidence: m.confidence,
      reasons: m.reasons,
      item: toPublicItem(m.item, req.user.id)
    }));

    return res.status(201).json({
      item: toPublicItem(created, req.user.id, {
        possibleMatchCount: matches.length,
        topMatchScore: matches.length ? matches[0].score : 0
      }),
      possibleMatches: matches
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/return', requireAuth, async (req, res, next) => {
  try {
    const item = await store.getItemById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (item.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Only the original poster can mark this item as returned.' });
    }
    if (item.status === 'returned') {
      return res.status(400).json({ error: 'This item is already marked as returned.' });
    }

    const updated = await store.markItemReturned(item.id);
    const allItems = await store.listItems();
    return res.json({
      item: toPublicItem(updated, req.user.id),
      stats: computeStats(allItems)
    });
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const item = await store.getItemById(req.params.id);
    if (!item) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (item.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Only the original poster can delete this listing.' });
    }

    await store.deleteItem(item.id);

    if (item.imageUrl && item.imageUrl.startsWith('/uploads/')) {
      const localPath = path.join(UPLOAD_DIR, path.basename(item.imageUrl));
      if (fs.existsSync(localPath)) {
        fs.unlinkSync(localPath);
      }
    }

    return res.json({ deleted: true, id: item.id });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
