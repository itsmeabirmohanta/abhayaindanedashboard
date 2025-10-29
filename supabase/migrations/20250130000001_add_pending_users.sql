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

-- Create trigger for pending user signup
CREATE TRIGGER on_pending_user_signup
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_pending_user_signup();
