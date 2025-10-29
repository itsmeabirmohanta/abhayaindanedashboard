// Analytics data types and interfaces
// All field names are lowercase with underscores to match database schema

export interface SalesRecord {
  sale_id: string;
  date: string;
  consumer_id_masked: string;
  cylinder_type: string;
  quantity: number;
  sale_amount: number;
  payment_mode?: string;
  distributor_id_masked?: string;
  agent_id_masked?: string;
  created_at?: string;
  updated_at?: string;
}

export interface DeliveryRecord {
  delivery_id: string;
  booking_date?: string;
  delivery_date?: string;
  status: string;
  otp_verified: boolean;
  location?: string;
  delivery_agent_id_masked?: string;
  delivery_route_id?: string;
  feedback_rating?: number;
  consumer_id_masked?: string;
  created_at?: string;
  updated_at?: string;
}

export interface InventoryRecord {
  id?: string;
  date: string;
  batch_id: string;
  cylinder_type: string;
  initial_qty?: number;
  received?: number;
  issued?: number;
  available?: number;
  safety_rechecked?: boolean;
  agent_id_masked?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ComplaintRecord {
  complaint_id: string;
  consumer_id_masked: string;
  date_received: string;
  complaint_type: string;
  description?: string;
  status: string;
  resolution_date?: string;
  handling_agent_id_masked?: string;
  feedback?: string;
  created_at?: string;
  updated_at?: string;
}

export interface StaffRecord {
  staff_id_masked: string;
  name: string;
  role: string;
  date_joined?: string;
  phone_masked?: string;
  aadhaar_masked?: string;
  email_masked?: string;
  active?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface DriverRecord {
  driver_id_masked: string;
  name: string;
  license_no_masked?: string;
  vehicle_no?: string;
  phone_masked?: string;
  date_joined?: string;
  active?: boolean;
  created_at?: string;
  updated_at?: string;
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
