import { NavLink, Routes, Route } from "react-router-dom";
import { LayoutDashboard, Users, ClipboardList, FileCheck, BarChart3, TrendingUp, Truck, Package, AlertTriangle, UserSquare, Upload } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import AdminOverview from "./admin/AdminOverview";
import AdminUsers from "./admin/AdminUsers";
import AdminTasks from "./admin/AdminTasks";
import AdminReviews from "./admin/AdminReviews";
import AnalyticsOverview from "./analytics/AnalyticsOverview";
import AnalyticsSales from "./analytics/AnalyticsSales";
import AnalyticsDeliveries from "./analytics/AnalyticsDeliveries";
import AnalyticsInventory from "./analytics/AnalyticsInventory";
import AnalyticsComplaints from "./analytics/AnalyticsComplaints";
import AnalyticsStaff from "./analytics/AnalyticsStaff";
import DataUpload from "./analytics/DataUpload";
import TaskDetail from "@/components/TaskDetail";

const AdminDashboard = () => {
  const [stats, setStats] = useState({
    totalEmployees: 0,
    pendingTasks: 0,
    completedTasks: 0,
    pendingReviews: 0,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      // Fetch employee count
      const { count: employeeCount } = await supabase
        .from("user_roles")
        .select("*", { count: "exact", head: true })
        .eq("role", "employee");

      // Fetch task stats
      const { data: tasks } = await supabase
        .from("tasks")
        .select("status");

      const pending = tasks?.filter(t => t.status === "pending" || t.status === "in_progress").length || 0;
      const completed = tasks?.filter(t => t.status === "approved").length || 0;
      const forReview = tasks?.filter(t => t.status === "submitted" || t.status === "under_review").length || 0;

      setStats({
        totalEmployees: employeeCount || 0,
        pendingTasks: pending,
        completedTasks: completed,
        pendingReviews: forReview,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const sidebar = (
    <nav className="space-y-1 px-2">
      <NavLink
        to="/admin"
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
        to="/admin/users"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <Users className="h-5 w-5" />
        <span>Users</span>
      </NavLink>

      <NavLink
        to="/admin/tasks"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <ClipboardList className="h-5 w-5" />
        <span>Tasks</span>
      </NavLink>

      <NavLink
        to="/admin/reviews"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <FileCheck className="h-5 w-5" />
        <span>Reviews</span>
      </NavLink>

      <NavLink
        to="/admin/analytics"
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

      {/* Analytics Sub-Menu */}
      <NavLink
        to="/admin/analytics/sales"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ml-6 ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <TrendingUp className="h-4 w-4" />
        <span>Sales</span>
      </NavLink>

      <NavLink
        to="/admin/analytics/deliveries"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ml-6 ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <Truck className="h-4 w-4" />
        <span>Deliveries</span>
      </NavLink>

      <NavLink
        to="/admin/analytics/inventory"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ml-6 ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <Package className="h-4 w-4" />
        <span>Inventory</span>
      </NavLink>

      <NavLink
        to="/admin/analytics/complaints"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ml-6 ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <AlertTriangle className="h-4 w-4" />
        <span>Complaints</span>
      </NavLink>

      <NavLink
        to="/admin/analytics/staff"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ml-6 ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <UserSquare className="h-4 w-4" />
        <span>Staff</span>
      </NavLink>

      <NavLink
        to="/admin/analytics/upload"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ml-6 ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <Upload className="h-4 w-4" />
        <span>Data Upload</span>
      </NavLink>
    </nav>
  );

  return (
    <DashboardLayout sidebar={sidebar} title="Admin Dashboard">
      <Routes>
        <Route index element={<AdminOverview stats={stats} />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="tasks" element={<AdminTasks />} />
        <Route path="tasks/:taskId" element={<TaskDetail />} />
        <Route path="reviews" element={<AdminReviews />} />
        <Route path="analytics" element={<AnalyticsOverview />} />
        <Route path="analytics/sales" element={<AnalyticsSales />} />
        <Route path="analytics/deliveries" element={<AnalyticsDeliveries />} />
        <Route path="analytics/inventory" element={<AnalyticsInventory />} />
        <Route path="analytics/complaints" element={<AnalyticsComplaints />} />
        <Route path="analytics/staff" element={<AnalyticsStaff />} />
        <Route path="analytics/upload" element={<DataUpload />} />
      </Routes>
    </DashboardLayout>
  );
};

export default AdminDashboard;
