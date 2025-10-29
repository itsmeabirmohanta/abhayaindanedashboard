-- Seed Dummy Data for Dashboard
-- Run this AFTER creating users through the Supabase Dashboard or API
-- This script assumes you have at least 1 admin user created

-- ==============================================
-- HOW TO USE THIS SCRIPT:
-- ==============================================
-- 1. Create at least one admin user through Supabase Dashboard > Authentication > Users
-- 2. Copy the user ID from the Dashboard
-- 3. Replace <YOUR-ADMIN-USER-ID> below with the actual ID
-- 4. Run this SQL script
-- 
-- If you want to create more users, use the CreateUserModal in your app
-- or create them manually through the Supabase Dashboard

-- ==============================================
-- STEP 1: Get your admin user ID
-- ==============================================
-- Replace <YOUR-ADMIN-USER-ID> with your actual admin user ID
-- You can find this in Supabase Dashboard > Authentication > Users

-- ==============================================
-- STEP 2: Run the following commands
-- ==============================================

-- First, let's clear any existing dummy data to avoid conflicts
DELETE FROM public.audit_logs WHERE details::text LIKE '%migration%';
DELETE FROM public.task_reviews;
DELETE FROM public.task_comments;
DELETE FROM public.task_files;
DELETE FROM public.tasks;
DELETE FROM public.pending_users;

-- ==============================================
-- DUMMY DATA
-- ==============================================
-- Replace <YOUR-ADMIN-USER-ID> with your actual admin user ID before running

-- Insert dummy tasks
-- NOTE: Replace <YOUR-ADMIN-USER-ID> with your actual admin user ID
INSERT INTO public.tasks (id, title, description, status, assigned_to, created_by, due_date, created_at) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Gas Station Safety Inspection', 'Conduct comprehensive safety inspection of Station #001 including equipment checks, safety protocols review, and compliance verification.', 'pending', NULL, '<YOUR-ADMIN-USER-ID>', NOW() + INTERVAL '7 days', NOW() - INTERVAL '2 days'),
('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Monthly Inventory Report', 'Prepare detailed inventory report for all gas stations including fuel levels, equipment status, and maintenance schedules.', 'in_progress', NULL, '<YOUR-ADMIN-USER-ID>', NOW() + INTERVAL '3 days', NOW() - INTERVAL '5 days'),
('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Customer Satisfaction Survey Analysis', 'Analyze customer feedback from recent surveys and prepare recommendations for service improvements.', 'submitted', NULL, '<YOUR-ADMIN-USER-ID>', NOW() - INTERVAL '1 day', NOW() - INTERVAL '10 days'),
('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Equipment Maintenance Schedule', 'Create quarterly maintenance schedule for all gas station equipment including pumps, tanks, and safety systems.', 'under_review', NULL, '<YOUR-ADMIN-USER-ID>', NOW() + INTERVAL '14 days', NOW() - INTERVAL '7 days'),
('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Environmental Compliance Check', 'Verify compliance with environmental regulations including spill prevention measures and waste disposal procedures.', 'approved', NULL, '<YOUR-ADMIN-USER-ID>', NOW() - INTERVAL '5 days', NOW() - INTERVAL '15 days'),
('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Staff Training Program Development', 'Develop comprehensive training program for new staff members covering safety procedures, customer service, and equipment operation.', 'rejected', NULL, '<YOUR-ADMIN-USER-ID>', NOW() + INTERVAL '21 days', NOW() - INTERVAL '3 days');

-- Insert dummy pending users (can be used for testing invitations)
INSERT INTO public.pending_users (id, email, full_name, role, created_at, expires_at) VALUES
('pending-aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'newuser1@gasagency.com', 'New User One', 'employee', NOW() - INTERVAL '2 days', NOW() + INTERVAL '5 days'),
('pending-bbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'newuser2@gasagency.com', 'New User Two', 'employee', NOW() - INTERVAL '1 day', NOW() + INTERVAL '6 days');

-- ==============================================
-- INSTRUCTIONS FOR ADDING MORE COMPLETE DUMMY DATA
-- ==============================================
-- 
-- To add fully complete dummy data with relationships:
-- 1. Create users through your app or Supabase Dashboard
-- 2. Get their user IDs
-- 3. Update the tasks above to use real user IDs:
--    - Set assigned_to and created_by to actual user IDs
-- 4. Then add related data:
--
-- Example (after creating employee users with IDs):
-- 
-- INSERT INTO public.task_files (id, task_id, uploaded_by, file_name, file_path, file_size, mime_type, created_at) VALUES
-- ('file-aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '<EMPLOYEE-USER-ID>', 'customer_satisfaction_analysis.xlsx', 'mock/cccccccc-cccc-cccc-cccc-cccccccccccc/customer_satisfaction_analysis.xlsx', 1024000, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', NOW() - INTERVAL '2 days');
--
-- INSERT INTO public.task_comments (id, task_id, user_id, comment, created_at) VALUES
-- ('comment-aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '<EMPLOYEE-USER-ID>', 'Completed the analysis. Found that customer satisfaction has improved by 15% compared to last quarter.', NOW() - INTERVAL '1 day');
--
-- INSERT INTO public.task_reviews (id, task_id, reviewer_id, status, feedback, created_at) VALUES
-- ('review-aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '<YOUR-ADMIN-USER-ID>', 'under_review', 'Good analysis. Please add more details about the specific improvement recommendations.', NOW() - INTERVAL '1 day');
--
-- INSERT INTO public.audit_logs (id, user_id, action, entity_type, entity_id, details, created_at) VALUES
-- ('audit-aaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '<YOUR-ADMIN-USER-ID>', 'CREATE', 'task', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '{"title": "Gas Station Safety Inspection"}', NOW() - INTERVAL '2 days');
