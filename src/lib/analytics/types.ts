// Analytics data types and interfaces

export interface SalesRecord {
  Sale_ID: string;
  Date: string;
  Consumer_ID_Masked: string;
  Cylinder_Type: string;
  Quantity: number;
  Sale_Amount: number;
  Payment_Mode: string;
  Distributor_ID_Masked: string;
  Agent_ID_Masked: string;
}

export interface DeliveryRecord {
  Delivery_ID: string;
  Booking_Date: string;
  Delivery_Date: string;
  Status: string;
  OTP_Verified: boolean;
  Location: string;
  Delivery_Agent_ID_Masked: string;
  Delivery_Route_ID: string;
  Feedback_Rating: number;
}

export interface InventoryRecord {
  Date: string;
  Batch_ID: string;
  Cylinder_Type: string;
  Initial_Qty: number;
  Received: number;
  Issued: number;
  Available: number;
  Safety_Rechecked: boolean;
  Agent_ID_Masked: string;
}

export interface ComplaintRecord {
  Complaint_ID: string;
  Consumer_ID_Masked: string;
  Date_Received: string;
  Complaint_Type: string;
  Description: string;
  Status: string;
  Resolution_Date?: string;
  Handling_Agent_ID_Masked: string;
  Feedback: string;
}

export interface StaffRecord {
  Staff_ID_Masked: string;
  Name: string;
  Role: string;
  Date_Joined: string;
  Phone_Masked: string;
  Aadhaar_Masked: string;
  Email_Masked: string;
}

export interface DriverRecord {
  Driver_ID_Masked: string;
  Name: string;
  License_No_Masked: string;
  Vehicle_No: string;
  Phone_Masked: string;
  Date_Joined: string;
}

export interface AnalyticsDataset {
  sales: SalesRecord[];
  deliveries: DeliveryRecord[];
  inventory: InventoryRecord[];
  complaints: ComplaintRecord[];
  staff: StaffRecord[];
  drivers: DriverRecord[];
}

export interface DataQualityReport {
  totalRecords: number;
  duplicateRecords: number;
  missingValues: Record<string, number>;
  outliers: Record<string, number>;
  dataTypes: Record<string, string>;
  dateRange: {
    start: string;
    end: string;
  };
}

export interface KPIMetrics {
  totalSales: number;
  unitsSold: number;
  avgTicketSize: number;
  cylinderTypeMix: Record<string, number>;
  totalDeliveries: number;
  onTimeDeliveryRate: number;
  otpVerificationRate: number;
  complaintRate: number;
  avgComplaintResolutionTime: number;
  inventoryTurnover: number;
  stockOutDays: number;
  safetyRecheckCompliance: number;
  activeStaffByRole: Record<string, number>;
  activeDrivers: number;
}

export interface ChartData {
  timeSeries: Array<{
    date: string;
    sales: number;
    units: number;
  }>;
  cylinderTypeMix: Array<{
    type: string;
    count: number;
    percentage: number;
  }>;
  deliverySLA: Array<{
    range: string;
    count: number;
  }>;
  topRoutes: Array<{
    route: string;
    deliveries: number;
    avgDelay: number;
  }>;
  deliveryFunnel: Array<{
    stage: string;
    count: number;
  }>;
  complaintsByType: Array<{
    type: string;
    count: number;
    resolved: number;
  }>;
  inventoryWaterfall: Array<{
    stage: string;
    value: number;
  }>;
}

export interface FilterOptions {
  dateRange: {
    start: string;
    end: string;
  };
  cylinderType?: string[];
  status?: string[];
  route?: string[];
  agent?: string[];
  distributor?: string[];
}

export interface ExportOptions {
  format: 'csv' | 'xlsx';
  includeHeaders: boolean;
  filters: FilterOptions;
}
