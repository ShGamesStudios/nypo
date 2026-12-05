# FINDINGIT (FINDIT) – Smart Lost & Found Platform

A complete, privacy-first Lost & Found web application built for **schools, colleges, and residential colonies**. Members can report lost or found belongings with photographs, discover automatically suggested matches, verify ownership through private in-app claim threads (without exposing phone numbers or emails), and track returned items.

---

## Key Features

- **Landing Page (`FINDIT`)**: Hero section (`"Lost Something? Let's Find It."`), quick Lost/Found reporting CTAs, live statistics (Total Lost, Total Found, Successfully Returned), and recently reported items.
- **Dedicated Lost & Found Reporting**: Separate `/report-lost` and `/report-found` forms with field validation, 10 structured categories, image type/size validation (JPG/PNG/WebP/GIF, max 5 MB), instant photo preview, and post-submit Smart Match alerts.
- **Browse, Search & Filter**: Combined search (item name, category, location, description), status filters (`All`, `Lost`, `Found`), category filter, newest-first sorting, and `Possible Match` indicators.
- **Smart Matching Engine**: Scores opposite-type active listings using fuzzy/token name similarity (e.g., `"Blue Water Bottle"` ↔ `"Blue Bottle"`), category match, location overlap, date proximity, and description keywords—suggesting candidates for human verification without auto-confirming.
- **Safe Owner-Finder Connection**: `"This is Mine"` (on Found items) and `"I Found This"` (on Lost items) trigger private claim requests. Original posters can **Approve** or **Reject** requests and message safely in-app. Email addresses and phone numbers are never returned in public API responses or UI views.
- **Mark as Returned**: Only the listing owner can mark an item as returned, removing it from active listings, moving it to `/returned`, and updating homepage statistics.
- **Dual Storage Backend**: Works out-of-the-box locally with atomic JSON persistence and local image storage, and switches automatically to **Supabase** (PostgreSQL + Storage + RLS) when Supabase environment variables are configured.

---

## Technology Stack

- **Frontend**: React 18, React Router, Vite, Lucide Icons, CSS3
- **Backend**: Node.js, Express, Multer, JWT (`jsonwebtoken`), `bcryptjs`, Helmet, CORS
- **Database & Storage**:
  - **Local Mode (default)**: Persistent JSON datastore (`server/data/db.json`) + local `server/uploads/`
  - **Cloud Mode**: Supabase PostgreSQL + Supabase Storage (`supabase/schema.sql` with Row Level Security policies)

---

## Project Folder Structure

```
findingit/
├── package.json                  # Root scripts (install:all, dev, build, start, test)
├── .env.example                  # Environment variables template
├── scripts/
│   └── dev.js                    # Runs Express server + Vite client concurrently
├── supabase/
│   └── schema.sql                # PostgreSQL tables, indexes, RLS policies, storage bucket
├── server/
│   ├── package.json
│   ├── .env.example
│   ├── data/                     # Persistent local JSON database (auto-seeded on first run)
│   ├── uploads/                  # Uploaded item photographs (local mode)
│   ├── tests/
│   │   └── api.test.js           # Automated API integration tests
│   └── src/
│       ├── index.js              # Express app setup, security headers, static serving
│       ├── config.js             # Env config, categories, upload constraints
│       ├── db/
│       │   ├── index.js          # Auto-selects LocalStore or SupabaseStore
│       │   ├── localStore.js     # Atomic JSON store + realistic initial seed data
│       │   └── supabaseStore.js  # Supabase PostgreSQL & Storage adapter
│       ├── middleware/
│       │   ├── auth.js           # JWT verification (requireAuth / optionalAuth)
│       │   └── upload.js         # Multer image validation (MIME & 5 MB cap)
│       ├── services/
│       │   ├── matching.js       # Smart Matching scoring algorithm
│       │   └── validation.js     # Input sanitization & validation
│       └── routes/
│           ├── auth.js           # /api/auth (register, login, demo, me)
│           ├── items.js          # /api/items (list, stats, mine, details, create, return, delete)
│           └── claims.js         # /api/claims (list, create, approve, reject, messages)
└── client/
    ├── package.json
    ├── index.html
    ├── vite.config.js            # Dev proxy (/api & /uploads -> localhost:5000)
    └── src/
        ├── main.jsx
        ├── App.jsx               # Routes & providers
        ├── api/client.js         # Fetch client with auth token & FormData support
        ├── context/AuthContext.jsx
        ├── styles/index.css      # Light SaaS design system & responsive layouts
        ├── components/           # Navbar, Footer, ItemCard, ItemForm, ClaimModal, SmartMatchesPanel, Toast
        └── pages/                # Home, ReportLost, ReportFound, Browse, ItemDetails, MyListings, Messages, ReturnedItems, Auth
```

---

## Local Setup Instructions

### Prerequisites
- Node.js 18+ (tested with Node 26 LTS) and npm

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Configure Environment (Optional for Local Mode)
By default, FINDIT runs immediately in **Local Persistent Mode** with seeded campus/colony examples and 3 quick demo accounts.
If you want to customize the JWT secret or port:
```bash
cp .env.example .env
```

### 3. Start Development Server (Frontend + Backend)
```bash
npm run dev
```
- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:5000`

### 4. Run Automated Backend Tests
```bash
npm test
```

### 5. Production Build & Single-Server Start
```bash
npm run build
npm start
```
Express automatically serves `client/dist` on `http://localhost:5000`.

---

## Supabase Database & Storage Setup (Production)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase dashboard and execute [`supabase/schema.sql`](supabase/schema.sql). This creates:
   - `profiles`, `items`, `claims`, and `claim_messages` tables
   - Row Level Security (RLS) policies protecting user profiles, item ownership, and private claim threads
   - Public `item-images` Storage bucket
3. Copy your Supabase **Project URL** and **Service Role Key** into `.env`:
   ```env
   NODE_ENV=production
   PORT=5000
   JWT_SECRET=your-long-random-secret
   CLIENT_ORIGIN=https://your-domain.com
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   SUPABASE_STORAGE_BUCKET=item-images
   ```
4. Restart the server—FINDIT automatically detects the Supabase credentials and switches from `local` mode to `supabase` mode.

---

## Deployment Instructions

### Option A: Single-Service Deploy (Render / Railway / Fly.io)
1. Push this repository to GitHub.
2. Create a new Web Service connected to the repo:
   - **Build Command**: `npm run install:all && npm run build`
   - **Start Command**: `npm start`
3. Add environment variables (`JWT_SECRET`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET`, `NODE_ENV=production`).
4. Express serves both the `/api/*` endpoints and the compiled React SPA (`client/dist`).

### Option B: Split Deploy (Vercel Frontend + Render/Railway Backend)
1. Deploy `server/` on Render or Railway and set `CLIENT_ORIGIN` to your Vercel URL.
2. Deploy `client/` on Vercel (`npm run build`, output `dist`) and configure rewrites/proxy for `/api/*` to your backend URL.
