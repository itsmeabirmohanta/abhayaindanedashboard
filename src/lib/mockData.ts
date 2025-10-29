// Mock data for testing the dashboard
import { supabase } from "@/integrations/supabase/client";
import { TaskStatus } from "@/lib/config";

export const mockUsers = [
  {
    id: "admin-1",
    full_name: "John Admin",
    email: "admin@abhayaindane.co.in",
    role: "admin",
    is_active: true,
  },
  {
    id: "emp-1",
    full_name: "Alice Johnson",
    email: "alice@abhayaindane.co.in",
    role: "employee",
    is_active: true,
  },
  {
    id: "emp-2",
    full_name: "Bob Smith",
    email: "bob@abhayaindane.co.in",
    role: "employee",
    is_active: true,
  },
  {
    id: "emp-3",
    full_name: "Carol Davis",
    email: "carol@abhayaindane.co.in",
    role: "employee",
    is_active: true,
  },
  {
    id: "emp-4",
    full_name: "David Wilson",
    email: "david@abhayaindane.co.in",
    role: "employee",
    is_active: false,
  },
];

export const mockTasks = [
  {
    id: "task-1",
    title: "Gas Station Safety Inspection",
    description: "Conduct comprehensive safety inspection of Station #001 including equipment checks, safety protocols review, and compliance verification.",
    status: "pending" as TaskStatus,
    assigned_to: "emp-1",
    created_by: "admin-1",
    due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days from now
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), // 2 days ago
  },
  {
    id: "task-2",
    title: "Monthly Inventory Report",
    description: "Prepare detailed inventory report for all gas stations including fuel levels, equipment status, and maintenance schedules.",
    status: "in_progress" as TaskStatus,
    assigned_to: "emp-2",
    created_by: "admin-1",
    due_date: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days from now
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
  },
  {
    id: "task-3",
    title: "Customer Satisfaction Survey Analysis",
    description: "Analyze customer feedback from recent surveys and prepare recommendations for service improvements.",
    status: "submitted" as TaskStatus,
    assigned_to: "emp-3",
    created_by: "admin-1",
    due_date: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // 1 day ago
    created_at: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(), // 10 days ago
  },
  {
    id: "task-4",
    title: "Equipment Maintenance Schedule",
    description: "Create quarterly maintenance schedule for all gas station equipment including pumps, tanks, and safety systems.",
    status: "under_review" as TaskStatus,
    assigned_to: "emp-1",
    created_by: "admin-1",
    due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(), // 14 days from now
    created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days ago
  },
  {
    id: "task-5",
    title: "Environmental Compliance Check",
    description: "Verify compliance with environmental regulations including spill prevention measures and waste disposal procedures.",
    status: "approved" as TaskStatus,
    assigned_to: "emp-2",
    created_by: "admin-1",
    due_date: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), // 5 days ago
    created_at: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString(), // 15 days ago
  },
  {
    id: "task-6",
    title: "Staff Training Program Development",
    description: "Develop comprehensive training program for new staff members covering safety procedures, customer service, and equipment operation.",
    status: "rejected" as TaskStatus,
    assigned_to: "emp-3",
    created_by: "admin-1",
    due_date: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(), // 21 days from now
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), // 3 days ago
  },
];

