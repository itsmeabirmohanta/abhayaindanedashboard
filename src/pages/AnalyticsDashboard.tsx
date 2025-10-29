// Analytics Dashboard with role-based access
import { NavLink, Routes, Route, Navigate } from "react-router-dom";
import { 
  BarChart3, 
  TrendingUp, 
  Truck, 
  Package, 
  AlertTriangle, 
  Users,
  Upload
} from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useAuth } from "@/contexts/AuthContext";
import AnalyticsOverview from "./analytics/AnalyticsOverview";
import AnalyticsSales from "./analytics/AnalyticsSales";
import AnalyticsDeliveries from "./analytics/AnalyticsDeliveries";
import AnalyticsInventory from "./analytics/AnalyticsInventory";
import AnalyticsComplaints from "./analytics/AnalyticsComplaints";
import AnalyticsStaff from "./analytics/AnalyticsStaff";
import DataUpload from "./analytics/DataUpload";

const AnalyticsDashboard = () => {
  const { role } = useAuth();

  const sidebar = (
    <nav className="space-y-1 px-2">
      <NavLink
        to="/analytics"
        end
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <BarChart3 className="h-5 w-5" />
        <span>Overview</span>
      </NavLink>

      <NavLink
        to="/analytics/sales"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <TrendingUp className="h-5 w-5" />
        <span>Sales</span>
      </NavLink>

      <NavLink
        to="/analytics/deliveries"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <Truck className="h-5 w-5" />
        <span>Deliveries</span>
      </NavLink>

      <NavLink
        to="/analytics/inventory"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <Package className="h-5 w-5" />
        <span>Inventory</span>
      </NavLink>

      <NavLink
        to="/analytics/complaints"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <AlertTriangle className="h-5 w-5" />
        <span>Complaints</span>
      </NavLink>

      <NavLink
        to="/analytics/staff"
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            isActive
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`
        }
      >
        <Users className="h-5 w-5" />
        <span>Staff</span>
      </NavLink>

      {role === 'admin' && (
        <NavLink
          to="/analytics/upload"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
              isActive
                ? "bg-sidebar-accent text-sidebar-primary font-medium"
                : "text-sidebar-foreground hover:bg-sidebar-accent/50"
            }`
          }
        >
          <Upload className="h-5 w-5" />
          <span>Data Upload</span>
        </NavLink>
      )}
    </nav>
  );

  return (
    <DashboardLayout sidebar={sidebar} title="Analytics Dashboard">
      <Routes>
        <Route index element={<AnalyticsOverview />} />
        <Route path="sales" element={<AnalyticsSales />} />
        <Route path="deliveries" element={<AnalyticsDeliveries />} />
        <Route path="inventory" element={<AnalyticsInventory />} />
        <Route path="complaints" element={<AnalyticsComplaints />} />
        <Route path="staff" element={<AnalyticsStaff />} />
        <Route 
          path="upload" 
          element={
            role === 'admin' ? <DataUpload /> : <Navigate to="/analytics" replace />
          } 
        />
      </Routes>
    </DashboardLayout>
  );
};

export default AnalyticsDashboard;
