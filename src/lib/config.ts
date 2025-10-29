// Abhaya Indane Portal Configuration

export const APP_CONFIG = {
  name: "Abhaya Indane Portal",
  fileUpload: {
    maxSizeBytes: 5 * 1024 * 1024, // 5 MB
    maxSizeMB: 5,
  },
} as const;

export const TASK_STATUSES = {
  PENDING: "pending",
  IN_PROGRESS: "in_progress",
  SUBMITTED: "submitted",
  UNDER_REVIEW: "under_review",
  APPROVED: "approved",
  REJECTED: "rejected",
} as const;

export type TaskStatus = typeof TASK_STATUSES[keyof typeof TASK_STATUSES];

export const TASK_PRIORITIES = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
  URGENT: "urgent",
} as const;

export type TaskPriority = typeof TASK_PRIORITIES[keyof typeof TASK_PRIORITIES];

export const STATUS_CONFIG: Record<
  TaskStatus,
  {
    label: string;
    variant: "default" | "secondary" | "outline" | "destructive";
    color: string;
    bgColor: string;
  }
> = {
  [TASK_STATUSES.PENDING]: {
    label: "Pending",
    variant: "outline",
    color: "text-muted-foreground",
    bgColor: "bg-muted",
  },
  [TASK_STATUSES.IN_PROGRESS]: {
    label: "In Progress",
    variant: "default",
    color: "text-primary",
    bgColor: "bg-primary/10",
  },
  [TASK_STATUSES.SUBMITTED]: {
    label: "Submitted",
    variant: "secondary",
    color: "text-purple-600",
    bgColor: "bg-purple-100",
  },
  [TASK_STATUSES.UNDER_REVIEW]: {
    label: "Under Review",
    variant: "outline",
    color: "text-orange-600",
    bgColor: "bg-orange-100",
  },
  [TASK_STATUSES.APPROVED]: {
    label: "Approved",
    variant: "default",
    color: "text-success",
    bgColor: "bg-success/10",
  },
  [TASK_STATUSES.REJECTED]: {
    label: "Rejected",
    variant: "destructive",
    color: "text-destructive",
    bgColor: "bg-destructive/10",
  },
};

export const PRIORITY_CONFIG: Record<
  TaskPriority,
  {
    label: string;
    color: string;
  }
> = {
  [TASK_PRIORITIES.LOW]: {
    label: "Low",
    color: "text-muted-foreground",
  },
  [TASK_PRIORITIES.MEDIUM]: {
    label: "Medium",
    color: "text-primary",
  },
  [TASK_PRIORITIES.HIGH]: {
    label: "High",
    color: "text-orange-600",
  },
  [TASK_PRIORITIES.URGENT]: {
    label: "Urgent",
    color: "text-destructive",
  },
};

export const ALLOWED_MIME_TYPES = {
  CSV: "text/csv",
  XLSX: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  XLS: "application/vnd.ms-excel",
  PDF: "application/pdf",
  DOC: "application/msword",
  DOCX: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  PNG: "image/png",
  JPG: "image/jpeg",
  JPEG: "image/jpeg",
} as const;

export const DEFAULT_ALLOWED_TYPES = [
  ALLOWED_MIME_TYPES.CSV,
  ALLOWED_MIME_TYPES.XLSX,
  ALLOWED_MIME_TYPES.XLS,
  ALLOWED_MIME_TYPES.PDF,
  ALLOWED_MIME_TYPES.DOC,
  ALLOWED_MIME_TYPES.DOCX,
];

// Status transition rules
export const ALLOWED_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  [TASK_STATUSES.PENDING]: [TASK_STATUSES.IN_PROGRESS],
  [TASK_STATUSES.IN_PROGRESS]: [TASK_STATUSES.SUBMITTED, TASK_STATUSES.PENDING],
  [TASK_STATUSES.SUBMITTED]: [
    TASK_STATUSES.APPROVED,
    TASK_STATUSES.REJECTED,
    TASK_STATUSES.UNDER_REVIEW,
  ],
  [TASK_STATUSES.UNDER_REVIEW]: [TASK_STATUSES.SUBMITTED, TASK_STATUSES.APPROVED, TASK_STATUSES.REJECTED],
  [TASK_STATUSES.APPROVED]: [],
  [TASK_STATUSES.REJECTED]: [],
};

export const canTransitionTo = (currentStatus: TaskStatus, nextStatus: TaskStatus): boolean => {
  return ALLOWED_TRANSITIONS[currentStatus]?.includes(nextStatus) ?? false;
};
