-- QuickNotes Database Schema
-- Migration: 001_initial_schema
-- Description: Creates the initial tables for notes, categories, and groups

-- Enable UUID extension (usually already enabled in Supabase)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- CATEGORIES TABLE
-- ============================================
-- Categories are user-defined or system defaults
-- Uses text ID for compatibility with existing app data (cat_*)

CREATE TABLE IF NOT EXISTS categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#6366f1',
    icon TEXT NOT NULL DEFAULT '📝',
    "order" INTEGER NOT NULL DEFAULT 0,
    is_default BOOLEAN NOT NULL DEFAULT false,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for faster user queries
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON categories(user_id);

-- ============================================
-- GROUPS TABLE
-- ============================================
-- Groups (folders) for organizing notes

CREATE TABLE IF NOT EXISTS groups (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    color TEXT NOT NULL DEFAULT '#6366f1',
    icon TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    is_default BOOLEAN NOT NULL DEFAULT false,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for faster user queries
CREATE INDEX IF NOT EXISTS idx_groups_user_id ON groups(user_id);

-- ============================================
-- NOTES TABLE
-- ============================================
-- Main notes table with all note data

CREATE TABLE IF NOT EXISTS notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    category_id TEXT NOT NULL DEFAULT 'cat_general',
    tags TEXT[] NOT NULL DEFAULT '{}',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_pinned BOOLEAN NOT NULL DEFAULT false,
    is_archived BOOLEAN NOT NULL DEFAULT false,
    is_completed BOOLEAN NOT NULL DEFAULT false,
    group_id UUID REFERENCES groups(id) ON DELETE SET NULL,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    -- Reminder fields (stored as JSONB for flexibility)
    reminder JSONB
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_notes_user_id ON notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_category_id ON notes(category_id);
CREATE INDEX IF NOT EXISTS idx_notes_group_id ON notes(group_id);
CREATE INDEX IF NOT EXISTS idx_notes_is_pinned ON notes(is_pinned);
CREATE INDEX IF NOT EXISTS idx_notes_is_archived ON notes(is_archived);
CREATE INDEX IF NOT EXISTS idx_notes_created_at ON notes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notes_updated_at ON notes(updated_at DESC);

-- Full-text search index for title and content
CREATE INDEX IF NOT EXISTS idx_notes_search ON notes USING gin(to_tsvector('english', title || ' ' || content));

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Enable RLS on all tables
ALTER TABLE notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE groups ENABLE ROW LEVEL SECURITY;

-- ============================================
-- NOTES POLICIES
-- ============================================

-- Users can view their own notes
CREATE POLICY "Users can view own notes"
    ON notes FOR SELECT
    USING (auth.uid() = user_id);

-- Users can create notes (with their user_id)
CREATE POLICY "Users can create own notes"
    ON notes FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Users can update their own notes
CREATE POLICY "Users can update own notes"
    ON notes FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own notes
CREATE POLICY "Users can delete own notes"
    ON notes FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================
-- CATEGORIES POLICIES
-- ============================================

-- Users can view their own categories OR default categories (user_id is null)
CREATE POLICY "Users can view own and default categories"
    ON categories FOR SELECT
    USING (auth.uid() = user_id OR user_id IS NULL);

-- Users can create categories
CREATE POLICY "Users can create own categories"
    ON categories FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Users can update their own categories (not default ones)
CREATE POLICY "Users can update own categories"
    ON categories FOR UPDATE
    USING (auth.uid() = user_id AND user_id IS NOT NULL)
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own categories (not default ones)
CREATE POLICY "Users can delete own categories"
    ON categories FOR DELETE
    USING (auth.uid() = user_id AND user_id IS NOT NULL);

-- ============================================
-- GROUPS POLICIES
-- ============================================

-- Users can view their own groups
CREATE POLICY "Users can view own groups"
    ON groups FOR SELECT
    USING (auth.uid() = user_id);

-- Users can create groups
CREATE POLICY "Users can create own groups"
    ON groups FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Users can update their own groups
CREATE POLICY "Users can update own groups"
    ON groups FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

-- Users can delete their own groups
CREATE POLICY "Users can delete own groups"
    ON groups FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================
-- TRIGGERS FOR updated_at
-- ============================================

-- Function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for notes
CREATE TRIGGER update_notes_updated_at
    BEFORE UPDATE ON notes
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Trigger for categories
CREATE TRIGGER update_categories_updated_at
    BEFORE UPDATE ON categories
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Trigger for groups
CREATE TRIGGER update_groups_updated_at
    BEFORE UPDATE ON groups
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- INSERT DEFAULT CATEGORIES
-- ============================================
-- These are system-wide defaults with user_id = NULL

INSERT INTO categories (id, name, color, icon, "order", is_default, user_id) VALUES
    ('cat_general', 'General', '#6366f1', '📝', 0, true, NULL),
    ('cat_appointments', 'Appointments', '#8b5cf6', '📅', 1, true, NULL),
    ('cat_birthdays', 'Birthdays', '#ec4899', '🎂', 2, true, NULL),
    ('cat_reminders', 'Reminders', '#f59e0b', '⏰', 3, true, NULL),
    ('cat_meetings', 'Meetings', '#0ea5e9', '👥', 4, true, NULL),
    ('cat_personal', 'Personal', '#22c55e', '🔒', 5, true, NULL)
ON CONFLICT (id) DO NOTHING;
