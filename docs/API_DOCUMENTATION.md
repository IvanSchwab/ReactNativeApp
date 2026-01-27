# QuickNotes API Documentation

This document describes how to access QuickNotes data from other applications using the Supabase API.

## Table of Contents
1. [Overview](#overview)
2. [Authentication](#authentication)
3. [Database Schema](#database-schema)
4. [API Endpoints](#api-endpoints)
5. [Code Examples](#code-examples)
6. [Real-time Subscriptions](#real-time-subscriptions)

---

## Overview

QuickNotes uses Supabase as its backend, which provides:
- **PostgreSQL Database**: Stores all notes, groups, and categories
- **RESTful API**: Auto-generated CRUD endpoints
- **Real-time Subscriptions**: Listen for changes in real-time
- **Row Level Security**: Data isolation per user

### Base URL
```
https://your-project-ref.supabase.co
```

### Required Headers
```
apikey: your-anon-key
Authorization: Bearer your-jwt-token
Content-Type: application/json
```

---

## Authentication

### Anonymous Authentication (Recommended for Shared User)

If your other application should access the same data as the mobile app, use the same anonymous user session.

```javascript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://your-project-ref.supabase.co',
  'your-anon-key'
);

// Sign in anonymously (creates new user if none exists)
const { data, error } = await supabase.auth.signInAnonymously();

if (data.user) {
  console.log('User ID:', data.user.id);
  // Store this user ID to share data between apps
}
```

### Sharing Data Between Applications

To share data between the mobile app and another application, you have two options:

#### Option 1: Share Anonymous User (Recommended)
Export the session from the mobile app and import it into your other app:

```javascript
// In mobile app: Get current session
const { data: { session } } = await supabase.auth.getSession();
// Share session.access_token and session.refresh_token securely

// In other app: Set the session
await supabase.auth.setSession({
  access_token: 'shared-access-token',
  refresh_token: 'shared-refresh-token'
});
```

#### Option 2: Use Service Role Key (Server-side only)
For server applications, use the service role key to bypass RLS:

```javascript
const supabase = createClient(
  'https://your-project-ref.supabase.co',
  'your-service-role-key' // NEVER expose this in client apps!
);

// Query any user's data
const { data } = await supabase
  .from('notes')
  .select('*')
  .eq('user_id', 'target-user-id');
```

---

## Database Schema

### Notes Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `title` | TEXT | Note title |
| `content` | TEXT | Note content/body |
| `category_id` | TEXT | Reference to category |
| `tags` | TEXT[] | Array of tag strings |
| `created_at` | TIMESTAMPTZ | Creation timestamp |
| `updated_at` | TIMESTAMPTZ | Last update timestamp |
| `is_pinned` | BOOLEAN | Whether note is pinned |
| `is_archived` | BOOLEAN | Whether note is archived |
| `is_completed` | BOOLEAN | Whether note is completed |
| `group_id` | UUID | Reference to group (nullable) |
| `user_id` | UUID | Owner user ID |
| `reminder` | JSONB | Reminder data (nullable) |

**Reminder JSON Structure:**
```json
{
  "id": "uuid",
  "scheduledAt": "2024-01-15T10:00:00Z",
  "notificationId": "expo-notification-id",
  "isRecurring": false,
  "recurringPattern": "daily|weekly|monthly|yearly"
}
```

### Categories Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | TEXT | Primary key (e.g., "cat_general") |
| `name` | TEXT | Category name |
| `color` | TEXT | Hex color code |
| `icon` | TEXT | Emoji or icon name |
| `order` | INTEGER | Display order |
| `is_default` | BOOLEAN | System default category |
| `user_id` | UUID | Owner (NULL for defaults) |

**Default Categories:**
- `cat_general` - General (📝)
- `cat_appointments` - Appointments (📅)
- `cat_birthdays` - Birthdays (🎂)
- `cat_reminders` - Reminders (⏰)
- `cat_meetings` - Meetings (👥)
- `cat_personal` - Personal (🔒)

### Groups Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | UUID | Primary key |
| `name` | TEXT | Group/folder name |
| `color` | TEXT | Hex color code |
| `icon` | TEXT | Emoji (nullable) |
| `order` | INTEGER | Display order |
| `is_default` | BOOLEAN | Default group flag |
| `user_id` | UUID | Owner user ID |

---

## API Endpoints

### Notes

#### List Notes
```http
GET /rest/v1/notes?user_id=eq.{user_id}&order=updated_at.desc
```

#### Get Single Note
```http
GET /rest/v1/notes?id=eq.{note_id}
```

#### Create Note
```http
POST /rest/v1/notes
Content-Type: application/json

{
  "title": "My Note",
  "content": "Note content here",
  "category_id": "cat_general",
  "tags": ["tag1", "tag2"],
  "is_pinned": false,
  "is_archived": false,
  "is_completed": false,
  "user_id": "your-user-id"
}
```

#### Update Note
```http
PATCH /rest/v1/notes?id=eq.{note_id}
Content-Type: application/json

{
  "title": "Updated Title",
  "content": "Updated content"
}
```

#### Delete Note
```http
DELETE /rest/v1/notes?id=eq.{note_id}
```

#### Search Notes
```http
GET /rest/v1/notes?or=(title.ilike.*search*,content.ilike.*search*)
```

#### Filter by Category
```http
GET /rest/v1/notes?category_id=eq.cat_personal
```

#### Filter by Group
```http
GET /rest/v1/notes?group_id=eq.{group_id}
```

#### Get Pinned Notes
```http
GET /rest/v1/notes?is_pinned=eq.true&is_archived=eq.false
```

### Groups

#### List Groups
```http
GET /rest/v1/groups?user_id=eq.{user_id}&order=order.asc
```

#### Create Group
```http
POST /rest/v1/groups
Content-Type: application/json

{
  "name": "Work",
  "color": "#6366f1",
  "icon": "💼",
  "user_id": "your-user-id"
}
```

### Categories

#### List Categories (including defaults)
```http
GET /rest/v1/categories?or=(user_id.is.null,user_id.eq.{user_id})&order=order.asc
```

---

## Code Examples

### JavaScript/TypeScript (Node.js or Browser)

```typescript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  'https://your-project-ref.supabase.co',
  'your-anon-key'
);

// Authenticate
await supabase.auth.signInAnonymously();

// Get all notes
const { data: notes, error } = await supabase
  .from('notes')
  .select('*')
  .eq('is_archived', false)
  .order('is_pinned', { ascending: false })
  .order('updated_at', { ascending: false });

// Create a note
const { data: newNote, error: createError } = await supabase
  .from('notes')
  .insert({
    title: 'New Note',
    content: 'Content here',
    category_id: 'cat_general',
    tags: [],
    user_id: (await supabase.auth.getUser()).data.user?.id,
  })
  .select()
  .single();

// Update a note
const { error: updateError } = await supabase
  .from('notes')
  .update({ title: 'Updated Title' })
  .eq('id', 'note-id');

// Delete a note
const { error: deleteError } = await supabase
  .from('notes')
  .delete()
  .eq('id', 'note-id');
```

### Python

```python
from supabase import create_client, Client

url = "https://your-project-ref.supabase.co"
key = "your-anon-key"
supabase: Client = create_client(url, key)

# Sign in anonymously
auth = supabase.auth.sign_in_anonymously()
user_id = auth.user.id

# Get all notes
notes = supabase.table('notes') \
    .select('*') \
    .eq('user_id', user_id) \
    .eq('is_archived', False) \
    .order('updated_at', desc=True) \
    .execute()

# Create a note
new_note = supabase.table('notes').insert({
    'title': 'Python Note',
    'content': 'Created from Python',
    'category_id': 'cat_general',
    'tags': [],
    'user_id': user_id
}).execute()

# Update a note
supabase.table('notes').update({
    'title': 'Updated from Python'
}).eq('id', note_id).execute()

# Delete a note
supabase.table('notes').delete().eq('id', note_id).execute()
```

### cURL

```bash
# Set variables
SUPABASE_URL="https://your-project-ref.supabase.co"
SUPABASE_KEY="your-anon-key"

# Get notes (requires JWT token from auth)
curl "$SUPABASE_URL/rest/v1/notes?is_archived=eq.false" \
  -H "apikey: $SUPABASE_KEY" \
  -H "Authorization: Bearer $JWT_TOKEN"

# Create note
curl -X POST "$SUPABASE_URL/rest/v1/notes" \
  -H "apikey: $SUPABASE_KEY" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "cURL Note",
    "content": "Created via cURL",
    "category_id": "cat_general",
    "tags": [],
    "user_id": "your-user-id"
  }'
```

---

## Real-time Subscriptions

Listen for changes to notes in real-time:

```typescript
const channel = supabase
  .channel('notes-changes')
  .on(
    'postgres_changes',
    {
      event: '*', // INSERT, UPDATE, DELETE
      schema: 'public',
      table: 'notes',
      filter: `user_id=eq.${userId}`,
    },
    (payload) => {
      console.log('Change received:', payload);

      switch (payload.eventType) {
        case 'INSERT':
          console.log('New note:', payload.new);
          break;
        case 'UPDATE':
          console.log('Updated note:', payload.new);
          break;
        case 'DELETE':
          console.log('Deleted note:', payload.old);
          break;
      }
    }
  )
  .subscribe();

// Unsubscribe when done
channel.unsubscribe();
```

---

## Error Handling

All API calls may return errors. Always check for errors:

```typescript
const { data, error } = await supabase.from('notes').select('*');

if (error) {
  console.error('Error:', error.message);
  // Handle error appropriately
  return;
}

// Use data safely
console.log('Notes:', data);
```

Common error codes:
- `401`: Unauthorized - Invalid or missing auth token
- `403`: Forbidden - RLS policy violation
- `404`: Not found - Resource doesn't exist
- `409`: Conflict - Duplicate key violation
- `422`: Unprocessable - Invalid data format

---

## Rate Limits

Supabase has rate limits depending on your plan:
- **Free tier**: 500 requests per day
- **Pro tier**: 10,000 requests per day

For high-volume applications, consider:
- Implementing caching
- Batching requests
- Using real-time subscriptions instead of polling

---

## Security Considerations

1. **Never expose service role key** in client applications
2. **Use RLS policies** to isolate user data
3. **Validate user_id** matches authenticated user on all operations
4. **Sanitize inputs** before inserting into database
5. **Use HTTPS** for all API calls

---

## Support

- Supabase Documentation: https://supabase.com/docs
- Supabase Discord: https://discord.supabase.com
- QuickNotes Issues: Create an issue in the repository
