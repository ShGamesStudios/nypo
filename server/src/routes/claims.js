const express = require('express');
const store = require('../db');
const { requireAuth } = require('../middleware/auth');
const { validateClaimInput, validateMessageInput } = require('../services/validation');

const router = express.Router();

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const claims = await store.listClaimsForUser(req.user.id);
    const pendingIncomingCount = claims.filter(
      (c) => c.direction === 'incoming' && c.status === 'pending'
    ).length;

    return res.json({
      claims,
      pendingIncomingCount
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const itemId = typeof req.body?.itemId === 'string' ? req.body.itemId.trim() : '';
    if (!itemId) {
      return res.status(400).json({ error: 'Item ID is required.' });
    }

    const { valid, errors, data } = validateClaimInput(req.body || {});
    if (!valid) {
      return res.status(400).json({ error: 'Please fix the claim details.', errors });
    }

    const item = await store.getItemById(itemId);
    if (!item) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (item.status !== 'active') {
      return res.status(400).json({ error: 'This item has already been marked as returned.' });
    }
    if (item.ownerId === req.user.id) {
      return res.status(400).json({ error: 'You cannot submit a claim on your own listing.' });
    }

    const existing = await store.findExistingClaim(item.id, req.user.id);
    if (existing) {
      return res.status(409).json({
        error: 'You have already submitted a request for this listing. Check Messages to continue the conversation.'
      });
    }

    const claimType = item.type === 'found' ? 'this_is_mine' : 'i_found_this';
    const claim = await store.createClaim({
      itemId: item.id,
      itemOwnerId: item.ownerId,
      claimantId: req.user.id,
      claimType,
      initialNote: data.message
    });

    return res.status(201).json({ claim });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/approve', async (req, res, next) => {
  try {
    const claim = await store.getClaimById(req.params.id);
    if (!claim) {
      return res.status(404).json({ error: 'Request not found.' });
    }
    if (claim.itemOwnerId !== req.user.id) {
      return res.status(403).json({ error: 'Only the original poster can approve this request.' });
    }

    const updated = await store.updateClaimStatus(claim.id, 'approved');
    return res.json({ claim: updated });
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/reject', async (req, res, next) => {
  try {
    const claim = await store.getClaimById(req.params.id);
    if (!claim) {
      return res.status(404).json({ error: 'Request not found.' });
    }
    if (claim.itemOwnerId !== req.user.id) {
      return res.status(403).json({ error: 'Only the original poster can reject this request.' });
    }

    const updated = await store.updateClaimStatus(claim.id, 'rejected');
    return res.json({ claim: updated });
  } catch (err) {
    return next(err);
  }
});

router.post('/:id/messages', async (req, res, next) => {
  try {
    const claim = await store.getClaimById(req.params.id);
    if (!claim) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    const isParticipant =
      claim.itemOwnerId === req.user.id || claim.claimantId === req.user.id;
    if (!isParticipant) {
      return res.status(403).json({ error: 'You do not have access to this conversation.' });
    }
    if (claim.status === 'rejected') {
      return res.status(400).json({ error: 'This request was declined and can no longer receive messages.' });
    }

    const { valid, errors, data } = validateMessageInput(req.body || {});
    if (!valid) {
      return res.status(400).json({ error: errors.body, errors });
    }

    const message = await store.addClaimMessage({
      claimId: claim.id,
      senderId: req.user.id,
      body: data.body
    });

    return res.status(201).json({ message });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
