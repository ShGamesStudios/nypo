const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const CATEGORIES = [
  'Water Bottles',
  'ID Cards',
  'Books & Notebooks',
  'Electronics',
  'Stationery',
  'Keys',
  'Bags',
  'Clothing',
  'Sports Equipment',
  'Other'
];

const ITEM_TYPES = ['lost', 'found'];
const ITEM_STATUSES = ['active', 'returned'];
const CLAIM_STATUSES = ['pending', 'approved', 'rejected'];

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif'
];

module.exports = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  JWT_SECRET: process.env.JWT_SECRET || 'findingit-local-dev-secret-key-2026',
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  SUPABASE_URL: (process.env.SUPABASE_URL || '').trim(),
  SUPABASE_SERVICE_ROLE_KEY: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  SUPABASE_STORAGE_BUCKET: process.env.SUPABASE_STORAGE_BUCKET || 'item-images',
  UPLOAD_DIR: path.resolve(__dirname, '../uploads'),
  DATA_FILE: path.resolve(__dirname, '../data/db.json'),
  CATEGORIES,
  ITEM_TYPES,
  ITEM_STATUSES,
  CLAIM_STATUSES,
  MAX_IMAGE_SIZE_BYTES,
  ALLOWED_IMAGE_MIME_TYPES
};
