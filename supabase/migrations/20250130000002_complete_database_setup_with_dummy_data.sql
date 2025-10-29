-- Complete Database Setup with Dummy Data
-- This migration consolidates all previous migrations and adds comprehensive dummy data

-- ==============================================
-- ENUMS AND TYPES
-- ==============================================

-- Create enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'employee');

-- Create task status enum
CREATE TYPE public.task_status AS ENUM ('pending', 'in_progress', 'submitted', 'under_review', 'approved', 'rejected');

-- ==============================================
-- CORE TABLES
-- ==============================================

-- Create user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar_url TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create tasks table
CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status task_status DEFAULT 'pending',
  due_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- Create task_files table
CREATE TABLE public.task_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  mime_type TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.task_files ENABLE ROW LEVEL SECURITY;

-- Create task_comments table
CREATE TABLE public.task_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.task_comments ENABLE ROW LEVEL SECURITY;

-- Create task_reviews table
CREATE TABLE public.task_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
  reviewer_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  status task_status NOT NULL,
  feedback TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.task_reviews ENABLE ROW LEVEL SECURITY;

-- Create audit_logs table
CREATE TABLE public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Create pending_users table for admin-created user invitations
CREATE TABLE public.pending_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role app_role NOT NULL,
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days')
);

ALTER TABLE public.pending_users ENABLE ROW LEVEL SECURITY;

-- ==============================================
-- FUNCTIONS
-- ==============================================

-- Create security definer function to check roles
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- Create function to handle new user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User'),
    NEW.email
  );
  
  -- Default role is employee
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'employee');
  
  RETURN NEW;
END;
$$;

-- Function to handle user signup from pending invitation
CREATE OR REPLACE FUNCTION public.handle_pending_user_signup()
RETURNS TRIGGER
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  pending_user_record RECORD;
BEGIN
  -- Check if this email exists in pending_users
  SELECT * INTO pending_user_record
  FROM public.pending_users
  WHERE email = NEW.email
  AND expires_at > NOW();
  
  IF FOUND THEN
    -- Update the profile with the pending user data
    UPDATE public.profiles
    SET full_name = pending_user_record.full_name,
        is_active = true
    WHERE id = NEW.id;
    
    -- Update the user role
    UPDATE public.user_roles
    SET role = pending_user_record.role
    WHERE user_id = NEW.id;
    
    -- Delete the pending user record
    DELETE FROM public.pending_users
    WHERE id = pending_user_record.id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE PLPGSQL
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ==============================================
-- TRIGGERS
-- ==============================================

-- Create trigger for new user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Create trigger for pending user signup
CREATE TRIGGER on_pending_user_signup
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_pending_user_signup();

-- Create triggers for updated_at columns
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at
  BEFORE UPDATE ON public.tasks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ==============================================
-- ROW LEVEL SECURITY POLICIES
-- ==============================================

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert roles"
  ON public.user_roles FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update roles"
  ON public.user_roles FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete roles"
  ON public.user_roles FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for profiles
CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Admins can update all profiles"
  ON public.profiles FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert profiles"
  ON public.profiles FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete profiles"
  ON public.profiles FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for tasks
CREATE POLICY "Employees can view their assigned tasks"
  ON public.tasks FOR SELECT
  USING (auth.uid() = assigned_to OR auth.uid() = created_by);

CREATE POLICY "Admins can view all tasks"
  ON public.tasks FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert tasks"
  ON public.tasks FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update tasks"
  ON public.tasks FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Employees can update their own tasks"
  ON public.tasks FOR UPDATE
  USING (auth.uid() = assigned_to);

CREATE POLICY "Admins can delete tasks"
  ON public.tasks FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for task_files
CREATE POLICY "Users can view files for their tasks"
  ON public.task_files FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks
      WHERE tasks.id = task_files.task_id
      AND (tasks.assigned_to = auth.uid() OR tasks.created_by = auth.uid())
    ) OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Users can upload files to their tasks"
  ON public.task_files FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tasks
      WHERE tasks.id = task_files.task_id
      AND tasks.assigned_to = auth.uid()
    ) AND auth.uid() = uploaded_by
  );

CREATE POLICY "Admins can insert task files"
  ON public.task_files FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- RLS Policies for task_comments
