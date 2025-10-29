import { NavLink, Routes, Route } from "react-router-dom";
import { LayoutDashboard, ClipboardList, Upload, BarChart3 } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import EmployeeOverview from "./employee/EmployeeOverview";
import EmployeeTasks from "./employee/EmployeeTasks";
import EmployeeSubmissions from "./employee/EmployeeSubmissions";
import AnalyticsDashboard from "./AnalyticsDashboard";
import TaskDetail from "@/components/TaskDetail";

const EmployeeDashboard = () => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [stats, setStats] = useState({
    assigned: 0,
    inProgress: 0,
    submitted: 0,
  });

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .eq("assigned_to", user.id)
        .order("created_at", { ascending: false })
        .limit(5);

      if (error) throw error;

      setTasks(data || []);

      const assigned = data?.filter(t => t.status === "pending").length || 0;
      const inProgress = data?.filter(t => t.status === "in_progress").length || 0;
      const submitted = data?.filter(t => t.status === "submitted" || t.status === "under_review").length || 0;

      setStats({ assigned, inProgress, submitted });
    } catch (error) {
      console.error("Error fetching tasks:", error);
    }
  };

  const sidebar = (
    <nav className="space-y-1 px-2">
      <NavLink
        to="/employee"
        end
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <LayoutDashboard className="h-5 w-5" />
        <span>Dashboard</span>
      </NavLink>

      <NavLink
        to="/employee/tasks"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <ClipboardList className="h-5 w-5" />
        <span>My Tasks</span>
      </NavLink>

      <NavLink
        to="/employee/submissions"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <Upload className="h-5 w-5" />
        <span>Submissions</span>
      </NavLink>

      <NavLink
        to="/employee/analytics"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <BarChart3 className="h-5 w-5" />
        <span>Analytics</span>
      </NavLink>
    </nav>
  );

  return (
    <DashboardLayout sidebar={sidebar} title="Employee Dashboard">
      <Routes>
        <Route index element={<EmployeeOverview stats={stats} tasks={tasks} />} />
        <Route path="tasks" element={<EmployeeTasks />} />
        <Route path="tasks/:taskId" element={<TaskDetail />} />
        <Route path="submissions" element={<EmployeeSubmissions />} />
        <Route path="analytics" element={<AnalyticsDashboard />} />
      </Routes>
    </DashboardLayout>
  );
};

export default EmployeeDashboard;
