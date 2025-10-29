// Staff Analytics page
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/analytics/DataTable";
import { ExportCsv } from "@/components/analytics/ExportCsv";
import { KPICard } from "@/components/analytics/KPICard";
import { StaffRecord } from "@/lib/analytics/types";
import { Users, UserCheck, Calendar, Phone } from "lucide-react";

const AnalyticsStaff = () => {
  const [staffData, setStaffData] = useState<StaffRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Mock staff data
      const mockData: StaffRecord[] = [
        {
          Staff_ID_Masked: 'S***001',
          Name: 'John Doe',
          Role: 'Delivery Agent',
          Date_Joined: '2025-01-15',
          Phone_Masked: '***-***-1234',
          Aadhaar_Masked: '****-****-5678',
          Email_Masked: 'j***@example.com'
        }
      ];
      setStaffData(mockData);
    } catch (error) {
      console.error('Error loading staff data:', error);
    } finally {
      setLoading(false);
    }
  };

  const tableColumns = [
    { key: 'Staff_ID_Masked', label: 'Staff ID', sortable: true },
    { key: 'Name', label: 'Name', sortable: true },
    { key: 'Role', label: 'Role', sortable: true, filterable: true },
    { key: 'Date_Joined', label: 'Date Joined', sortable: true },
    { key: 'Phone_Masked', label: 'Phone', sortable: true },
    { key: 'Email_Masked', label: 'Email', sortable: true }
  ];

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Staff Analytics</h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Staff roster and management</p>
        </div>
        <div className="text-center py-8 text-muted-foreground">Loading staff data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Staff Analytics</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Staff roster and management</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Staff"
          value={staffData.length.toLocaleString()}
          icon={Users}
        />
        <KPICard
          title="Active Staff"
          value={staffData.length.toLocaleString()}
          icon={UserCheck}
        />
        <KPICard
          title="New Hires (30d)"
          value="3"
          icon={Calendar}
        />
        <KPICard
          title="Contact Coverage"
          value="100%"
          icon={Phone}
        />
      </div>

      {/* Data Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Staff Roster</CardTitle>
          <ExportCsv data={staffData} filename="staff_data" />
        </CardHeader>
        <CardContent>
          <DataTable
            data={staffData}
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

export default AnalyticsStaff;
