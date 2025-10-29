// Complaints Analytics page
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/analytics/DataTable";
import { ExportCsv } from "@/components/analytics/ExportCsv";
import { KPICard } from "@/components/analytics/KPICard";
import { ComplaintRecord } from "@/lib/analytics/types";
import { AlertTriangle, Clock, CheckCircle, MessageSquare } from "lucide-react";

const AnalyticsComplaints = () => {
  const [complaintData, setComplaintData] = useState<ComplaintRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      // Mock complaint data
      const mockData: ComplaintRecord[] = [
        {
          Complaint_ID: 'C001',
          Consumer_ID_Masked: 'C***123',
          Date_Received: '2025-09-10',
          Complaint_Type: 'Delivery Delay',
          Description: 'Late delivery',
          Status: 'Resolved',
          Resolution_Date: '2025-09-12',
          Handling_Agent_ID_Masked: 'A***001',
          Feedback: 'Satisfied'
        }
      ];
      setComplaintData(mockData);
    } catch (error) {
      console.error('Error loading complaint data:', error);
    } finally {
      setLoading(false);
    }
  };

  const tableColumns = [
    { key: 'Complaint_ID', label: 'Complaint ID', sortable: true },
    { key: 'Date_Received', label: 'Date Received', sortable: true },
    { key: 'Complaint_Type', label: 'Type', sortable: true, filterable: true },
    { key: 'Description', label: 'Description' },
    { key: 'Status', label: 'Status', sortable: true, filterable: true },
    { key: 'Resolution_Date', label: 'Resolution Date', sortable: true },
    { key: 'Handling_Agent_ID_Masked', label: 'Handling Agent', sortable: true },
    { key: 'Feedback', label: 'Feedback', sortable: true }
  ];

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Complaints Analytics</h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Complaint tracking and resolution analysis</p>
        </div>
        <div className="text-center py-8 text-muted-foreground">Loading complaint data...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Complaints Analytics</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Complaint tracking and resolution analysis</p>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Complaints"
          value={complaintData.length.toLocaleString()}
          icon={AlertTriangle}
        />
        <KPICard
          title="Resolution Rate"
          value="85.2%"
          icon={CheckCircle}
        />
        <KPICard
          title="Avg Resolution Time"
          value="18.5h"
          icon={Clock}
        />
        <KPICard
          title="Satisfaction Rate"
          value="78.3%"
          icon={MessageSquare}
        />
      </div>

      {/* Data Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Complaint Data</CardTitle>
          <ExportCsv data={complaintData} filename="complaint_data" />
        </CardHeader>
        <CardContent>
          <DataTable
            data={complaintData}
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

export default AnalyticsComplaints;