export const mockTaskFiles = [
  {
    id: "file-1",
    task_id: "task-3",
    uploaded_by: "emp-3",
    file_name: "customer_satisfaction_analysis.xlsx",
    file_size: 1024000, // 1MB
    mime_type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "file-2",
    task_id: "task-3",
    uploaded_by: "emp-3",
    file_name: "survey_responses.pdf",
    file_size: 2048000, // 2MB
    mime_type: "application/pdf",
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "file-3",
    task_id: "task-4",
    uploaded_by: "emp-1",
    file_name: "maintenance_schedule.docx",
    file_size: 512000, // 512KB
    mime_type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export const mockComments = [
  {
    id: "comment-1",
    task_id: "task-3",
    user_id: "emp-3",
    comment: "Completed the analysis. Found that customer satisfaction has improved by 15% compared to last quarter. Key areas for improvement identified in the report.",
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "comment-2",
    task_id: "task-4",
    user_id: "emp-1",
    comment: "Working on the maintenance schedule. Need to coordinate with equipment suppliers for accurate maintenance intervals.",
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "comment-3",
    task_id: "task-4",
    user_id: "admin-1",
    comment: "Please ensure all safety-critical equipment is included in the schedule with appropriate frequency.",
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

export const mockReviews = [
  {
    id: "review-1",
    task_id: "task-3",
    reviewer_id: "admin-1",
    status: "under_review" as TaskStatus,
    feedback: "Good analysis. Please add more details about the specific improvement recommendations.",
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "review-2",
    task_id: "task-5",
    reviewer_id: "admin-1",
    status: "approved" as TaskStatus,
    feedback: "Excellent work. All compliance requirements met. Documented thoroughly.",
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "review-3",
    task_id: "task-6",
    reviewer_id: "admin-1",
    status: "rejected" as TaskStatus,
    feedback: "Training program needs more focus on safety protocols. Please revise and resubmit.",
    created_at: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
  },
];

// Function to seed the database with mock data
export const seedMockData = async () => {
  try {
    console.log("Seeding mock data...");

    // Note: In a real application, you would need admin privileges to create users
    // For demo purposes, we'll assume the users already exist in the auth system
    // and we'll just create the profiles and roles

    // Create profiles (assuming auth users exist)
    for (const user of mockUsers) {
      const { error: profileError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          full_name: user.full_name,
          email: user.email,
          is_active: user.is_active,
        });

      if (profileError) {
        console.error("Error creating profile:", profileError);
      }

      // Create user roles
      const { error: roleError } = await supabase
        .from("user_roles")
        .upsert({
          user_id: user.id,
          role: user.role,
        });

      if (roleError) {
        console.error("Error creating role:", roleError);
      }
    }

    // Create tasks
    for (const task of mockTasks) {
      const { error: taskError } = await supabase
        .from("tasks")
        .upsert({
          id: task.id,
          title: task.title,
          description: task.description,
          status: task.status,
          assigned_to: task.assigned_to,
          created_by: task.created_by,
          due_date: task.due_date,
          created_at: task.created_at,
        });

      if (taskError) {
        console.error("Error creating task:", taskError);
      }
    }

    // Create task files
    for (const file of mockTaskFiles) {
      const { error: fileError } = await supabase
        .from("task_files")
        .upsert({
          id: file.id,
          task_id: file.task_id,
          uploaded_by: file.uploaded_by,
          file_name: file.file_name,
          file_path: `mock/${file.task_id}/${file.file_name}`,
          file_size: file.file_size,
          mime_type: file.mime_type,
          created_at: file.created_at,
        });

      if (fileError) {
        console.error("Error creating task file:", fileError);
      }
    }

    // Create comments
    for (const comment of mockComments) {
      const { error: commentError } = await supabase
        .from("task_comments")
        .upsert({
          id: comment.id,
          task_id: comment.task_id,
          user_id: comment.user_id,
          comment: comment.comment,
          created_at: comment.created_at,
        });

      if (commentError) {
        console.error("Error creating comment:", commentError);
      }
    }

    // Create reviews
    for (const review of mockReviews) {
      const { error: reviewError } = await supabase
        .from("task_reviews")
        .upsert({
          id: review.id,
          task_id: review.task_id,
          reviewer_id: review.reviewer_id,
          status: review.status,
          feedback: review.feedback,
          created_at: review.created_at,
        });

      if (reviewError) {
        console.error("Error creating review:", reviewError);
      }
    }

    console.log("Mock data seeded successfully!");
  } catch (error) {
    console.error("Error seeding mock data:", error);
  }
};

// Function to clear all mock data
export const clearMockData = async () => {
  try {
    console.log("Clearing mock data...");

    // Delete in reverse order to respect foreign key constraints
    await supabase.from("task_reviews").delete().in("id", mockReviews.map(r => r.id));
    await supabase.from("task_comments").delete().in("id", mockComments.map(c => c.id));
    await supabase.from("task_files").delete().in("id", mockTaskFiles.map(f => f.id));
    await supabase.from("tasks").delete().in("id", mockTasks.map(t => t.id));
    await supabase.from("user_roles").delete().in("user_id", mockUsers.map(u => u.id));
    await supabase.from("profiles").delete().in("id", mockUsers.map(u => u.id));

    console.log("Mock data cleared successfully!");
  } catch (error) {
    console.error("Error clearing mock data:", error);
  }
};
