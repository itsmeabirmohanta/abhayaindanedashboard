import { useState, useEffect } from "react";
import { Search, Filter, Eye, Download, Trash2 } from "lucide-react";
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

interface Submission {
  id: string;
  title: string;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  files: Array<{
    id: string;
    file_name: string;
    file_path: string;
    file_size: number;
    created_at: string;
  }>;
  comments_count: number;
}

const EmployeeSubmissions = () => {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all");

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: tasks, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("assigned_to", user.id)
        .in("status", ["submitted", "under_review", "approved", "rejected"])
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Get files and comments for each task
      const submissionsWithDetails = await Promise.all(
        (tasks || []).map(async (task) => {
          const [filesResult, commentsResult] = await Promise.all([
            supabase
              .from("task_files")
              .select("id, file_name, file_path, file_size, created_at")
              .eq("task_id", task.id),
            supabase
              .from("task_comments")
              .select("id", { count: "exact", head: true })
              .eq("task_id", task.id),
          ]);

          return {
            id: task.id,
            title: task.title,
            status: task.status,
            due_date: task.due_date,
            created_at: task.created_at,
            files: filesResult.data || [],
            comments_count: commentsResult.count || 0,
          };
        })
      );

      setSubmissions(submissionsWithDetails);
    } catch (error) {
      console.error("Error fetching submissions:", error);
      toast.error("Failed to load submissions");
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadFile = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage
        .from("task-files")
        .download(filePath);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading file:", error);
      toast.error("Failed to download file");
    }
  };

  const handleDeleteFile = async (fileId: string, taskId: string) => {
    try {
      const { error } = await supabase
        .from("task_files")
        .delete()
        .eq("id", fileId);

      if (error) throw error;

      toast.success("File deleted successfully");
      fetchSubmissions();
    } catch (error) {
      console.error("Error deleting file:", error);
      toast.error("Failed to delete file");
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const filteredSubmissions = submissions.filter((submission) => {
    const matchesSearch = submission.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || submission.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">My Submissions</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">View and manage your submitted tasks and files</p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
            <CardTitle className="text-lg sm:text-xl">Submitted Tasks</CardTitle>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search submissions..."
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
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading submissions...</div>
          ) : (
            <div className="space-y-6">
              {filteredSubmissions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No submissions found
                </div>
              ) : (
                filteredSubmissions.map((submission) => (
                  <Card key={submission.id} className="border-l-4 border-l-primary">
                    <CardHeader className="pb-3">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
                        <div className="min-w-0 flex-1">
                          <CardTitle className="text-base sm:text-lg">{submission.title}</CardTitle>
                          <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-2">
                            <StatusBadge status={submission.status} />
                            <span className="text-xs sm:text-sm text-muted-foreground">
                              Submitted: {new Date(submission.created_at).toLocaleDateString()}
                            </span>
                            {submission.due_date && (
                              <span className="text-xs sm:text-sm text-muted-foreground">
                                Due: {new Date(submission.due_date).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Badge variant="outline">
                            {submission.files.length} files
                          </Badge>
                          <Badge variant="outline">
                            {submission.comments_count} comments
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {submission.files.length > 0 ? (
                        <div className="space-y-3">
                          <h4 className="font-medium">Uploaded Files:</h4>
                          <div className="grid gap-2">
                            {submission.files.map((file) => (
                              <div
                                key={file.id}
                                className="flex items-center justify-between p-3 bg-muted rounded-lg"
                              >
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <div className="h-8 w-8 bg-primary/10 rounded flex items-center justify-center">
                                    <span className="text-xs font-medium">
                                      {file.file_name.split('.').pop()?.toUpperCase()}
                                    </span>
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-sm font-medium truncate">{file.file_name}</p>
                                    <p className="text-xs text-muted-foreground">
                                      {formatFileSize(file.file_size)} • 
                                      Uploaded: {new Date(file.created_at).toLocaleDateString()}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleDownloadFile(file.file_path, file.file_name)}
                                    className="gap-2"
                                  >
                                    <Download className="h-4 w-4" />
                                    <span className="hidden sm:inline">Download</span>
                                  </Button>
                                  {submission.status === "rejected" && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleDeleteFile(file.id, submission.id)}
                                      className="gap-2 text-red-600 hover:text-red-700"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                      <span className="hidden sm:inline">Delete</span>
                                    </Button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No files uploaded</p>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default EmployeeSubmissions;
