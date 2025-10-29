import { useState, useEffect } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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

interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  role?: string;
}

interface CreateUserModalProps {
  onUserCreated: () => void;
  editingUser?: UserProfile | null;
}

const CreateUserModal = ({ onUserCreated, editingUser }: CreateUserModalProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    full_name: "",
    role: "employee" as "admin" | "employee",
    userStatus: "pending" as "pending" | "confirmed",
  });

  // Update form data when editing user changes
  useEffect(() => {
    if (editingUser) {
      setFormData({
        email: editingUser.email,
        password: "", // Don't pre-fill password
        full_name: editingUser.full_name,
        role: (editingUser.role as "admin" | "employee") || "employee",
        userStatus: "confirmed", // Editing is always for confirmed users
      });
      setOpen(true);
    }
  }, [editingUser]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingUser) {
        // Update existing user profile
        const { error: profileError } = await supabase
          .from("profiles")
          .update({
            full_name: formData.full_name,
            email: formData.email,
          })
          .eq("id", editingUser.id);

        if (profileError) throw profileError;

        // Update user role
        const { error: roleError } = await supabase
          .from("user_roles")
          .update({ role: formData.role })
          .eq("user_id", editingUser.id);

        if (roleError) throw roleError;

        toast.success("User updated successfully!");
      } else {
        if (formData.userStatus === "pending") {
          // Create pending user invitation
          const { data: { user } } = await supabase.auth.getUser();
          if (!user) throw new Error("User not authenticated");

          const { error } = await supabase
            .from("pending_users")
            .insert({
              email: formData.email,
              full_name: formData.full_name,
              role: formData.role,
              invited_by: user.id,
            });

          if (error) throw error;

          toast.success("User invitation sent! The user will receive an email to sign up and will automatically get the assigned role.");
        } else {
          // Create confirmed user directly
          if (!formData.password || formData.password.length < 6) {
            throw new Error("Password is required and must be at least 6 characters");
          }

          // Sign up the user
          const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
            email: formData.email,
            password: formData.password,
            options: {
              data: {
                full_name: formData.full_name,
              },
            },
          });

          if (signUpError) throw signUpError;
          if (!signUpData.user) throw new Error("Failed to create user");

          // Wait a moment for triggers to create profile and default role
          await new Promise(resolve => setTimeout(resolve, 500));

          // Update the profile with the correct email and full name (in case trigger didn't handle it)
          const { error: profileError } = await supabase
            .from("profiles")
            .update({
              full_name: formData.full_name,
              email: formData.email,
              is_active: true,
            })
            .eq("id", signUpData.user.id);

          if (profileError) throw profileError;

          // Update the user role to the selected role (replacing the default employee role)
          const { error: roleError } = await supabase
            .from("user_roles")
            .update({ role: formData.role })
            .eq("user_id", signUpData.user.id);

          if (roleError) throw roleError;

          toast.success("User created successfully! The user can now sign in with their credentials.");
        }
      }

      setOpen(false);
      setFormData({
        email: "",
        password: "",
        full_name: "",
        role: "employee",
        userStatus: "pending",
      });
      onUserCreated();
    } catch (error: any) {
      console.error("Error saving user:", error);
      toast.error(error.message || "Failed to save user");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="mr-2 h-4 w-4" />
          Add User
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{editingUser ? "Edit User" : "Add New User"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="full_name">Full Name *</Label>
            <Input
              id="full_name"
              value={formData.full_name}
              onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
              placeholder="Enter full name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email *</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Enter email address"
              required
            />
          </div>

          {!editingUser && (
            <>
              <div className="space-y-2">
                <Label htmlFor="userStatus">User Status *</Label>
                <Select
                  value={formData.userStatus}
                  onValueChange={(value) => setFormData({ ...formData, userStatus: value as "pending" | "confirmed" })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending (Send Invitation)</SelectItem>
                    <SelectItem value="confirmed">Confirmed (Create Account Now)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  {formData.userStatus === "pending"
                    ? "User will receive an invitation email to sign up"
                    : "User account will be created immediately and can sign in right away"}
                </p>
              </div>

              {formData.userStatus === "confirmed" && (
                <div className="space-y-2">
                  <Label htmlFor="password">Password *</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Enter password"
                    required
                    minLength={6}
                  />
                  <p className="text-xs text-muted-foreground">
                    Password must be at least 6 characters
                  </p>
                </div>
              )}
            </>
          )}

          <div className="space-y-2">
            <Label htmlFor="role">Role *</Label>
            <Select
              value={formData.role}
              onValueChange={(value) => setFormData({ ...formData, role: value as "admin" | "employee" })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="employee">Employee</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? (editingUser ? "Updating..." : "Creating...") : (editingUser ? "Update User" : "Create User")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateUserModal;
