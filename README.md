# HB+ Workspace — Cross-Platform Domain-Restricted Google Auth

A secure, cross-platform application built with **React Native**, **React Native for Web**, **Expo Router**, **Google OAuth 2.0 (PKCE)**, and **Supabase** that runs from a single TypeScript codebase on **Web**, **Android**, and **iOS** and restricts access exclusively to verified **`@hbplus.fit`** corporate emails.

- **GitHub Repository:** https://github.com/nayandixit02/hbplus
- **Netlify Ready:** Preconfigured via [`netlify.toml`](./netlify.toml) (`npx expo export --platform web` → `dist/`)

---

## Key Features

- **Cross-Platform Single Codebase**: Runs on Web browsers (`react-native-web`) and Mobile (`Android` / `iOS` emulators & devices).
- **Google OAuth 2.0 (PKCE)**: Uses `supabase.auth.signInWithOAuth` on Web and `expo-auth-session` + `expo-web-browser` on Mobile.
- **Strict Domain Restriction (`@hbplus.fit`)**:
  - `@hbplus.fit` emails are granted access and synced to PostgreSQL.
  - Personal/external domains (e.g. `@gmail.com`) are immediately revoked and blocked with:
    > `"Access restricted. Please login using your official domain email."`
- **Protected Routes (`Stack.Protected`)**: Direct URL navigation to `/dashboard` or `/admin` without an active verified session automatically redirects to `/login`.
- **Role-Based Access Control (Bonus)**:
  - Supports **Admin** (`admin`) and **Member** (`user`) roles stored in Supabase `profiles`.
  - Admin-only `/admin` route is protected both by `<Stack.Protected guard={isAdmin}>` and PostgreSQL Row Level Security (RLS).
- **Secure Token Handling**:
  - Mobile tokens stored in encrypted native storage (`expo-secure-store` with automatic chunking for large JWT payloads).
  - Session domain validation runs on initial hydration, token refresh, and OAuth callbacks.
- **Zero-Config Local Auth Sandbox**: When Supabase environment variables are not set, the app runs an interactive OAuth sandbox chooser so you can test `@hbplus.fit` (Admin/Member) vs `@gmail.com` rejection immediately.

---

## Folder Structure

```text
├── app.json                         # Expo config (scheme: hbplus, web single-page output)
├── netlify.toml                     # Netlify build & SPA rewrite config
├── .env.example                     # Environment variable template
├── supabase/
│   └── schema.sql                   # Postgres profiles table, RBAC RLS, & domain trigger
└── src/
    ├── app/                         # Expo Router screens only
    │   ├── _layout.tsx              # AuthProvider + Stack.Protected root route guards
    │   ├── index.tsx                # Entry redirect (/dashboard or /login)
    │   ├── login.tsx                # Responsive Login page with Google Sign-In
    │   ├── auth/callback.tsx        # Web & deep-link OAuth callback handler
    │   └── (protected)/
    │       ├── _layout.tsx          # Protected stack + Admin guard
    │       ├── dashboard.tsx        # Protected Dashboard + Logout + RBAC summary
    │       └── admin.tsx            # Admin-only Team Directory & Role Management
    ├── components/                  # Reusable UI components
    ├── config/env.ts                # Environment config & Supabase readiness check
    ├── constants/theme.ts           # Design tokens
    ├── context/AuthContext.tsx      # Auth state, OAuth actions, & RBAC actions
    ├── services/
    │   ├── storage.ts               # Cross-platform SecureStore / localStorage adapter
    │   ├── supabase.ts              # Supabase PKCE client
    │   └── authService.ts           # OAuth, domain enforcement, & profile sync
    ├── types/auth.ts                # Shared TypeScript interfaces
    └── utils/
        ├── domain.ts                # Pure email parsing & strict domain validation
        └── domain.test.ts           # Unit tests for domain & spoofing protection
```

