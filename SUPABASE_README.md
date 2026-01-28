# TaskMaster Pro - Supabase Integration

## Overview
This folder contains the complete Supabase database schema and configuration for migrating TaskMaster Pro from localStorage to a cloud-based PostgreSQL database.

## Files Included

1. **supabase_schema.sql** - Complete database schema with:
   - All necessary tables (profiles, shifts, tasks, goals, etc.)
   - Custom enum types
   - Row Level Security (RLS) policies
   - Indexes for performance
   - Triggers for automatic timestamp updates
   - Initial admin user setup

2. **supabase_config.ts** - Configuration file with your Supabase credentials

## Setup Instructions

### 1. Apply Database Schema
1. Go to your Supabase dashboard: https://app.supabase.com/project/bohpqbpfumrjrersvnsw
2. Navigate to **SQL Editor**
3. Copy the entire content of `supabase_schema.sql`
4. Paste it into the SQL editor and click **Run**

### 2. Get Service Role Key
1. In your Supabase dashboard, go to **Settings** → **API**
2. Copy the **service_role key** (starts with `eyJhb...`)
3. Update `supabase_config.ts` with this key

### 3. Environment Variables (Recommended)
Create a `.env` file in your project root:
```env
REACT_APP_SUPABASE_URL=https://bohpqbpfumrjrersvnsw.supabase.co
REACT_APP_SUPABASE_ANON_KEY=sb_publishable_lUcLtEROjJVi6WG3qYiWkg_4o1POLze
```

### 4. Install Supabase Client
```bash
npm install @supabase/supabase-js
```

## Database Structure

### Tables Created:
- **profiles** - User information (extends auth.users)
- **shifts** - Work shift patterns
- **tasks** - Assigned tasks
- **responsibilities** - Shared responsibilities
- **goals** - Personal and team goals
- **goal_steps** - Individual steps within goals
- **documents** - Study materials and documents
- **user_stats** - User statistics and progress
- **quiz_questions** - Questions for document quizzes

### Key Features:
- ✅ Row Level Security (RLS) for data protection
- ✅ Automatic user profile creation on signup
- ✅ Timestamp tracking for all records
- ✅ Proper foreign key relationships
- ✅ Performance indexes
- ✅ Enum validation for data integrity

## Default Admin User
After applying the schema, you can log in with:
- **Email**: admin@taskmaster.pro
- **Password**: (set this in Supabase Auth dashboard)

## Migration Notes
The schema maintains compatibility with your existing TypeScript interfaces while adding:
- Proper UUID primary keys
- Timestamp fields for audit trails
- Enhanced security through RLS
- Better data relationships

## Next Steps
1. Apply the schema to your Supabase project
2. Set up authentication in your React app
3. Replace localStorage calls with Supabase client calls
4. Test all CRUD operations
5. Deploy and enjoy your cloud-powered TaskMaster Pro!

## Support
For any issues with the schema or integration, refer to the Supabase documentation or create an issue in your project repository.