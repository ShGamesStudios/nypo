-- FINDINGIT (FINDIT) – Supabase PostgreSQL Schema & Row Level Security Policies
-- Run this in your Supabase Project -> SQL Editor

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles / Users table (linked to auth.users or managed by backend)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT,
  display_name TEXT NOT NULL,
  community TEXT DEFAULT 'Main Campus',
  role TEXT DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Lost & Found Items table
CREATE TABLE IF NOT EXISTS public.items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('lost', 'found')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'returned')),
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN (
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
  )),
  location TEXT NOT NULL,
  event_date DATE NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT,
  returned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_items_status_type ON public.items(status, type);
CREATE INDEX IF NOT EXISTS idx_items_category ON public.items(category);
CREATE INDEX IF NOT EXISTS idx_items_created_at ON public.items(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_items_owner ON public.items(owner_id);

-- 3. Claim Requests table (Safe Owner-Finder Connection)
CREATE TABLE IF NOT EXISTS public.claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  item_owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  claimant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  claim_type TEXT NOT NULL CHECK (claim_type IN ('this_is_mine', 'i_found_this')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  initial_note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (item_id, claimant_id)
);

CREATE INDEX IF NOT EXISTS idx_claims_owner ON public.claims(item_owner_id);
CREATE INDEX IF NOT EXISTS idx_claims_claimant ON public.claims(claimant_id);

-- 4. Private Claim Messages table (never exposes phone/email)
CREATE TABLE IF NOT EXISTS public.claim_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id UUID NOT NULL REFERENCES public.claims(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_claim_messages_claim ON public.claim_messages(claim_id, created_at ASC);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- =============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claim_messages ENABLE ROW LEVEL SECURITY;

-- Profiles: Never expose email publicly; users can only read/update their own profile
CREATE POLICY "Users read own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Items: Publicly readable (contains no private contact info); only owner can insert/update/delete
CREATE POLICY "Public can view items" ON public.items
  FOR SELECT USING (true);
CREATE POLICY "Authenticated users insert own items" ON public.items
  FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "Owners update own items" ON public.items
  FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "Owners delete own items" ON public.items
  FOR DELETE USING (auth.uid() = owner_id);

-- Claims: Only item owner or claimant can view; only claimant can create; only item owner can update status
CREATE POLICY "Participants view own claims" ON public.claims
  FOR SELECT USING (auth.uid() = item_owner_id OR auth.uid() = claimant_id);
CREATE POLICY "Authenticated users create claims" ON public.claims
  FOR INSERT WITH CHECK (auth.uid() = claimant_id AND auth.uid() <> item_owner_id);
CREATE POLICY "Item owner updates claim status" ON public.claims
  FOR UPDATE USING (auth.uid() = item_owner_id);

-- Claim Messages: Only participants of the parent claim can read/send messages
CREATE POLICY "Participants read claim messages" ON public.claim_messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.claims c
      WHERE c.id = claim_id
      AND (c.item_owner_id = auth.uid() OR c.claimant_id = auth.uid())
    )
  );
CREATE POLICY "Participants send claim messages" ON public.claim_messages
  FOR INSERT WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM public.claims c
      WHERE c.id = claim_id
      AND (c.item_owner_id = auth.uid() OR c.claimant_id = auth.uid())
    )
  );

-- =============================================================================
-- STORAGE BUCKET FOR ITEM PHOTOGRAPHS
-- =============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('item-images', 'item-images', true)
ON CONFLICT (id) DO NOTHING;
