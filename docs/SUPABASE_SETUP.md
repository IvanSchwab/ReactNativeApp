# Supabase Setup Guide for QuickNotes

This guide walks you through setting up Supabase as the backend for the QuickNotes app.

## Table of Contents
1. [Create Supabase Account & Project](#1-create-supabase-account--project)
2. [Get API Credentials](#2-get-api-credentials)
3. [Configure Database Schema](#3-configure-database-schema)
4. [Set Up Row Level Security](#4-set-up-row-level-security)
5. [Enable Anonymous Authentication](#5-enable-anonymous-authentication)
6. [Configure the React Native App](#6-configure-the-react-native-app)
7. [Test the Setup](#7-test-the-setup)

---

## 1. Create Supabase Account & Project

### Step 1: Create an Account
1. Go to [https://supabase.com](https://supabase.com)
2. Click **"Start your project"** or **"Sign Up"**
3. Sign up using:
   - GitHub account (recommended)
   - GitLab account
   - Email and password

### Step 2: Create a New Project
1. After signing in, click **"New Project"**
2. Select your organization (or create one)
3. Fill in the project details:
   - **Name**: `quicknotes` (or your preferred name)
   - **Database Password**: Create a strong password and **save it securely**
   - **Region**: Choose the closest region to your users
   - **Pricing Plan**: Free tier is sufficient for development
4. Click **"Create new project"**
5. Wait 2-3 minutes for the project to be provisioned

---

## 2. Get API Credentials

Once your project is ready:

1. Go to **Project Settings** (gear icon in the left sidebar)
2. Click **"API"** in the settings menu
3. You'll find two important values:

### Project URL
```
https://your-project-ref.supabase.co
```
This is your `SUPABASE_URL`.

### API Keys
- **anon (public)**: This is your `SUPABASE_ANON_KEY`
  - Safe to use in client-side code
  - Respects Row Level Security (RLS) policies

- **service_role (secret)**: **DO NOT** use this in client apps
  - Bypasses RLS
  - Only for server-side operations

**Copy both the URL and anon key** - you'll need them for the app configuration.

---

## 3. Configure Database Schema

### Option A: Using the SQL Editor (Recommended)

1. Go to **SQL Editor** in the left sidebar
2. Click **"New query"**
3. Copy the contents from `supabase/migrations/001_initial_schema.sql`
4. Click **"Run"**
5. Repeat for any additional migration files

### Option B: Using Supabase CLI

```bash
# Install Supabase CLI
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Push migrations
supabase db push
```

### Verify Tables Created
Go to **Table Editor** in the left sidebar. You should see:
- `notes`
- `categories`
- `groups`

---

## 4. Set Up Row Level Security

Row Level Security (RLS) ensures users can only access their own data.

### Enable RLS on All Tables

The migration script already enables RLS, but verify:

1. Go to **Table Editor**
2. Select each table (`notes`, `categories`, `groups`)
3. Click the **"RLS disabled"** badge (if shown)
4. Enable RLS

### RLS Policies
The migration script creates these policies:
- Users can only SELECT their own rows
- Users can only INSERT rows with their own user_id
- Users can only UPDATE their own rows
- Users can only DELETE their own rows

---

## 5. Enable Anonymous Authentication

Anonymous auth allows users to use the app without signing up.

### Step 1: Enable Anonymous Sign-In

1. Go to **Authentication** in the left sidebar
2. Click **"Providers"** tab
3. Find **"Anonymous Sign-In"** (or check Settings > Auth)
4. Enable it by toggling the switch

### Alternative: Manual Setting
1. Go to **Project Settings** > **Authentication**
2. Under "User Signups", ensure "Allow new users" is enabled
3. Under "Anonymous Users", enable anonymous sign-ins

### How It Works
- First app launch: Calls `signInAnonymously()`
- Supabase creates a user with a unique `user_id`
- Session is stored locally
- User's data is linked to this `user_id`
- If they later sign up with email, data can be migrated

---

## 6. Configure the React Native App

### Step 1: Create Environment File

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

### Step 2: Add Your Credentials

Edit `.env` with your Supabase credentials:

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-key-here
```

### Step 3: Install Dependencies

```bash
npm install @supabase/supabase-js @react-native-async-storage/async-storage
npm install react-native-url-polyfill
```

Note: `@react-native-async-storage/async-storage` is already installed.

### Step 4: Verify Configuration

The app will automatically:
1. Load environment variables
2. Initialize the Supabase client
3. Check for existing session
4. Create anonymous session if needed

---

## 7. Test the Setup

### Test Database Connection

1. Start the app: `npm start`
2. Create a test note
3. Check Supabase Table Editor - note should appear
4. The note should have your `user_id` populated

### Test RLS

1. In Supabase Dashboard, create another user manually
2. Try to query notes with that user's ID via SQL Editor
3. You should only see that user's notes (none if new user)

### Test Offline Mode

1. Enable Airplane mode on your device
2. Create a note (should work, stored in queue)
3. Disable Airplane mode
4. Note should sync to Supabase automatically

---

## Troubleshooting

### "Invalid API key" Error
- Double-check your `SUPABASE_ANON_KEY` in `.env`
- Make sure there are no extra spaces or quotes
- Restart Metro bundler after changing `.env`

### "Permission denied" Error
- RLS is enabled but policies are missing
- Run the RLS policies from the migration script
- Check that user_id matches in the policy

### Notes Not Syncing
- Check internet connection
- Look at Console logs for sync errors
- Verify the session is valid: `supabase.auth.getSession()`

### Anonymous Auth Not Working
- Ensure Anonymous Sign-In is enabled in Supabase dashboard
- Check Authentication > Providers > Anonymous

---

## Next Steps

After basic setup, consider:

1. **Email/Password Auth**: Add real authentication
2. **Real-time Subscriptions**: Enable live sync across devices
3. **Storage**: Add image/file attachments using Supabase Storage
4. **Edge Functions**: Add server-side logic if needed

See `docs/API_DOCUMENTATION.md` for details on accessing data from other applications.
