# My Street

A private neighborhood app for sharing skills, posting home projects, and helping each other out.

---

## Tech Stack

| Layer | Tool |
|---|---|
| Frontend | React + Vite |
| Styling | CSS Modules |
| Routing | React Router v6 |
| Backend / DB | Supabase (PostgreSQL + Auth + Realtime) |
| Email | Resend (via Supabase Edge Function) |
| Hosting | Vercel |

---

## Setup Guide

### 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) → New project
2. Save your project URL and anon key (Settings > API)
3. Open **SQL Editor** and paste the entire contents of `supabase/schema.sql` → Run

### 2. Enable Auth providers

In Supabase Dashboard → **Authentication > Providers**:

- **Email** → Enable "Magic link" → Save
- **Google** → Enable → Add your Google OAuth credentials
  - Create credentials at [console.cloud.google.com](https://console.cloud.google.com)
  - Authorized redirect URI: `https://<your-project>.supabase.co/auth/v1/callback`

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:
```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 4. Install dependencies and run

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Deploy to Vercel

```bash
npm install -g vercel
vercel
```

Follow the prompts. Then add your environment variables in the Vercel dashboard under **Settings > Environment Variables**.

Don't forget to add your Vercel URL to Supabase → Authentication > URL Configuration:
- Site URL: `https://your-app.vercel.app`
- Redirect URLs: `https://your-app.vercel.app/auth/callback`

---

## Set Up Email Notifications (Optional)

1. Create a free account at [resend.com](https://resend.com)
2. Get your API key
3. Install Supabase CLI: `npm install -g supabase`
4. Link your project: `supabase link --project-ref your-project-id`
5. Set secrets:
   ```bash
   supabase secrets set RESEND_API_KEY=re_your_key_here
   supabase secrets set FROM_EMAIL="My Street <hello@yourdomain.com>"
   supabase secrets set APP_URL=https://your-app.vercel.app
   ```
6. Deploy the function:
   ```bash
   supabase functions deploy notify-offer
   ```
7. In Supabase Dashboard → **Database > Webhooks** → Create webhook:
   - Table: `offers`
   - Event: `INSERT`
   - URL: `https://your-project.supabase.co/functions/v1/notify-offer`

---

## Project Structure

```
mystreet/
├── src/
│   ├── components/
│   │   ├── Layout.jsx        # Nav sidebar + avatar component
│   │   └── Layout.module.css
│   ├── hooks/
│   │   └── useAuth.jsx       # Auth context + hooks
│   ├── lib/
│   │   └── supabase.js       # Supabase client
│   ├── pages/
│   │   ├── Landing.jsx       # Sign-in page
│   │   ├── AuthCallback.jsx  # OAuth redirect handler
│   │   ├── Onboarding.jsx    # New user setup (3 steps)
│   │   ├── Neighbors.jsx     # Browse all neighbors
│   │   ├── Requests.jsx      # Request board + post modal
│   │   ├── RequestDetail.jsx # Request + offer/match flow
│   │   ├── Schedule.jsx      # Availability grid
│   │   └── Profile.jsx       # View + edit profile
│   ├── styles/
│   │   └── global.css
│   ├── App.jsx               # Routes
│   └── main.jsx
├── supabase/
│   ├── schema.sql            # Run in Supabase SQL editor
│   └── functions/
│       └── notify-offer/     # Email notification edge function
│           └── index.ts
├── .env.example
└── package.json
```

---

## Features

- **Neighbor profiles** — name, address, bio, skills, availability
- **Request board** — post a project, filter by status, view detail
- **Offer / volunteer matching** — neighbors offer to help, owner accepts
- **Availability schedule** — visual grid showing who's free when
- **Email notifications** — poster gets an email when someone offers to help
- **Auth** — Google Sign-In + Magic Link (email), no passwords

---

## Adding More Neighbors

Since this is private by default (RLS requires `authenticated`), anyone who signs up with the Google or email auth and creates a profile will automatically appear in the neighbor list. You can share the URL directly with neighbors on your street.

To restrict signups to specific email domains or require an invite code, you can add a Supabase Auth Hook or an additional check in the onboarding flow.