---

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables (Live Google OAuth + Supabase)

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Fill in your Supabase project values:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_ALLOWED_DOMAIN=hbplus.fit
EXPO_PUBLIC_ADMIN_EMAILS=admin@hbplus.fit
```

> **Note:** If you leave `.env` unconfigured, the app automatically boots in **Local Auth Sandbox Mode**, allowing reviewers to test `@hbplus.fit` logins, `@gmail.com` rejection, protected routes, and Admin/Member RBAC right away.

### 3. Provision Supabase Database & Google OAuth 2.0

1. Open your **Supabase Dashboard → SQL Editor** and run the contents of [`supabase/schema.sql`](./supabase/schema.sql).
2. In **Google Cloud Console → APIs & Services → Credentials**, create an **OAuth 2.0 Client ID (Web application)** and add your Supabase callback URI:
   ```text
   https://<your-project-ref>.supabase.co/auth/v1/callback
   ```
3. In **Supabase Dashboard → Authentication → Providers → Google**, enable Google and paste your Google Client ID & Client Secret.
4. In **Supabase Dashboard → Authentication → URL Configuration**, add these **Redirect URLs**:
   - Web local: `http://localhost:8081/auth/callback`
   - Web production (Netlify): `https://<your-site>.netlify.app/auth/callback`
   - Mobile deep link: `hbplus://auth/callback`

### 4. Run Locally (Web & Mobile)

```bash
# Run on Web (React Native for Web)
npm run web

# Run on Android Emulator (requires Android Studio or development build for deep-link OAuth)
npm run android

# Run on iOS Simulator (macOS)
npm run ios
```

### 5. Run Tests, Typecheck, and Lint

```bash
npm test
npm run typecheck
npm run lint
```

---

## Authentication Flow

```text
User clicks "Login with Google"
        │
        ▼
Google OAuth 2.0 (PKCE) with `hd=hbplus.fit` hint
        │
        ▼
Callback (/auth/callback) exchanges code for session tokens
        │
        ▼
[Domain Validator] ─ checks normalized exact domain === "hbplus.fit" & email_verified
   ├── Invalid (e.g. example@gmail.com)
   │      ├── Immediately revokes session (`signOut({ scope: 'local' })`)
   │      ├── Clears SecureStore / browser storage
   │      └── Displays: "Access restricted. Please login using your official domain email."
   │
   └── Valid (e.g. example@hbplus.fit)
          ├── Upserts user profile & role (`admin` / `user`) in `public.profiles`
          ├── Stores session in SecureStore (native) / localStorage (web)
          └── Unlocks Protected Routes (`/dashboard`, plus `/admin` for Admins)
```

---

## How Domain Restriction Works (Defense in Depth)

1. **Google Workspace Hint (`hd: 'hbplus.fit'`)**: Guides the Google account chooser toward `@hbplus.fit` accounts. Because `hd` is only a UI hint and can be bypassed by URL tampering, it is never trusted alone.
2. **Strict Application-Layer Validation (`src/utils/domain.ts`)**:
   - Normalizes whitespace and casing, requires a single `@` and valid domain format, and checks `email_verified !== false`.
   - Performs **exact equality** (`parsed.domain === 'hbplus.fit'`) rather than naive `.includes()` or `.endsWith()` checks — blocking spoofs like `user@hbplus.fit.evil.com`, `user@not-hbplus.fit`, or `user+hbplus.fit@gmail.com`.
   - Runs on OAuth callback, `onAuthStateChange`, and initial session hydration. Any failing session is immediately terminated.
3. **Database-Layer Enforcement (`supabase/schema.sql`)**:
   - A `SECURITY DEFINER` Postgres trigger (`enforce_hbplus_domain_on_signup`) on `auth.users` blocks non-`@hbplus.fit` signups directly inside PostgreSQL.
   - Row Level Security (RLS) policies verify `public.is_allowed_domain(email)` on every `SELECT`, `INSERT`, and `UPDATE` query against `public.profiles`.
4. **Protected Route Guards (`src/app/_layout.tsx`, `src/app/(protected)/_layout.tsx`)**:
   - Uses Expo Router `<Stack.Protected>` guards so unauthenticated users cannot open `/dashboard` by typing the URL directly, and non-admin users cannot access `/admin`.

---

## Deploying to Netlify

The repository includes [`netlify.toml`](./netlify.toml) preconfigured for Expo's single-page web export:

```toml
[build]
  command = "npx expo export --platform web"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

1. Push this repository to GitHub.
2. In Netlify, click **Add new site → Import an existing project** and select the GitHub repository.
3. (Optional for live OAuth) Add `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`, `EXPO_PUBLIC_ALLOWED_DOMAIN`, and `EXPO_PUBLIC_ADMIN_EMAILS` under **Site configuration → Environment variables**.
4. Deploy — or test the production build locally via:
   ```bash
   npm run build:web
   ```
