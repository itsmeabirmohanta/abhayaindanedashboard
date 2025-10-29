import { useState, useEffect } from "react";
import { Search, Filter, Eye, CheckCircle, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TaskStatus } from "@/lib/config";

interface TaskReview {
  id: string;
  title: string;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  assigned_to: string | null;
  assignee?: {
    full_name: string;
    email: string;
  };
  files_count?: number;
  comments_count?: number;
}

const AdminReviews = () => {
  const [tasks, setTasks] = useState<TaskReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");

  useEffect(() => {
    fetchTasksForReview();
  }, []);

  const fetchTasksForReview = async () => {
    try {
      const { data, error } = await supabase
        .from("tasks")
        .select(`
          *,
          assignee:profiles!tasks_assigned_to_fkey(full_name, email)
        `)
        .in("status", ["submitted", "under_review"])
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Get file and comment counts for each task
      const tasksWithCounts = await Promise.all(
        (data || []).map(async (task) => {
          const [filesResult, commentsResult] = await Promise.all([
            supabase
              .from("task_files")
              .select("id", { count: "exact", head: true })
              .eq("task_id", task.id),
            supabase
              .from("task_comments")
              .select("id", { count: "exact", head: true })
              .eq("task_id", task.id),
          ]);

          return {
            ...task,
            files_count: filesResult.count || 0,
            comments_count: commentsResult.count || 0,
          };
        })
      );

      setTasks(tasksWithCounts);
    } catch (error) {
      console.error("Error fetching tasks for review:", error);
      toast.error("Failed to load tasks for review");
    } finally {
      setLoading(false);
    }
  };

  const handleReviewAction = async (taskId: string, action: "approve" | "reject", feedback?: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const newStatus = action === "approve" ? "approved" : "rejected";
      
      // Update task status
      const { error: taskError } = await supabase
        .from("tasks")
        .update({ status: newStatus })
        .eq("id", taskId);

      if (taskError) throw taskError;

      // Create review record
      const { error: reviewError } = await supabase
        .from("task_reviews")
        .insert({
          task_id: taskId,
          reviewer_id: user.id,
          status: newStatus,
          feedback: feedback || null,
        });

      if (reviewError) throw reviewError;

      toast.success(`Task ${action}d successfully`);
      fetchTasksForReview();
    } catch (error) {
      console.error(`Error ${action}ing task:`, error);
      toast.error(`Failed to ${action} task`);
    }
  };

  const filteredTasks = tasks.filter((task) => {
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         task.assignee?.full_name.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || task.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Task Reviews</h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Review and approve submitted tasks</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <CardTitle className="text-lg sm:text-xl">Pending Reviews</CardTitle>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "all")}
                className="px-3 py-2 border border-input rounded-md bg-background"
              >
                <option value="all">All Status</option>
                <option value="submitted">Submitted</option>
                <option value="under_review">Under Review</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading reviews...</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Task</TableHead>
                  <TableHead>Assignee</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Files</TableHead>
                  <TableHead>Comments</TableHead>
                  <TableHead>Due Date</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredTasks.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No tasks pending review
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredTasks.map((task) => (
                    <TableRow key={task.id} className="cursor-pointer hover:bg-muted/50">
                      <TableCell className="font-medium">{task.title}</TableCell>
                      <TableCell>
                        {task.assignee?.full_name || "Unassigned"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={task.status} />
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {task.files_count} files
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">
                          {task.comments_count} comments
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {task.due_date
                          ? new Date(task.due_date).toLocaleDateString()
                          : "No deadline"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2"
                          >
                            <Eye className="h-4 w-4" />
                            Review
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2 text-green-600 hover:text-green-700"
                            onClick={() => handleReviewAction(task.id, "approve")}
                          >
                            <CheckCircle className="h-4 w-4" />
                            Approve
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="gap-2 text-red-600 hover:text-red-700"
                            onClick={() => handleReviewAction(task.id, "reject")}
                          >
                            <XCircle className="h-4 w-4" />
                            Reject
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminReviews;
