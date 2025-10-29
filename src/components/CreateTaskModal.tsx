import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TaskStatus } from "@/lib/config";

interface User {
  id: string;
  full_name: string;
  email: string;
}

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  due_date: string | null;
  assigned_to: string | null;
}

interface CreateTaskModalProps {
  onTaskCreated: () => void;
  editingTask?: Task | null;
}

const CreateTaskModal = ({ onTaskCreated, editingTask }: CreateTaskModalProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    assigned_to: "",
    due_date: "",
    status: "pending" as TaskStatus,
  });
  const [error, setError] = useState<string | null>(null);

  // Reset form when modal closes
  const resetForm = () => {
    setFormData({
      title: "",
      description: "",
      assigned_to: "",
      due_date: "",
      status: "pending",
    });
    setError(null);
  };

  // Update form data when editing task changes
  useEffect(() => {
    if (editingTask) {
      try {
        setFormData({
          title: editingTask.title || "",
          description: editingTask.description || "",
          assigned_to: editingTask.assigned_to || "",
          due_date: editingTask.due_date ? new Date(editingTask.due_date).toISOString().slice(0, 16) : "",
          status: editingTask.status || "pending",
        });
        setOpen(true);
      } catch (err) {
        console.error("Error setting form data:", err);
        setError("Failed to load task data");
      }
    }
    // Note: Form reset is handled in handleOpenChange when modal closes
  }, [editingTask]);

  useEffect(() => {
    if (open) {
      fetchUsers();
    }
  }, [open]);

  const handleOpenChange = (isOpen: boolean) => {
    try {
      setOpen(isOpen);
      if (!isOpen) {
        if (!editingTask) {
          resetForm();
        } else {
          // If editing and closing, reset editingTask by calling onTaskCreated
          onTaskCreated();
        }
      }
    } catch (err) {
      console.error("Error handling modal open change:", err);
      setError("Failed to update modal state");
    }
  };

  const fetchUsers = async () => {
    if (usersLoading) return; // Prevent duplicate calls
    
    setUsersLoading(true);
    setError(null);
    try {
      // Check if supabase is properly initialized
      if (!supabase) {
        throw new Error("Database connection not available");
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, email")
        .eq("is_active", true)
        .order("full_name");

      if (error) {
        console.error("Supabase error fetching users:", error);
        throw error;
      }
      
      if (data && Array.isArray(data)) {
        setUsers(data);
      } else {
        setUsers([]);
        console.warn("Unexpected users data format, received:", typeof data);
      }
    } catch (error: any) {
      console.error("Error fetching users:", error);
      const errorMessage = error?.message || "Failed to load users. Please try again.";
      
      // Don't show toast if it's a connection issue to avoid spam
      if (!errorMessage.includes("connection") && !errorMessage.includes("not available")) {
        toast.error(errorMessage);
      }
      
      setUsers([]); // Set empty array on error to prevent crashes
      setError("Unable to load users. You can still create the task without assigning it.");
    } finally {
      setUsersLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate required fields
    if (!formData.title.trim()) {
      toast.error("Task title is required");
      return;
    }

    // Validate title length
    if (formData.title.length > 255) {
      toast.error("Task title must be less than 255 characters");
      return;
    }

    // Validate due date if provided
    if (formData.due_date) {
      const dueDate = new Date(formData.due_date);
      const now = new Date();
      if (dueDate < now && !editingTask) {
        toast.error("Due date cannot be in the past");
        return;
      }
    }

    setLoading(true);

    try {
      if (editingTask) {
        // Update existing task
        if (!editingTask.id) {
          throw new Error("Invalid task ID");
        }

        const taskData = {
          title: formData.title.trim(),
          description: formData.description?.trim() || null,
          assigned_to: formData.assigned_to && formData.assigned_to !== "unassigned" ? formData.assigned_to : null,
          status: formData.status,
          due_date: formData.due_date ? new Date(formData.due_date).toISOString() : null,
          updated_at: new Date().toISOString(),
        };

        const { error, data } = await supabase
          .from("tasks")
          .update(taskData)
          .eq("id", editingTask.id)
          .select();

        if (error) throw error;

        if (!data || data.length === 0) {
          throw new Error("Task not found or update failed");
        }

        toast.success("Task updated successfully");
      } else {
        // Create new task
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        
        if (authError) throw new Error("Authentication failed. Please sign in again.");
        if (!user || !user.id) {
          throw new Error("User not authenticated");
        }

        const taskData = {
          title: formData.title.trim(),
          description: formData.description?.trim() || null,
          assigned_to: formData.assigned_to && formData.assigned_to !== "unassigned" ? formData.assigned_to : null,
          created_by: user.id,
          status: formData.status,
          due_date: formData.due_date ? new Date(formData.due_date).toISOString() : null,
        };

        const { error, data } = await supabase
          .from("tasks")
          .insert(taskData)
          .select();

        if (error) throw error;

        if (!data || data.length === 0) {
          throw new Error("Task creation failed");
        }

        toast.success("Task created successfully");
      }

      setOpen(false);
      resetForm();
      onTaskCreated();
    } catch (error: any) {
      console.error("Error saving task:", error);
      
      // Provide more specific error messages
      let errorMessage = "Failed to save task";
      if (error?.message) {
        errorMessage = error.message;
      } else if (error?.code === "PGRST116") {
        errorMessage = "Task not found";
      } else if (error?.code === "23505") {
        errorMessage = "A task with this name already exists";
      } else if (error?.code === "23503") {
        errorMessage = "Invalid user assignment";
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!editingTask && (
        <DialogTrigger asChild>
          <Button type="button">
            <Plus className="mr-2 h-4 w-4" />
            Create Task
          </Button>
        </DialogTrigger>
      )}
      <DialogContent 
        className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto" 
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>{editingTask ? "Edit Task" : "Create New Task"}</DialogTitle>
        </DialogHeader>
        {error && (
          <div className="p-3 mb-4 text-sm text-destructive bg-destructive/10 rounded-md">
            {error}
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="Enter task title"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Enter task description"
              rows={4}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="assigned_to">Assign To</Label>
              <Select
                value={formData.assigned_to || "unassigned"}
                onValueChange={(value) => setFormData({ ...formData, assigned_to: value === "unassigned" ? "" : value })}
                disabled={loading || usersLoading}
              >
                <SelectTrigger>
                  <SelectValue placeholder={usersLoading ? "Loading users..." : "Select employee"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="unassigned">Unassigned</SelectItem>
                  {users.length === 0 && !usersLoading ? (
                    <SelectItem value="no_users" disabled>No users available</SelectItem>
                  ) : (
                    users.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.full_name || user.email || "Unknown User"}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="due_date">Due Date</Label>
              <Input
                id="due_date"
                type="datetime-local"
                value={formData.due_date}
                onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select
              value={formData.status}
              onValueChange={(value) => setFormData({ ...formData, status: value as TaskStatus })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="under_review">Under Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col sm:flex-row justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={loading || usersLoading || !formData.title.trim()}
              className="w-full sm:w-auto"
            >
              {loading ? (editingTask ? "Updating..." : "Creating...") : (editingTask ? "Update Task" : "Create Task")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateTaskModal;
