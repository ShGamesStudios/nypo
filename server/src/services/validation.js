const { CATEGORIES, ITEM_TYPES } = require('../config');

function cleanString(value, maxLen = 500) {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function validateRegisterInput(body) {
  const errors = {};
  const displayName = cleanString(body.displayName, 80);
  const email = cleanString(body.email, 120).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';
  const community = cleanString(body.community || 'Main Campus', 80);

  if (!displayName || displayName.length < 2) {
    errors.displayName = 'Full name must be at least 2 characters.';
  }
  if (!email || !isValidEmail(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!password || password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }
  if (community && community.length < 2) {
    errors.community = 'Community or campus name must be at least 2 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { displayName, email, password, community: community || 'Main Campus' }
  };
}

function validateItemInput(body) {
  const errors = {};
  const type = cleanString(body.type, 10).toLowerCase();
  const name = cleanString(body.name, 100);
  const category = cleanString(body.category, 50);
  const location = cleanString(body.location, 120);
  const eventDate = cleanString(body.eventDate, 20);
  const description = typeof body.description === 'string'
    ? body.description.trim().slice(0, 1000)
    : '';

  if (!ITEM_TYPES.includes(type)) {
    errors.type = 'Item type must be either lost or found.';
  }
  if (!name || name.length < 2) {
    errors.name = 'Item name is required (at least 2 characters).';
  }
  if (!CATEGORIES.includes(category)) {
    errors.category = 'Please select a valid category.';
  }
  if (!location || location.length < 2) {
    errors.location = 'Location is required (at least 2 characters).';
  }
  if (!eventDate || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
    errors.eventDate = 'Please provide a valid date (YYYY-MM-DD).';
  } else {
    const parsed = new Date(`${eventDate}T00:00:00Z`);
    const tomorrow = new Date();
    tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
    if (Number.isNaN(parsed.getTime())) {
      errors.eventDate = 'Invalid calendar date.';
    } else if (parsed > tomorrow) {
      errors.eventDate = 'Date cannot be in the future.';
    }
  }
  if (!description || description.length < 10) {
    errors.description = 'Please enter a short description (at least 10 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { type, name, category, location, eventDate, description }
  };
}

function validateClaimInput(body) {
  const errors = {};
  const message = typeof body.message === 'string' ? body.message.trim().slice(0, 800) : '';

  if (!message || message.length < 8) {
    errors.message = 'Please include a short verification message (at least 8 characters).';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { message }
  };
}

function validateMessageInput(body) {
  const errors = {};
  const message = typeof body.body === 'string' ? body.body.trim().slice(0, 800) : '';
  if (!message) {
    errors.body = 'Message cannot be empty.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    data: { body: message }
  };
}

module.exports = {
  cleanString,
  validateRegisterInput,
  validateItemInput,
  validateClaimInput,
  validateMessageInput
};
