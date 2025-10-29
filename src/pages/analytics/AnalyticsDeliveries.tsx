// Deliveries Analytics page
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/analytics/DataTable";
import { DateRangePicker } from "@/components/analytics/DateRangePicker";
import { ExportCsv } from "@/components/analytics/ExportCsv";
import { KPICard } from "@/components/analytics/KPICard";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from "recharts";
import { DeliveryRecord } from "@/lib/analytics/types";
import { Truck, Clock, CheckCircle, MapPin } from "lucide-react";

const AnalyticsDeliveries = () => {
  const [deliveryData, setDeliveryData] = useState<DeliveryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Mock delivery data
      const mockData: DeliveryRecord[] = [
        {
          Delivery_ID: 'D001',
          Booking_Date: '2025-09-10',
          Delivery_Date: '2025-09-11',
          Status: 'Delivered',
          OTP_Verified: true,
          Location: 'Hyderabad',
          Delivery_Agent_ID_Masked: 'DA***001',
          Delivery_Route_ID: 'Route-001',
          Feedback_Rating: 4.5
        }
      ];
      setDeliveryData(mockData);
    } catch (error) {
      console.error('Error loading delivery data:', error);
    } finally {
      setLoading(false);
    }
  };

  const tableColumns = [
    { key: 'Delivery_ID', label: 'Delivery ID', sortable: true },
    { key: 'Booking_Date', label: 'Booking Date', sortable: true },
    { key: 'Delivery_Date', label: 'Delivery Date', sortable: true },
    { key: 'Status', label: 'Status', sortable: true, filterable: true },
    { key: 'OTP_Verified', label: 'OTP Verified', render: (value: boolean) => value ? 'Yes' : 'No' },
    { key: 'Location', label: 'Location', sortable: true },
    { key: 'Delivery_Route_ID', label: 'Route', sortable: true, filterable: true },
    { key: 'Feedback_Rating', label: 'Rating', sortable: true }
  ];

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Delivery Analytics</h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Delivery performance and route analysis</p>
        </div>
        <div className="text-center py-8 text-muted-foreground">Loading delivery data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Delivery Analytics</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Delivery performance and route analysis</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Deliveries"
          value={deliveryData.length.toLocaleString()}
          icon={Truck}
        />
        <KPICard
          title="On-Time Rate"
          value="87.5%"
          icon={Clock}
        />
        <KPICard
          title="OTP Verified"
          value="94.2%"
          icon={CheckCircle}
        />
        <KPICard
          title="Avg Rating"
          value="4.3"
          icon={MapPin}
        />
      </div>

      {/* Data Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Delivery Data</CardTitle>
          <ExportCsv data={deliveryData} filename="delivery_data" />
        </CardHeader>
        <CardContent>
          <DataTable
            data={deliveryData}
            columns={tableColumns}
            searchable={true}
            pagination={true}
            pageSize={10}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default AnalyticsDeliveries;
