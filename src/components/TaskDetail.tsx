import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { 
  Calendar, 
  User, 
  FileText, 
  MessageSquare, 
  Upload, 
  Send, 
  CheckCircle, 
  XCircle,
  ArrowLeft,
  Clock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/StatusBadge";
import { FileUpload } from "@/components/FileUpload";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { TaskStatus, canTransitionTo, TASK_STATUSES } from "@/lib/config";
import { useAuth } from "@/contexts/AuthContext";

interface TaskDetail {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  due_date: string | null;
  created_at: string;
  assigned_to: string | null;
  created_by: string | null;
  assignee?: {
    full_name: string;
    email: string;
  };
  creator?: {
    full_name: string;
    email: string;
  };
  files: Array<{
    id: string;
    file_name: string;
    file_path: string;
    file_size: number;
    mime_type: string;
    created_at: string;
    uploaded_by: string | null;
    uploader?: {
      full_name: string;
    };
  }>;
  comments: Array<{
    id: string;
    comment: string;
    created_at: string;
    user_id: string | null;
    user?: {
      full_name: string;
    };
  }>;
  reviews: Array<{
    id: string;
    status: TaskStatus;
    feedback: string | null;
    created_at: string;
    reviewer_id: string | null;
    reviewer?: {
      full_name: string;
    };
  }>;
}

const TaskDetail = () => {
  const { taskId } = useParams<{ taskId: string }>();
  const { user, role } = useAuth();
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  useEffect(() => {
    if (taskId) {
      fetchTaskDetail();
    }
  }, [taskId]);

  const fetchTaskDetail = async () => {
    try {
      const { data: taskData, error: taskError } = await supabase
        .from("tasks")
        .select(`
          *,
          assignee:profiles!tasks_assigned_to_fkey(full_name, email),
          creator:profiles!tasks_created_by_fkey(full_name, email)
        `)
        .eq("id", taskId)
        .single();

      if (taskError) throw taskError;

      // Fetch files
      const { data: filesData } = await supabase
        .from("task_files")
        .select(`
          *,
          uploader:profiles!task_files_uploaded_by_fkey(full_name)
        `)
        .eq("task_id", taskId)
        .order("created_at", { ascending: false });

      // Fetch comments
      const { data: commentsData } = await supabase
        .from("task_comments")
        .select(`
          *,
          user:profiles!task_comments_user_id_fkey(full_name)
        `)
        .eq("task_id", taskId)
        .order("created_at", { ascending: true });

      // Fetch reviews
      const { data: reviewsData } = await supabase
        .from("task_reviews")
        .select(`
          *,
          reviewer:profiles!task_reviews_reviewer_id_fkey(full_name)
        `)
        .eq("task_id", taskId)
        .order("created_at", { ascending: false });

      setTask({
        ...taskData,
        files: filesData || [],
        comments: commentsData || [],
        reviews: reviewsData || [],
      });
    } catch (error) {
      console.error("Error fetching task detail:", error);
      toast.error("Failed to load task details");
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !task) return;

    setSubmittingComment(true);
    try {
      const { error } = await supabase
        .from("task_comments")
        .insert({
          task_id: task.id,
          user_id: user?.id,
          comment: newComment.trim(),
        });

      if (error) throw error;

      toast.success("Comment added successfully");
      setNewComment("");
      fetchTaskDetail();
    } catch (error) {
      console.error("Error adding comment:", error);
      toast.error("Failed to add comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleFileUpload = async () => {
    if (selectedFiles.length === 0 || !task) return;

    setUploadingFiles(true);
    try {
      for (const file of selectedFiles) {
        // Upload to storage
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}.${fileExt}`;
        const filePath = `${user?.id}/${task.id}/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("task-files")
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        // Record in database
        const { error: dbError } = await supabase
          .from("task_files")
          .insert({
            task_id: task.id,
            uploaded_by: user?.id,
            file_name: file.name,
            file_path: filePath,
            file_size: file.size,
            mime_type: file.type,
          });

        if (dbError) throw dbError;
      }

      toast.success("Files uploaded successfully");
      setSelectedFiles([]);
      fetchTaskDetail();
    } catch (error) {
      console.error("Error uploading files:", error);
      toast.error("Failed to upload files");
    } finally {
      setUploadingFiles(false);
    }
  };

  const handleStatusChange = async (newStatus: TaskStatus) => {
    if (!task || !canTransitionTo(task.status, newStatus)) return;

    try {
      const { error } = await supabase
        .from("tasks")
        .update({ status: newStatus })
        .eq("id", task.id);

      if (error) throw error;

      toast.success(`Task status updated to ${newStatus.replace("_", " ")}`);
      fetchTaskDetail();
    } catch (error) {
      console.error("Error updating task status:", error);
      toast.error("Failed to update task status");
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

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const getAvailableStatusTransitions = (currentStatus: TaskStatus): TaskStatus[] => {
    if (role === "admin") {
      return ["approved", "rejected", "under_review"];
    }
    
    if (currentStatus === "pending") return ["in_progress"];
    if (currentStatus === "in_progress") return ["submitted"];
    if (currentStatus === "rejected") return ["in_progress"];
    
    return [];
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="text-center py-8 text-muted-foreground">Loading task details...</div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="space-y-6">
        <div className="text-center py-8 text-muted-foreground">Task not found</div>
      </div>
    );
  }

  const isAssignedToCurrentUser = task.assigned_to === user?.id;
  const canEdit = role === "admin" || isAssignedToCurrentUser;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="sm" onClick={() => window.history.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">{task.title}</h2>
          <p className="text-muted-foreground">Task details and management</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Task Info */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Task Information</CardTitle>
                <StatusBadge status={task.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {task.description && (
                <div>
                  <h4 className="font-medium mb-2">Description</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {task.description}
                  </p>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Assigned To</p>
                    <p className="text-sm text-muted-foreground">
                      {task.assignee?.full_name || "Unassigned"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Due Date</p>
                    <p className="text-sm text-muted-foreground">
                      {task.due_date
                        ? new Date(task.due_date).toLocaleDateString()
                        : "No deadline"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Created</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(task.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium">Created By</p>
                    <p className="text-sm text-muted-foreground">
                      {task.creator?.full_name || "Unknown"}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* File Upload */}
          {canEdit && task.status !== "approved" && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Upload Files
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <FileUpload
                  onFilesSelected={setSelectedFiles}
                  maxFiles={5}
                  disabled={uploadingFiles}
                />
                {selectedFiles.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Button
                      onClick={handleFileUpload}
                      disabled={uploadingFiles}
                      className="gap-2"
                    >
                      <Upload className="h-4 w-4" />
                      {uploadingFiles ? "Uploading..." : `Upload ${selectedFiles.length} file(s)`}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => setSelectedFiles([])}
                      disabled={uploadingFiles}
                    >
                      Cancel
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Files */}
          {task.files.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Files ({task.files.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {task.files.map((file) => (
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
                            Uploaded by {file.uploader?.full_name || "Unknown"} • 
                            {new Date(file.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDownloadFile(file.file_path, file.file_name)}
                        className="gap-2"
                      >
                        <Upload className="h-4 w-4" />
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Comments ({task.comments.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {task.comments.map((comment) => (
                <div key={comment.id} className="border-l-2 border-primary/20 pl-4">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium">
                      {comment.user?.full_name || "Unknown"}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(comment.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                    {comment.comment}
                  </p>
                </div>
              ))}

              {canEdit && (
                <div className="space-y-2">
                  <Textarea
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    rows={3}
                  />
                  <Button
                    onClick={handleAddComment}
                    disabled={!newComment.trim() || submittingComment}
                    className="gap-2"
                  >
                    <Send className="h-4 w-4" />
                    {submittingComment ? "Adding..." : "Add Comment"}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status Actions */}
          {canEdit && (
            <Card>
              <CardHeader>
                <CardTitle>Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {getAvailableStatusTransitions(task.status).map((status) => (
                  <Button
                    key={status}
                    variant="outline"
                    size="sm"
                    onClick={() => handleStatusChange(status)}
                    className="w-full justify-start gap-2"
                  >
                    {status === "approved" && <CheckCircle className="h-4 w-4 text-green-600" />}
                    {status === "rejected" && <XCircle className="h-4 w-4 text-red-600" />}
                    {status === "in_progress" && <Clock className="h-4 w-4 text-blue-600" />}
                    {status === "submitted" && <Send className="h-4 w-4 text-purple-600" />}
                    {status === "under_review" && <Eye className="h-4 w-4 text-orange-600" />}
                    {status.charAt(0).toUpperCase() + status.slice(1).replace("_", " ")}
                  </Button>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Reviews */}
          {task.reviews.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Review History</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {task.reviews.map((review) => (
                  <div key={review.id} className="border-l-2 border-primary/20 pl-4">
                    <div className="flex items-center gap-2 mb-1">
                      <StatusBadge status={review.status} />
                      <span className="text-xs text-muted-foreground">
                        by {review.reviewer?.full_name || "Unknown"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {new Date(review.created_at).toLocaleString()}
                    </p>
                    {review.feedback && (
                      <p className="text-sm mt-2 text-muted-foreground">
                        {review.feedback}
                      </p>
                    )}
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskDetail;
