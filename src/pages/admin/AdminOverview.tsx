import { Users, ClipboardList, CheckSquare, Clock } from "lucide-react";
import { KPICard } from "@/components/KPICard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import MockDataManager from "@/components/MockDataManager";

interface AdminOverviewProps {
  stats: {
    totalEmployees: number;
    pendingTasks: number;
    completedTasks: number;
    pendingReviews: number;
  };
}

const AdminOverview = ({ stats }: AdminOverviewProps) => {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Overview</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Welcome back! Here's what's happening today.</p>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Employees"
          value={stats.totalEmployees}
          icon={Users}
          iconClassName="text-primary"
        />
        
        <KPICard
          title="Pending Reviews"
          value={stats.pendingReviews}
          icon={CheckSquare}
          iconClassName="text-warning"
        />
        
        <KPICard
          title="Overdue Tasks"
          value={0}
          icon={Clock}
          iconClassName="text-destructive"
        />
        
        <KPICard
          title="Due This Week"
          value={stats.pendingTasks}
          icon={ClipboardList}
          iconClassName="text-primary"
        />
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-1 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Team Workload</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Active Tasks</span>
                <span className="text-2xl font-bold text-primary">{stats.pendingTasks}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Completed</span>
                <span className="text-2xl font-bold text-success">{stats.completedTasks}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Awaiting Review</span>
                <span className="text-2xl font-bold text-warning">{stats.pendingReviews}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <MockDataManager />
      </div>
    </div>
  );
};

export default AdminOverview;
