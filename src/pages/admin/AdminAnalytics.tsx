import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { TaskStatus } from "@/lib/config";

interface AnalyticsData {
  taskStatusCounts: Array<{ status: string; count: number; color: string }>;
  monthlyTasks: Array<{ month: string; created: number; completed: number }>;
  employeeWorkload: Array<{ name: string; tasks: number; completed: number }>;
  overdueTasks: number;
  avgCompletionTime: number;
}

const AdminAnalytics = () => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalyticsData();
  }, []);

  const fetchAnalyticsData = async () => {
    try {
      // Fetch task status counts
      const { data: tasks } = await supabase
        .from("tasks")
        .select("status, created_at, assigned_to");

      if (!tasks) return;

      // Calculate status counts
      const statusCounts = tasks.reduce((acc, task) => {
        acc[task.status || "pending"] = (acc[task.status || "pending"] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const taskStatusCounts = Object.entries(statusCounts).map(([status, count]) => ({
        status: status.charAt(0).toUpperCase() + status.slice(1).replace("_", " "),
        count,
        color: getStatusColor(status as TaskStatus),
      }));

      // Calculate monthly data (last 6 months)
      const monthlyData = Array.from({ length: 6 }, (_, i) => {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const month = date.toLocaleDateString("en-US", { month: "short" });
        
        const monthTasks = tasks.filter(task => {
          const taskDate = new Date(task.created_at);
          return taskDate.getMonth() === date.getMonth() && 
                 taskDate.getFullYear() === date.getFullYear();
        });

        const completedTasks = monthTasks.filter(task => 
          task.status === "approved"
        ).length;

        return {
          month,
          created: monthTasks.length,
          completed: completedTasks,
        };
      }).reverse();

      // Calculate employee workload
      const employeeWorkload = await Promise.all(
        (await supabase.from("profiles").select("id, full_name")).data?.map(async (employee) => {
          const employeeTasks = tasks.filter(task => task.assigned_to === employee.id);
          const completedTasks = employeeTasks.filter(task => task.status === "approved").length;
          
          return {
            name: employee.full_name,
            tasks: employeeTasks.length,
            completed: completedTasks,
          };
        }) || []
      );

      // Calculate overdue tasks
      const overdueTasks = tasks.filter(task => {
        if (!task.due_date) return false;
        return new Date(task.due_date) < new Date() && 
               !["approved", "rejected"].includes(task.status || "");
      }).length;

      // Calculate average completion time (mock data for now)
      const avgCompletionTime = 3.2; // days

      setAnalyticsData({
        taskStatusCounts,
        monthlyTasks: monthlyData,
        employeeWorkload,
        overdueTasks,
        avgCompletionTime,
      });
    } catch (error) {
      console.error("Error fetching analytics data:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: TaskStatus): string => {
    const colors = {
      pending: "#6b7280",
      in_progress: "#3b82f6",
      submitted: "#8b5cf6",
      under_review: "#f59e0b",
      approved: "#10b981",
      rejected: "#ef4444",
    };
    return colors[status] || "#6b7280";
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Analytics</h2>
          <p className="text-muted-foreground">Dashboard insights and reports</p>
        </div>
        <div className="text-center py-8 text-muted-foreground">Loading analytics...</div>
      </div>
    );
  }

  if (!analyticsData) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Analytics</h2>
          <p className="text-muted-foreground">Dashboard insights and reports</p>
        </div>
        <div className="text-center py-8 text-muted-foreground">No data available</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Analytics</h2>
        <p className="text-muted-foreground">Dashboard insights and reports</p>
      </div>

      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{analyticsData.overdueTasks}</div>
            <p className="text-xs text-muted-foreground">Require immediate attention</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Completion Time</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{analyticsData.avgCompletionTime}</div>
            <p className="text-xs text-muted-foreground">Days per task</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {analyticsData.taskStatusCounts.reduce((sum, item) => sum + item.count, 0)}
            </div>
            <p className="text-xs text-muted-foreground">All time</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completion Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {Math.round(
                (analyticsData.taskStatusCounts.find(item => item.status === "Approved")?.count || 0) /
                analyticsData.taskStatusCounts.reduce((sum, item) => sum + item.count, 0) * 100
              )}%
            </div>
            <p className="text-xs text-muted-foreground">Tasks approved</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Task Status Distribution</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analyticsData.taskStatusCounts}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ status, count }) => `${status}: ${count}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {analyticsData.taskStatusCounts.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Monthly Task Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analyticsData.monthlyTasks}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="created" fill="#3b82f6" name="Created" />
                <Bar dataKey="completed" fill="#10b981" name="Completed" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Employee Workload */}
      <Card>
        <CardHeader>
          <CardTitle>Employee Workload</CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={analyticsData.employeeWorkload}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="tasks" fill="#3b82f6" name="Total Tasks" />
              <Bar dataKey="completed" fill="#10b981" name="Completed" />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminAnalytics;
