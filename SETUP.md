# Abhaya Indane Dashboard - Setup Guide

## Environment Setup

To get the dashboard working properly, you need to set up your Supabase environment variables:

1. Create a `.env` file in the root directory
2. Add your Supabase credentials:

```
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key_here
```

## Database Setup

The database schema is already set up in `supabase/migrations/`. Make sure to:

1. Run the migration in your Supabase project
2. Set up Row Level Security policies
3. Create the storage bucket for file uploads

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Set up your environment variables (see above)

3. Start the development server:
   ```bash
   npm run dev
   ```

4. Use the Mock Data Manager in the Admin Dashboard to populate sample data

## Features

### Admin Dashboard
- ✅ User Management (create, edit, deactivate users)
- ✅ Task Management (create, assign, review tasks)
- ✅ File Review System (approve/reject submissions)
- ✅ Analytics Dashboard (charts and reports)
- ✅ Mock Data Management (for testing)

### Employee Dashboard
- ✅ Task Viewing (assigned tasks)
- ✅ File Upload (5MB limit with validation)
- ✅ Task Status Management
- ✅ Comments System
- ✅ Submission History

## Troubleshooting

### Common Issues:

1. **Supabase Connection Errors**: Make sure your environment variables are set correctly
2. **File Upload Issues**: Ensure the storage bucket is created and policies are set
3. **Authentication Issues**: Check that RLS policies are properly configured
4. **Chart Not Loading**: Make sure Recharts is installed (`npm install recharts`)

### Mock Data

Use the Mock Data Manager in the Admin Dashboard to:
- Seed the database with sample users, tasks, and files
- Clear all mock data for testing
- Test the complete workflow

## File Structure

```
src/
├── components/          # Reusable UI components
├── pages/              # Page components
│   ├── admin/          # Admin-specific pages
│   └── employee/       # Employee-specific pages
├── contexts/           # React contexts (Auth)
├── lib/               # Utilities and configuration
└── integrations/      # External service integrations
```
