# Database Seeding Guide

## Overview

The `20250130000002_complete_database_setup_with_dummy_data.sql` migration creates the complete database structure but does not insert dummy data automatically because:

1. **User profiles require auth.users** - Profiles reference the Supabase Auth users table, which must be created through the authentication system
2. **Foreign key constraints** - Tasks, files, comments, and reviews all reference profiles that must exist first

## Quick Start

### Option 1: Use the Application Seed Function (Recommended)

The application already has a seed function at `src/lib/mockData.ts`. 

**Steps:**
1. Run the main migration: `20250130000002_complete_database_setup_with_dummy_data.sql`
2. Create users through your application's signup or through Supabase Dashboard
3. Use the seed function in your application (if available) or create an admin panel endpoint

### Option 2: Manual Seeding via SQL

**Steps:**
1. Create at least one admin user through **Supabase Dashboard > Authentication > Users**
2. Copy the user ID from the user details
3. Open `supabase/migrations/seed_dummy_data.sql`
4. Replace `<YOUR-ADMIN-USER-ID>` with your actual admin user ID
5. Run the SQL script in Supabase SQL Editor

## Creating Test Users

### Through Supabase Dashboard:
1. Go to **Dashboard > Authentication > Users**
2. Click **"Add user"**
3. Fill in:
   - Email (e.g., `admin@gasagency.com`)
   - Password
   - User metadata: `{"full_name": "John Admin"}`
4. After creating the user, note the **User UID**
5. Set the role manually in SQL Editor:
   ```sql
   -- Update the profile
   UPDATE public.profiles SET full_name = 'John Admin' WHERE id = '<USER-ID>';
   
   -- Set admin role
   INSERT INTO public.user_roles (user_id, role) 
   VALUES ('<USER-ID>', 'admin')
   ON CONFLICT (user_id, role) DO NOTHING;
   ```

### Through Application:
- Use the registration page to create users
- Use the admin panel's "Create User" modal to invite users
- Users created through the app will automatically get profiles and roles

## Populating Dummy Data

Once you have at least one admin user, you can add dummy data:

### Basic Seeding (Available now):
Run `seed_dummy_data.sql` after updating the admin user ID. This will create:
- 6 tasks (unassigned, for testing task creation)
- 2 pending user invitations

### Complete Seeding (After creating employees):

To populate with realistic data including files, comments, and reviews:

1. Create employee users through your app
2. Get their user IDs from the dashboard
3. Edit `seed_dummy_data.sql` to add:
   - Assign tasks to employee users (replace NULL in `assigned_to`)
   - Add task files
   - Add comments
   - Add reviews

### Example Adding Complete Data:

```sql
-- After getting employee user IDs, update tasks
UPDATE public.tasks 
SET assigned_to = '<EMPLOYEE-USER-ID>' 
WHERE id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

-- Then add task files
INSERT INTO public.task_files (id, task_id, uploaded_by, file_name, file_path, file_size, mime_type, created_at) VALUES
('file-aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '<EMPLOYEE-USER-ID>', 'customer_satisfaction_analysis.xlsx', 'mock/files/customer_satisfaction_analysis.xlsx', 1024000, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', NOW() - INTERVAL '2 days');

-- Add comments
INSERT INTO public.task_comments (id, task_id, user_id, comment, created_at) VALUES
('comment-aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '<EMPLOYEE-USER-ID>', 'Completed the analysis. Found that customer satisfaction has improved by 15% compared to last quarter.', NOW() - INTERVAL '1 day');

-- Add reviews (admin reviews)
INSERT INTO public.task_reviews (id, task_id, reviewer_id, status, feedback, created_at) VALUES
('review-aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '<YOUR-ADMIN-USER-ID>', 'under_review', 'Good analysis. Please add more details.', NOW() - INTERVAL '1 day');
```

## Available Mock Data Scripts

### Main Migration
- **File**: `20250130000002_complete_database_setup_with_dummy_data.sql`
- **Purpose**: Sets up the complete database schema
- **Runs automatically**: Yes, when you push migrations

### Seed Script
- **File**: `seed_dummy_data.sql`
- **Purpose**: Inserts dummy data for testing
- **Runs automatically**: No, run manually after creating users
- **Requirements**: At least one admin user must exist

## Troubleshooting

### Foreign Key Constraint Errors
If you see errors like:
```
ERROR: insert or update on table "profiles" violates foreign key constraint "profiles_id_fkey"
```

**Solution**: Create users in auth.users first through Supabase Dashboard or your application.

### No Data Showing
If you run the seed script but don't see data:

1. Check that you replaced `<YOUR-ADMIN-USER-ID>` with an actual user ID
2. Verify the user ID exists in auth.users table
3. Check that the user has a profile (created automatically)
4. Ensure the user has the admin role

### Users Created But Not Showing in App
1. Check that the profile was created (should be automatic)
2. Verify the user_roles entry exists
3. Check RLS policies allow the user to see the data
4. Verify the user is logged in with the correct account

## Next Steps

After seeding:
1. Login to your application with your admin user
2. Create more users through the admin panel
3. Assign tasks to employees
4. Test the complete workflow

For more information, see the main application README.
