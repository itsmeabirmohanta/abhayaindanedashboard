import { ClipboardList, Upload, CheckCircle, Clock } from "lucide-react";
import { KPICard } from "@/components/KPICard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/StatusBadge";
import { TaskStatus } from "@/lib/config";

interface Task {
  id: string;
  title: string;
  status: TaskStatus;
  due_date: string | null;
}

interface EmployeeOverviewProps {
  stats: {
    assigned: number;
    inProgress: number;
    submitted: number;
  };
  tasks: Task[];
}

const EmployeeOverview = ({ stats, tasks }: EmployeeOverviewProps) => {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">My Work</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Track your assigned tasks and submissions</p>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Due Soon"
          value={stats.assigned}
          icon={Clock}
          iconClassName="text-warning"
        />
        
        <KPICard
          title="In Progress"
          value={stats.inProgress}
          icon={ClipboardList}
          iconClassName="text-primary"
        />
        
        <KPICard
          title="Submitted"
          value={stats.submitted}
          icon={Upload}
          iconClassName="text-purple-600"
        />
        
        <KPICard
          title="Recently Approved"
          value={0}
          icon={CheckCircle}
          iconClassName="text-success"
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Tasks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {tasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No tasks assigned yet</p>
            ) : (
              tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between border-b pb-3 last:border-0"
                >
                  <div>
                    <p className="font-medium">{task.title}</p>
                    <p className="text-sm text-muted-foreground">
                      Due:{" "}
                      {task.due_date
                        ? new Date(task.due_date).toLocaleDateString()
                        : "No deadline"}
                    </p>
                  </div>
                  <StatusBadge status={task.status} />
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default EmployeeOverview;
