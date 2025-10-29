// Analytics Dashboard with role-based access and tabs
import { useState } from "react";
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

interface AnalyticsDashboardProps {
  standalone?: boolean;
}

const AnalyticsDashboard = ({ standalone = false }: AnalyticsDashboardProps = {}) => {
  const { role } = useAuth();
  const [activeTab, setActiveTab] = useState("overview");

  const sidebar = (
    <nav className="space-y-1 px-2">
      <button
        onClick={() => setActiveTab("overview")}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
          activeTab === "overview"
            ? "bg-sidebar-accent text-sidebar-primary font-medium"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50"
        }`}
      >
        <BarChart3 className="h-5 w-5" />
        <span>Overview</span>
      </button>

      <button
        onClick={() => setActiveTab("sales")}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
          activeTab === "sales"
            ? "bg-sidebar-accent text-sidebar-primary font-medium"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50"
        }`}
      >
        <TrendingUp className="h-5 w-5" />
        <span>Sales</span>
      </button>

      <button
        onClick={() => setActiveTab("deliveries")}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
          activeTab === "deliveries"
            ? "bg-sidebar-accent text-sidebar-primary font-medium"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50"
        }`}
      >
        <Truck className="h-5 w-5" />
        <span>Deliveries</span>
      </button>

      <button
        onClick={() => setActiveTab("inventory")}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
          activeTab === "inventory"
            ? "bg-sidebar-accent text-sidebar-primary font-medium"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50"
        }`}
      >
        <Package className="h-5 w-5" />
        <span>Inventory</span>
      </button>

      <button
        onClick={() => setActiveTab("complaints")}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
          activeTab === "complaints"
            ? "bg-sidebar-accent text-sidebar-primary font-medium"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50"
        }`}
      >
        <AlertTriangle className="h-5 w-5" />
        <span>Complaints</span>
      </button>

      <button
        onClick={() => setActiveTab("staff")}
        className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
          activeTab === "staff"
            ? "bg-sidebar-accent text-sidebar-primary font-medium"
            : "text-sidebar-foreground hover:bg-sidebar-accent/50"
        }`}
      >
        <Users className="h-5 w-5" />
        <span>Staff</span>
      </button>

      {role === 'admin' && (
        <button
          onClick={() => setActiveTab("upload")}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
            activeTab === "upload"
              ? "bg-sidebar-accent text-sidebar-primary font-medium"
              : "text-sidebar-foreground hover:bg-sidebar-accent/50"
          }`}
        >
          <Upload className="h-5 w-5" />
          <span>Data Upload</span>
        </button>
      )}
    </nav>
  );

  const renderTabContent = () => {
    switch (activeTab) {
      case "overview":
        return <AnalyticsOverview />;
      case "sales":
        return <AnalyticsSales />;
      case "deliveries":
        return <AnalyticsDeliveries />;
      case "inventory":
        return <AnalyticsInventory />;
      case "complaints":
        return <AnalyticsComplaints />;
      case "staff":
        return <AnalyticsStaff />;
      case "upload":
        return role === 'admin' ? <DataUpload /> : <AnalyticsOverview />;
      default:
        return <AnalyticsOverview />;
    }
  };

  const content = (
    <div className="space-y-6">
      {renderTabContent()}
    </div>
  );

  if (standalone) {
    return (
      <DashboardLayout sidebar={sidebar} title="Analytics Dashboard">
        {content}
      </DashboardLayout>
    );
  }

  return content;
};

export default AnalyticsDashboard;