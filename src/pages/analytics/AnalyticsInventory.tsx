// Inventory Analytics page
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/analytics/DataTable";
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
import { InventoryRecord } from "@/lib/analytics/types";
import { Package, TrendingUp, AlertTriangle, CheckCircle } from "lucide-react";

const AnalyticsInventory = () => {
  const [inventoryData, setInventoryData] = useState<InventoryRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Mock inventory data
      const mockData: InventoryRecord[] = [
        {
          Date: '2025-09-10',
          Batch_ID: 'B001',
          Cylinder_Type: '14.2kg',
          Initial_Qty: 100,
          Received: 50,
          Issued: 75,
          Available: 75,
          Safety_Rechecked: true,
          Agent_ID_Masked: 'A***001'
        }
      ];
      setInventoryData(mockData);
    } catch (error) {
      console.error('Error loading inventory data:', error);
    } finally {
      setLoading(false);
    }
  };

  const tableColumns = [
    { key: 'Date', label: 'Date', sortable: true },
    { key: 'Batch_ID', label: 'Batch ID', sortable: true },
    { key: 'Cylinder_Type', label: 'Cylinder Type', sortable: true, filterable: true },
    { key: 'Initial_Qty', label: 'Initial Qty', sortable: true },
    { key: 'Received', label: 'Received', sortable: true },
    { key: 'Issued', label: 'Issued', sortable: true },
    { key: 'Available', label: 'Available', sortable: true },
    { key: 'Safety_Rechecked', label: 'Safety Checked', render: (value: boolean) => value ? 'Yes' : 'No' },
    { key: 'Agent_ID_Masked', label: 'Agent', sortable: true }
  ];

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Inventory Analytics</h2>
          <p className="text-muted-foreground">Inventory management and waterfall analysis</p>
        </div>
        <div className="text-center py-8 text-muted-foreground">Loading inventory data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Inventory Analytics</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Inventory management and waterfall analysis</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Inventory"
          value="15,000"
          icon={Package}
        />
        <KPICard
          title="Turnover Rate"
          value="4.2x"
          icon={TrendingUp}
        />
        <KPICard
          title="Stock-out Days"
          value="3"
          icon={AlertTriangle}
        />
        <KPICard
          title="Safety Compliance"
          value="96.8%"
          icon={CheckCircle}
        />
      </div>

      {/* Data Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Inventory Data</CardTitle>
          <ExportCsv data={inventoryData} filename="inventory_data" />
        </CardHeader>
        <CardContent>
          <DataTable
            data={inventoryData}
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

export default AnalyticsInventory;