CREATE POLICY "Users can view comments on their tasks"
  ON public.task_comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks
      WHERE tasks.id = task_comments.task_id
      AND (tasks.assigned_to = auth.uid() OR tasks.created_by = auth.uid())
    ) OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Users can add comments to their tasks"
  ON public.task_comments FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.tasks
      WHERE tasks.id = task_comments.task_id
      AND (tasks.assigned_to = auth.uid() OR tasks.created_by = auth.uid())
    ) AND auth.uid() = user_id
  );

-- RLS Policies for task_reviews
CREATE POLICY "Users can view reviews for their tasks"
  ON public.task_reviews FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.tasks
      WHERE tasks.id = task_reviews.task_id
      AND (tasks.assigned_to = auth.uid() OR tasks.created_by = auth.uid())
    ) OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Admins can insert task reviews"
  ON public.task_reviews FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND auth.uid() = reviewer_id);

-- RLS Policies for audit_logs
CREATE POLICY "Admins can view all audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "System can insert audit logs"
  ON public.audit_logs FOR INSERT
  WITH CHECK (true);

-- RLS Policies for pending_users
CREATE POLICY "Admins can view all pending users"
  ON public.pending_users FOR SELECT
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can insert pending users"
  ON public.pending_users FOR INSERT
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update pending users"
  ON public.pending_users FOR UPDATE
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete pending users"
  ON public.pending_users FOR DELETE
  USING (public.has_role(auth.uid(), 'admin'));

-- ==============================================
-- STORAGE SETUP
-- ==============================================

-- Create storage bucket for task files
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES ('task-files', 'task-files', false, 5242880);

-- Storage policies for task files
CREATE POLICY "Users can upload files to their tasks"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'task-files' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view their task files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'task-files' AND
    (auth.uid()::text = (storage.foldername(name))[1] OR public.has_role(auth.uid(), 'admin'))
  );

CREATE POLICY "Admins can view all task files"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'task-files' AND public.has_role(auth.uid(), 'admin'));

-- ==============================================
-- DUMMY DATA INSERTION
-- ==============================================

-- NOTE: User profiles and roles cannot be inserted directly here because they require
-- corresponding entries in auth.users which must be created through Supabase Auth API.
-- 
-- To use dummy data:
-- 1. First, create users through the Supabase Dashboard Auth section or your application
-- 2. Then run the seed script provided in src/lib/mockData.ts or use the SQL script below
--
-- Example SQL to manually create test users (run this AFTER creating auth.users in Dashboard):
-- 
-- INSERT INTO public.profiles (id, full_name, email, is_active, created_at) VALUES
-- ('<user-id-from-auth>', 'John Admin', 'admin@gasagency.com', true, NOW() - INTERVAL '30 days');
-- INSERT INTO public.user_roles (user_id, role) VALUES ('<user-id-from-auth>', 'admin');

-- NOTE: The following tables reference profiles/tasks which require existing users.
-- Dummy data for tasks, task_files, task_comments, task_reviews, audit_logs, and pending_users
-- will only work AFTER you have created actual users in auth.users.

-- To populate with dummy data after creating users, see the seed script instructions below.

-- ==============================================
-- COMPLETION MESSAGE
-- ==============================================

-- Log completion
INSERT INTO public.audit_logs (user_id, action, entity_type, details, created_at) VALUES
(NULL, 'MIGRATION_COMPLETE', 'system', '{"migration": "20250130000002_complete_database_setup_with_dummy_data", "status": "success", "tables_created": 8, "note": "Run seed_dummy_data.sql after creating users"}', NOW());

-- ==============================================
-- NEXT STEPS
-- ==============================================
-- 
-- 1. Create at least one admin user through Supabase Dashboard > Authentication > Users
-- 2. Copy the user ID from the Dashboard
-- 3. Run the seed_dummy_data.sql script and replace <YOUR-ADMIN-USER-ID> with your actual ID
-- 4. Or use the mockData.ts seed function after creating users through your application
--
-- For more complete dummy data:
-- - Create multiple users (employees) through your app or Supabase Dashboard
-- - Update the seed_dummy_data.sql script with their user IDs
-- - Add task_files, task_comments, task_reviews, and audit_logs as needed
