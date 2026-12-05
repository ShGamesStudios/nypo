const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = require('../config');
const { LocalStore } = require('./localStore');
const { SupabaseStore } = require('./supabaseStore');

const useSupabase = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
const store = useSupabase ? new SupabaseStore() : new LocalStore();

module.exports = store;
