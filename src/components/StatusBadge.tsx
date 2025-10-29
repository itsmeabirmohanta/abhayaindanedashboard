import { Badge } from "@/components/ui/badge";
import { STATUS_CONFIG, TaskStatus } from "@/lib/config";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: TaskStatus;
  className?: string;
}

export const StatusBadge = ({ status, className }: StatusBadgeProps) => {
  const config = STATUS_CONFIG[status];
  
  return (
    <Badge 
      variant="default"
      className={cn(
        "border-transparent px-3 py-1 text-xs font-medium",
        config.bgColor,
        config.color,
        className
      )}
    >
      {config.label}
    </Badge>
  );
};
