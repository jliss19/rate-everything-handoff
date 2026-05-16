# RateEverything

A community-driven web application where users can search for, rate, and review virtually anything — movies, restaurants, books, games, places, and more. Items are sourced from Wikidata/Wikipedia, and users can also submit custom items for admin approval.

**Live app:** https://rateeverything-8a8f0.web.app  
**Repository:** https://github.com/jliss19/rate-everything

---

## Table of Contents

1. [Features](#features)
2. [Tech Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Setup and Installation](#setup-and-installation)
5. [Running Locally](#running-locally)
6. [Environment Variables](#environment-variables)
7. [Firebase Setup](#firebase-setup)
8. [Architecture Overview](#architecture-overview)
9. [Database Schema](#database-schema)
10. [Admin System](#admin-system)
11. [Tag Assignment Script](#tag-assignment-script)
12. [Deployment](#deployment)
13. [SEO and AI Engine Optimization](#seo-and-ai-engine-optimization)
14. [Known Issues and Limitations](#known-issues-and-limitations)
15. [Future Work](#future-work)

---

## Features

- **Search and rate anything** — Searches Wikidata/Wikipedia to find items. Users rate on a 0.5–5 star scale (half-star increments) with optional text reviews.
- **Review voting** — Reviews can be liked or disliked. Top Reviews are ranked by Laplace-smoothed like/dislike ratio so the best reviews surface to the top.
- **Time period filters** — All home page ranking sections (Top Rankings, Top Reviews, Top Forums, Following Feed) support Today / Week / Month / All Time filters.
- **User profiles** — Shareable public profiles at `/user/:userId` showing ratings, posts, comments, created items, and public lists. Privacy controls let users hide any section.
- **Forum** — Threaded forum posts with nested replies, likes/dislikes on both posts and replies. Filter by category, sort by Latest / Top / Most Replies.
- **Curated lists** — Users can build named lists of items (public or private). Public lists appear on profiles and the home page Top Lists section.
- **Watchlist** — Users can bookmark items to review later.
- **Item creation** — Users submit requests to create custom items not found on Wikipedia. Admins approve or decline requests.
- **Admin panel** — Admins can review, approve, or decline item creation requests.
- **Compare** — Side-by-side comparison of two items.
- **Top Rankings** — Global rankings using Bayesian weighted ratings, filterable by time period. Full page at `/top-ranked` shows the top 100 items.
- **Top Reviews** — Surface the highest-quality reviews by like/dislike ratio. Full page at `/reviews`.
- **Following feed** — Activity feed showing ratings from followed users, filterable by user and time period. Full page at `/following`.
- **Recommended for You** — Collaborative filtering recommendations: surfaces items liked by users who rated similar items to you. Falls back to top unrated items globally.
- **Top Lists** — Highlights the most popular public lists on the home page.
- **Pick 1! game** — Random pairwise comparison game pulling from the user's rated items.
- **Settings** — Privacy toggles for each profile section (ratings, bookmarks, posts, comments, items).

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | React 19 + TypeScript |
| Build tool | Vite (SWC compiler) |
| Styling | Tailwind CSS |
| UI components | shadcn/ui (Radix UI primitives) |
| Routing | React Router v6 |
| State / data fetching | TanStack Query v5 |
| Backend / database | Firebase Realtime Database |
| Authentication | Firebase Auth (email + Google OAuth) |
| External data | Wikidata API + Wikipedia API |
| Icons | Lucide React |
| Notifications | Sonner |
| Tag classification | OpenAI GPT (admin script, not runtime) |
| SEO / meta tags | react-helmet-async |

---

## Project Structure

```
rate-everything/
├── public/
│   ├── sitemap.xml          # Static sitemap for known routes
│   ├── robots.txt           # Crawler directives + sitemap reference
│   └── llms.txt             # AI engine optimization (Perplexity, ChatGPT, etc.)
├── scripts/
│   └── assign-tags.mjs      # One-off admin script: AI tag assignment for DB items
├── src/
│   ├── components/
│   │   ├── ui/              # shadcn/ui base components (auto-generated, do not edit manually)
│   │   ├── SEOHead.tsx      # Dynamic <title>, meta, OG, Twitter Card, JSON-LD per page
│   │   ├── AuthModal.tsx    # Sign-in / sign-up modal
│   │   ├── DisplayForums.tsx    # Top Forums home section (compact card, period selector)
│   │   ├── FollowingFeed.tsx    # Following activity feed home section (period selector)
│   │   ├── Footer.tsx
│   │   ├── Header.tsx       # Global nav: search, random item, links, profile dropdown
│   │   ├── ItemDetail.tsx   # Full item view with ratings, reviews, review like/dislike
│   │   ├── PeriodSelector.tsx   # Shared Today/Week/Month/All Time pill selector
│   │   ├── Pick1Dialog.tsx  # Pick 1! pairwise comparison game
│   │   ├── QuickRateDialog.tsx  # Inline rating popup (used on bookmarks/lists)
│   │   ├── RatingStars.tsx  # Half-star capable rating component (0.5 increments)
│   │   ├── Recommendations.tsx  # Recommended for You home section (collaborative filtering)
│   │   ├── ReviewsList.tsx      # Top Reviews home section (compact card, period selector)
│   │   ├── SearchBar.tsx    # Category selector + search input + dropdown suggestions
│   │   ├── SearchResults.tsx
│   │   ├── TagSelector.tsx
│   │   ├── TopLists.tsx         # Top Lists home section (most popular public lists)
│   │   └── TopRankings.tsx      # Top Rankings home section (Bayesian, period selector)
│   ├── hooks/
│   │   └── use-mobile.tsx
│   ├── lib/
│   │   ├── admin.ts         # ADMIN_USER_IDS constant + isAdmin() helper
│   │   ├── auth.tsx         # AuthProvider, useAuth hook
│   │   ├── database.ts      # All Firebase Realtime DB reads/writes + TypeScript interfaces
│   │   ├── firebase.ts      # Firebase app initialization (auth, database, storage)
│   │   ├── user.ts          # convertFirebaseUser() helper
│   │   ├── utils.ts         # cn() (Tailwind class merge), formatRelativeTime()
│   │   └── wikimedia.ts     # Wikidata/Wikipedia search, CATEGORIES config
│   ├── pages/
│   │   ├── AdminPanel.tsx   # /admin — approve/decline item requests
│   │   ├── Compare.tsx      # /compare
│   │   ├── CreateItem.tsx   # /CreateItem — request form (users) or direct create (admins)
│   │   ├── FollowingPage.tsx    # /following — full following feed with user + period filters
│   │   ├── Forum.tsx        # /forum — supports ?sort= query param
│   │   ├── Index.tsx        # / — home page (3-column layout)
│   │   ├── ItemPage.tsx     # /item/:pageid
│   │   ├── ListDetail.tsx   # /list/:listId
│   │   ├── MyLists.tsx      # /my-lists
│   │   ├── Post.tsx         # /post/:id — single forum post + replies
│   │   ├── Profile.tsx      # own profile (rendered by ProfileRouter)
│   │   ├── ProfileComments.tsx  # /user/:userId/comments
│   │   ├── ProfileItems.tsx     # /user/:userId/items
│   │   ├── ProfilePosts.tsx     # /user/:userId/posts
│   │   ├── ProfileRatings.tsx   # /user/:userId/ratings
│   │   ├── ProfileRouter.tsx    # /user/:userId — renders Profile or PublicProfile
│   │   ├── PublicLists.tsx      # /user/:userId/lists
│   │   ├── PublicProfile.tsx    # other users' profiles
│   │   ├── ReviewsPage.tsx      # /reviews — top 50 reviews full page
│   │   ├── SearchResultsPage.tsx  # /search
│   │   ├── Settings.tsx     # /settings — privacy toggles
│   │   ├── TopRankedPage.tsx    # /top-ranked — top 100 items full page
│   │   └── Watchlist.tsx    # /watchlist
│   ├── App.tsx              # Route definitions
│   ├── main.tsx             # React entry point
│   └── master-tag-list.txt  # 80+ approved tags used by the AI tagger script
├── .env.example             # Environment variable template
├── firebase-database.rules.json  # Firebase Realtime Database security rules
├── firebase.json            # Firebase CLI config (points to rules file)
├── components.json          # shadcn/ui CLI config
├── tailwind.config.ts
├── tsconfig.json
└── vite.config.ts
```

---

## Setup and Installation

**Prerequisites:**
- Node.js 18 or later
- npm 9 or later

```bash
# 1. Clone the repository
git clone https://github.com/jliss19/rate-everything.git
cd rate-everything

# 2. Install dependencies
npm install

# 3. (Optional) Copy the environment variable template
cp .env.example .env.local
# The Firebase config is already hardcoded in src/lib/firebase.ts,
# so no values need to be filled in to run the app locally.
```

---

## Running Locally

```bash
npm run dev
```

The app will be available at **http://localhost:8080**.

Other scripts:

```bash
npm run build       # Production build → dist/
npm run preview     # Serve the production build locally
npm run lint        # Run ESLint
npm run assign:tags # Run the AI tag-assignment script (see below)
```

---

## Environment Variables

The Firebase client config is **hardcoded** in `src/lib/firebase.ts`. This is intentional — Firebase client-side config is designed to be public, and access is controlled by Firebase Security Rules, not by keeping these values secret.

The only environment variables needed to run the **web app** are none. The app works out of the box after `npm install && npm run dev`.

The **`assign:tags` script** requires additional credentials (see [Tag Assignment Script](#tag-assignment-script)).

See `.env.example` for a full documented list of all possible variables.

---

## Firebase Setup

The project uses **Firebase Realtime Database** and **Firebase Authentication**.

### Authentication

Firebase Auth is configured to support:
- Email/password sign-up and sign-in
- Google OAuth sign-in

Enable both providers in the [Firebase Console](https://console.firebase.google.com) under **Authentication → Sign-in method**.

### Database Rules

Security rules are in `firebase-database.rules.json`. To deploy updated rules:

```bash
# Install Firebase CLI if needed
npm install -g firebase-tools

# Log in
firebase login

# Deploy rules only
firebase deploy --only database
```

Current rules summary:
- `ratings`, `forums`, `items`, `users`, `lists`, `follows`, `itemRequests` — public read, authenticated write
- `watchlists` — private per-user (only the owner can read/write their own watchlist)

---

## Architecture Overview

```
Browser
  └── React SPA (Vite)
        ├── React Router v6 — client-side routing
        ├── TanStack Query — server state / caching
        ├── Firebase Auth — user sessions
        └── Firebase Realtime Database — all persistent data
              ├── ratings/
              ├── forums/
              ├── items/
              ├── users/
              ├── lists/
              ├── watchlists/
              ├── follows/
              └── itemRequests/

External APIs (called from the browser at search/page-load time)
  ├── Wikidata API — item search, metadata, thumbnails
  └── Wikipedia API — item descriptions and extracts
```

**Data flow for item pages:**  
`/item/:pageid` → `ItemPage.tsx` checks if the pageid starts with `"USER"` (custom item stored in Firebase) or is a numeric Wikipedia pageid. Numeric IDs are fetched from the Wikidata/Wikipedia API and also cached in Firebase when rated.

**Profile routing:**  
`/user/:userId` hits `ProfileRouter.tsx`, which renders `Profile.tsx` (own profile, full edit access) or `PublicProfile.tsx` (another user, read-only, respects privacy settings) based on whether `userId === currentUser.id`.

**Ratings formula:**  
Top-ranked items use a Bayesian weighted rating:  
`WR = (v / (v + m)) × R + (m / (v + m)) × C`  
where `v` = item vote count, `R` = item average, `m` = mean vote count across all rated items, `C` = mean rating across all rated items. This prevents items with only a few perfect ratings from dominating the rankings.

**Review ranking formula:**  
Top Reviews are ranked by Laplace-smoothed like/dislike ratio:  
`score = (likes + 1) / (likes + dislikes + 2)`  
This gives all unvoted reviews a neutral starting score of 0.5 and prevents zero-vote reviews from artificially ranking highest.

**Recommendation algorithm:**  
Collaborative filtering finds users who gave high ratings (≥ 3.5 stars) to items you also rated highly, then surfaces items those similar users liked that you haven't rated yet. Falls back to globally top-rated unrated items when no similar users exist.

---

## Database Schema

All data lives in Firebase Realtime Database. Top-level nodes:

### `items/{itemId}`
```
{
  id: string,
  pageid: number,          // Wikipedia pageid, or Date.now() for custom items
  title: string,
  description: string,     // Short (≤150 chars)
  extract: string,         // Full description
  thumbnail?: string,      // Image URL
  category?: string,       // One of the 10 predefined categories
  createdAt: number,       // Unix ms
  updatedAt: number,
  creatorId?: string,      // userId of the person who submitted it
  creatorName?: string
}
```

### `ratings/{ratingId}`
```
{
  id: string,
  itemId: string,          // References items/{itemId}.pageid (as string)
  userId: string,
  rating: number,          // 0.5–5.0 in 0.5 increments
  review?: string,
  timestamp: number,
  userName?: string,
  reviewLikes?: { [userId: string]: boolean },   // Users who liked this review
  reviewDislikes?: { [userId: string]: boolean } // Users who disliked this review
}
```

### `forums/{postId}`
```
{
  id: string,
  itemid: string,
  title: string,
  post?: string,           // Post body
  userid: string,
  userName?: string,
  createdAt: number,
  likes?: number,
  dislikes?: number,
  isReply: false,
  replies?: {
    [replyId]: {
      id: string,
      post: string,
      userid: string,
      userName?: string,
      createdAt: number,
      likes?: number,
      dislikes?: number,
      isReply: true,
      replies?: { ... }    // Nested replies (recursive)
    }
  }
}
```

### `users/{userId}`
```
{
  id: string,
  email: string,
  name: string,
  photoURL?: string,
  profileDescription?: string,
  createdAt: number,
  privacySettings?: {
    showRatings: boolean,
    showBookmarks: boolean,
    showPosts: boolean,
    showComments: boolean,
    showItems: boolean
  }
}
```

### `lists/{listId}`
```
{
  id: string,
  userId: string,
  title: string,
  description?: string,
  isPublic: boolean,
  category?: string,
  createdAt: number,
  updatedAt: number,
  items?: { [itemId]: { pageid, title, thumbnail? } }
}
```

### `watchlists/{userId}/{itemId}`
```
{
  pageid: number,
  title: string,
  addedAt: number
}
```

### `follows/{followerId_followedId}`
```
{
  followerId: string,
  followedId: string,
  createdAt: number
}
```

### `itemRequests/{requestId}`
```
{
  id: string,
  userId: string,
  userName: string,
  title: string,
  description: string,
  category?: string,
  status: 'pending' | 'approved' | 'declined',
  createdAt: number,
  reviewedAt?: number,
  reviewedBy?: string      // adminId
}
```

---

## Admin System

Admin privileges are granted by adding a user's Firebase UID to the `ADMIN_USER_IDS` array in `src/lib/admin.ts`:

```ts
export const ADMIN_USER_IDS = ['cS8bMQTxrbfCxLxlPJzRpzv67b62'];
```

**To add a new admin:** add their Firebase UID to this array and redeploy.

**Admin capabilities:**
- Access to `/admin` (Admin Panel link appears in the profile dropdown)
- Review, approve, or decline item creation requests on the **Requests** tab
- Create items directly without going through the request flow
- Delete any user-created item from the **Manage Items** tab — this is the only place in the app where deletion is possible

**Item deletion is strictly admin-only.** No user can delete an item from their own profile or the request page, even if they submitted and had the item approved. Deletion is intentionally separated from item creation — admins manage it through the Admin Panel, not through the `/CreateItem` page.

**Non-admin users** submit item creation requests through the same `/CreateItem` page, which shows them a request form and a history of their submissions with status badges (pending / approved / declined).

---

## Tag Assignment Script

`scripts/assign-tags.mjs` is a one-time admin utility that uses the OpenAI API to classify items in Firebase with a single tag from `src/master-tag-list.txt`. It is not part of the runtime application.

```bash
# Set credentials
export OPENAI_API_KEY="sk-..."
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/firebase-service-account.json"

# Optional
export OPENAI_MODEL="gpt-4.1-mini"   # default
export TAGGING_DRY_RUN="1"           # preview without writing to Firebase

npm run assign:tags
```

To get the Firebase service account JSON: Firebase Console → Project Settings → Service Accounts → Generate new private key.

Items that already have a valid tag are skipped. Each item gets exactly one tag from the approved list.

---

## Deployment

The project is configured for Firebase Hosting.

```bash
# Install Firebase CLI
npm install -g firebase-tools
firebase login

# Build the app
npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting

# Or deploy everything (hosting + database rules)
firebase deploy
```

The app is currently deployed at:
- https://rateeverything-8a8f0.web.app
- https://rateeverything-8a8f0.firebaseapp.com

---

## SEO and AI Engine Optimization

### Dynamic meta tags (`react-helmet-async`)

Every major page sets its own `<title>`, `<meta name="description">`, canonical URL, Open Graph, and Twitter Card tags via the `SEOHead` component (`src/components/SEOHead.tsx`). This ensures link previews and search snippets are accurate for individual item pages, forum posts, user profiles, and search results — not just the generic homepage values.

Pages with dynamic SEO: Home, Item pages, Forum, Forum posts, Search results, Top Rankings, Public Profiles.

### JSON-LD structured data

Structured data is injected at two levels:

- **`index.html`** — A site-wide `WebSite` schema that enables Google's sitelinks search box and describes the search action (`/search?query=...`).
- **Item pages** — A `Product` schema with `AggregateRating` (rating value, count, best/worst) when the item has been rated. This can appear as rich star snippets in Google search results.
- **Public profile pages** — A `ProfilePage` schema with `Person` entity.

### AI Engine Optimization (`llms.txt`)

`public/llms.txt` follows the emerging `llms.txt` convention for telling AI crawlers (Perplexity, ChatGPT, Claude, etc.) what the site is, what it does, and how it works. It includes a plain-language description of features, categories, the rating formula, and the tech stack.

### Crawlability

- **`public/sitemap.xml`** — Lists all static public routes with change frequency and priority hints for search engines.
- **`public/robots.txt`** — Allows all crawlers on public routes; blocks private routes (`/admin`, `/settings`, `/watchlist`, `/my-lists`, `/following`); references the sitemap.

---

## Known Issues and Limitations

- **Firebase Storage CORS** — Image upload was partially implemented but removed because configuring CORS on the Firebase Storage bucket requires the `gsutil` CLI tool (or Google Cloud Shell). Images are currently sourced from Wikipedia/Wikidata only. A future developer can re-enable this by setting up CORS on the bucket and restoring the upload UI.

- **Firebase Security Rules are permissive** — Most nodes allow any authenticated user to write to any record. Delete permissions are enforced in the UI only (e.g., the item delete button is hidden from non-admins, but a determined user could call the Firebase REST API directly to remove a record). Production hardening would enforce these restrictions at the rules level using per-user write conditions.

- **Admin IDs are hardcoded** — Admin privileges are determined by a hardcoded array in `src/lib/admin.ts`. Adding a new admin requires a code change and redeployment. A future implementation could store admin status in the `users/` node in Firebase.

- **No email notifications** — Users are not notified when their item request is approved or declined. This would require Firebase Cloud Functions or a transactional email service.

- **Forum reply depth** — Replies are stored recursively, so deeply nested threads can result in large reads. Performance may degrade on very active posts.

- **Wikidata search quality** — Search results depend on Wikidata's index coverage. Obscure items may not appear or may have missing thumbnails and descriptions.

- **No pagination** — Most data fetches load all records and filter/sort client-side. For large datasets this will become slow. Adding server-side cursor pagination to Firebase queries is recommended.

- **Period filter performance** — The Today/Week/Month filters for Top Rankings, Top Reviews, Top Forums, and Following Feed all perform a full table scan of the `ratings` or `forums` node and then filter client-side by timestamp. This is acceptable at current data volumes but will not scale. Firebase does not support range queries on unindexed fields; adding a timestamp-based index or a Cloud Function to maintain pre-aggregated period buckets would be needed for scale.

- **Recommendation cold start** — New users with fewer than a handful of ratings will receive globally popular items as recommendations rather than personalized ones, because there is not enough data to find similar users. The collaborative filtering only activates once the user has rated items that overlap with other users' histories.

- **Category data sparsity** — Most Wikipedia-sourced items do not have a category assigned in the database (categories are applied by the admin tag script, which must be run manually). Features that rely on category data — such as the category badge on rankings — may be missing for many items.

---

## Future Work

- **Pagination** — Replace full-collection fetches with paginated Firebase queries using `limitToFirst` / `startAfter`.
- **Image uploads** — Re-enable item image uploads using Firebase Storage after configuring bucket CORS.
- **Firebase Security Rules hardening** — Add write rules that verify the authenticated user owns the record they are modifying.
- **Admin management UI** — Replace the hardcoded `ADMIN_USER_IDS` array with an `admins/` Firebase node and an interface to grant/revoke admin from the admin panel.
- **Item request notifications** — Send an in-app or email notification when an admin approves or declines a user's item request.
- **Mobile responsiveness** — The header can overflow on small screens. A mobile drawer/hamburger layout would improve the experience below 640px.
- **Search improvements** — Add server-side full-text search (e.g., Algolia) or Firebase Extensions for better search relevance beyond Wikidata's API.
- **Recommendation quality** — Expand collaborative filtering with more signals (watchlist, category affinity) and add an explicit "not interested" dismissal. Address cold start by surfacing trending items in a user's most-rated categories when rating history is thin.
- **Period filter scalability** — Pre-aggregate period buckets (today/week/month) in a Cloud Function that runs on rating writes, so the home page ranking sections can query a small aggregated node rather than scanning the full `ratings` table.
- **Review voting on profiles** — Currently `reviewLikes`/`reviewDislikes` are only shown and actionable from the item page. Surfacing vote counts on the profile ratings tab and the Reviews full page would give more visibility to popular reviews.
