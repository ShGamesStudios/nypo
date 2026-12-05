const crypto = require('crypto');
const { createClient } = require('@supabase/supabase-js');
const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_STORAGE_BUCKET } = require('../config');

class SupabaseStore {
  constructor() {
    this.mode = 'supabase';
    this.client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false }
    });
    this.bucket = SUPABASE_STORAGE_BUCKET;
  }

  _mapUser(row) {
    if (!row) return null;
    return {
      id: row.id,
      email: row.email,
      passwordHash: row.password_hash,
      displayName: row.display_name,
      community: row.community || 'Main Campus',
      role: row.role || 'member',
      createdAt: row.created_at
    };
  }

  _mapItem(row) {
    if (!row) return null;
    const owner = row.profiles || {};
    return {
      id: row.id,
      ownerId: row.owner_id,
      type: row.type,
      status: row.status,
      name: row.name,
      category: row.category,
      location: row.location,
      eventDate: row.event_date,
      description: row.description,
      imageUrl: row.image_url,
      returnedAt: row.returned_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      ownerDisplayName: owner.display_name || 'Community Member',
      ownerCommunity: owner.community || 'Campus'
    };
  }

  async uploadImage(file) {
    if (!file) return null;
    const ext = file.mimetype === 'image/png' ? 'png'
      : file.mimetype === 'image/webp' ? 'webp'
      : file.mimetype === 'image/gif' ? 'gif' : 'jpg';
    const filePath = `items/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
    const { error } = await this.client.storage
      .from(this.bucket)
      .upload(filePath, file.buffer, { contentType: file.mimetype, upsert: false });
    if (error) throw new Error(`Supabase image upload failed: ${error.message}`);
    const { data } = this.client.storage.from(this.bucket).getPublicUrl(filePath);
    return data.publicUrl;
  }

  async findUserByEmail(email) {
    const { data, error } = await this.client
      .from('profiles')
      .select('*')
      .eq('email', email.toLowerCase())
      .maybeSingle();
    if (error) throw error;
    return this._mapUser(data);
  }

  async findUserById(id) {
    const { data, error } = await this.client
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return this._mapUser(data);
  }

  async createUser({ email, passwordHash, displayName, community, role = 'member' }) {
    const { data, error } = await this.client
      .from('profiles')
      .insert({
        email: email.toLowerCase(),
        password_hash: passwordHash,
        display_name: displayName,
        community: community || 'Main Campus',
        role
      })
      .select('*')
      .single();
    if (error) throw error;
    return this._mapUser(data);
  }

  async listItems() {
    const { data, error } = await this.client
      .from('items')
      .select('*, profiles(display_name, community)')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []).map((r) => this._mapItem(r));
  }

  async getItemById(id) {
    const { data, error } = await this.client
      .from('items')
      .select('*, profiles(display_name, community)')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return this._mapItem(data);
  }

  async createItem({ ownerId, type, name, category, location, eventDate, description, imageUrl }) {
    const { data, error } = await this.client
      .from('items')
      .insert({
        owner_id: ownerId,
        type,
        status: 'active',
        name,
        category,
        location,
        event_date: eventDate,
        description,
        image_url: imageUrl || null
      })
      .select('*, profiles(display_name, community)')
      .single();
    if (error) throw error;
    return this._mapItem(data);
  }

  async markItemReturned(itemId) {
    const now = new Date().toISOString();
    const { data, error } = await this.client
      .from('items')
      .update({ status: 'returned', returned_at: now, updated_at: now })
      .eq('id', itemId)
      .select('*, profiles(display_name, community)')
      .maybeSingle();
    if (error) throw error;
    return this._mapItem(data);
  }

  async deleteItem(itemId) {
    const { error } = await this.client.from('items').delete().eq('id', itemId);
    if (error) throw error;
    return true;
  }

  async findExistingClaim(itemId, claimantId) {
    const { data, error } = await this.client
      .from('claims')
      .select('*')
      .eq('item_id', itemId)
      .eq('claimant_id', claimantId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      itemId: data.item_id,
      itemOwnerId: data.item_owner_id,
      claimantId: data.claimant_id,
      claimType: data.claim_type,
      status: data.status,
      initialNote: data.initial_note,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  async getClaimById(claimId) {
    const { data, error } = await this.client
      .from('claims')
      .select('*')
      .eq('id', claimId)
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      itemId: data.item_id,
      itemOwnerId: data.item_owner_id,
      claimantId: data.claimant_id,
      claimType: data.claim_type,
      status: data.status,
      initialNote: data.initial_note,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  async createClaim({ itemId, itemOwnerId, claimantId, claimType, initialNote }) {
    const { data: claim, error } = await this.client
      .from('claims')
      .insert({
        item_id: itemId,
        item_owner_id: itemOwnerId,
        claimant_id: claimantId,
        claim_type: claimType,
        status: 'pending',
        initial_note: initialNote
      })
      .select('*')
      .single();
    if (error) throw error;

    await this.client.from('claim_messages').insert({
      claim_id: claim.id,
      sender_id: claimantId,
      body: initialNote
    });

    return {
      id: claim.id,
      itemId: claim.item_id,
      itemOwnerId: claim.item_owner_id,
      claimantId: claim.claimant_id,
      claimType: claim.claim_type,
      status: claim.status,
      initialNote: claim.initial_note,
      createdAt: claim.created_at,
      updatedAt: claim.updated_at
    };
  }

  async updateClaimStatus(claimId, status) {
    const { data, error } = await this.client
      .from('claims')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', claimId)
      .select('*')
      .maybeSingle();
    if (error) throw error;
    if (!data) return null;
    return {
      id: data.id,
      itemId: data.item_id,
      itemOwnerId: data.item_owner_id,
      claimantId: data.claimant_id,
      claimType: data.claim_type,
      status: data.status,
      initialNote: data.initial_note,
      createdAt: data.created_at,
      updatedAt: data.updated_at
    };
  }

  async listClaimsForUser(userId) {
    const { data: claims, error } = await this.client
      .from('claims')
      .select('*, items(id, name, type, status, category, location, event_date, image_url)')
      .or(`item_owner_id.eq.${userId},claimant_id.eq.${userId}`)
      .order('updated_at', { ascending: false });
    if (error) throw error;

    if (!claims || !claims.length) return [];

    const userIds = new Set();
    claims.forEach((c) => {
      userIds.add(c.item_owner_id);
      userIds.add(c.claimant_id);
    });

    const { data: profiles } = await this.client
      .from('profiles')
      .select('id, display_name, community')
      .in('id', [...userIds]);
    const profileMap = new Map((profiles || []).map((p) => [p.id, p]));

    const claimIds = claims.map((c) => c.id);
    const { data: messages } = await this.client
      .from('claim_messages')
      .select('*')
      .in('claim_id', claimIds)
      .order('created_at', { ascending: true });

    return claims.map((claim) => {
      const owner = profileMap.get(claim.item_owner_id);
      const claimant = profileMap.get(claim.claimant_id);
      const thread = (messages || [])
        .filter((m) => m.claim_id === claim.id)
        .map((m) => {
          const sender = profileMap.get(m.sender_id);
          return {
            id: m.id,
            claimId: m.claim_id,
            senderId: m.sender_id,
            senderName: sender ? sender.display_name : 'Member',
            isSelf: m.sender_id === userId,
            body: m.body,
            createdAt: m.created_at
          };
        });

      return {
        id: claim.id,
        itemId: claim.item_id,
        claimType: claim.claim_type,
        status: claim.status,
        initialNote: claim.initial_note,
        direction: claim.item_owner_id === userId ? 'incoming' : 'outgoing',
        createdAt: claim.created_at,
        updatedAt: claim.updated_at,
        item: claim.items
          ? {
              id: claim.items.id,
              name: claim.items.name,
              type: claim.items.type,
              status: claim.items.status,
              category: claim.items.category,
              location: claim.items.location,
              eventDate: claim.items.event_date,
              imageUrl: claim.items.image_url
            }
          : null,
        counterpart: claim.item_owner_id === userId
          ? {
              displayName: claimant ? claimant.display_name : 'Community Member',
              community: claimant ? claimant.community : 'Campus'
            }
          : {
              displayName: owner ? owner.display_name : 'Community Member',
              community: owner ? owner.community : 'Campus'
            },
        messages: thread
      };
    });
  }

  async addClaimMessage({ claimId, senderId, body }) {
    const now = new Date().toISOString();
    const { data: msg, error } = await this.client
      .from('claim_messages')
      .insert({ claim_id: claimId, sender_id: senderId, body })
      .select('*')
      .single();
    if (error) throw error;

    await this.client
      .from('claims')
      .update({ updated_at: now })
      .eq('id', claimId);

    const sender = await this.findUserById(senderId);
    return {
      id: msg.id,
      claimId: msg.claim_id,
      senderId: msg.sender_id,
      senderName: sender ? sender.displayName : 'Member',
      isSelf: true,
      body: msg.body,
      createdAt: msg.created_at
    };
  }
}

module.exports = { SupabaseStore };
