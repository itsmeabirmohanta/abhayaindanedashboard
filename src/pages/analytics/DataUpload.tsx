// Data Upload page for Excel files
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileUpload } from "@/components/analytics/FileUpload";
import { AnalyticsService } from "@/lib/analytics/service";
import { 
  FileSpreadsheet, 
  Upload, 
  CheckCircle, 
  AlertTriangle,
  Info
} from "lucide-react";

const DataUpload = () => {
  const [analyticsService] = useState(() => new AnalyticsService());
  const [uploadedFiles, setUploadedFiles] = useState<Record<string, boolean>>({});

  const handleFileProcessed = (data: Record<string, unknown>[], filename: string) => {
    // Determine file type based on filename
    let fileType: keyof typeof uploadedFiles = 'sales';
    if (filename.toLowerCase().includes('delivery')) fileType = 'deliveries';
    else if (filename.toLowerCase().includes('inventory')) fileType = 'inventory';
    else if (filename.toLowerCase().includes('complaint')) fileType = 'complaints';
    else if (filename.toLowerCase().includes('staff')) fileType = 'staff';
    else if (filename.toLowerCase().includes('driver')) fileType = 'drivers';

    // Update uploaded files status
    setUploadedFiles(prev => ({ ...prev, [fileType]: true }));

    // Update analytics service with new data
    analyticsService.setDataset({ [fileType]: data });
  };

  const expectedSchemas = {
    sales: [
      'Sale_ID', 'Date', 'Consumer_ID_Masked', 'Cylinder_Type', 
      'Quantity', 'Sale_Amount', 'Payment_Mode', 'Distributor_ID_Masked', 'Agent_ID_Masked'
    ],
    deliveries: [
      'Delivery_ID', 'Booking_Date', 'Delivery_Date', 'Status', 
      'OTP_Verified', 'Location', 'Delivery_Agent_ID_Masked', 
      'Delivery_Route_ID', 'Feedback_Rating'
    ],
    inventory: [
      'Date', 'Batch_ID', 'Cylinder_Type', 'Initial_Qty', 
      'Received', 'Issued', 'Available', 'Safety_Rechecked', 'Agent_ID_Masked'
    ],
    complaints: [
      'Complaint_ID', 'Consumer_ID_Masked', 'Date_Received', 'Complaint_Type',
      'Description', 'Status', 'Resolution_Date', 'Handling_Agent_ID_Masked', 'Feedback'
    ],
    staff: [
      'Staff_ID_Masked', 'Name', 'Role', 'Date_Joined',
      'Phone_Masked', 'Aadhaar_Masked', 'Email_Masked'
    ],
    drivers: [
      'Driver_ID_Masked', 'Name', 'License_No_Masked', 
      'Vehicle_No', 'Phone_Masked', 'Date_Joined'
    ]
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Data Upload</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Upload Excel files to populate analytics data</p>
      </div>

      {/* Upload Instructions */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          Upload Excel files (.xlsx, .xls) up to 5MB each. The system will automatically 
          detect column headers and validate data quality. Supported datasets: Sales, 
          Deliveries, Inventory, Complaints, Staff Roster, and Driver Data.
        </AlertDescription>
      </Alert>

      {/* Upload Status */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(uploadedFiles).map(([type, uploaded]) => (
          <Card key={type}>
            <CardContent className="flex items-center gap-3 p-4">
              {uploaded ? (
                <CheckCircle className="h-5 w-5 text-green-600" />
              ) : (
                <AlertTriangle className="h-5 w-5 text-orange-600" />
              )}
              <div>
                <p className="font-medium capitalize">{type} Data</p>
                <p className="text-sm text-muted-foreground">
                  {uploaded ? 'Uploaded' : 'Not uploaded'}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* File Upload Tabs */}
      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="sales">Sales</TabsTrigger>
          <TabsTrigger value="deliveries">Deliveries</TabsTrigger>
          <TabsTrigger value="inventory">Inventory</TabsTrigger>
          <TabsTrigger value="complaints">Complaints</TabsTrigger>
          <TabsTrigger value="staff">Staff</TabsTrigger>
          <TabsTrigger value="drivers">Drivers</TabsTrigger>
        </TabsList>

        <TabsContent value="sales">
          <FileUpload
            onFileProcessed={(data) => handleFileProcessed(data, 'sales')}
            expectedSchema={expectedSchemas.sales}
            fileType="sales"
          />
        </TabsContent>

        <TabsContent value="deliveries">
          <FileUpload
            onFileProcessed={(data) => handleFileProcessed(data, 'deliveries')}
            expectedSchema={expectedSchemas.deliveries}
            fileType="deliveries"
          />
        </TabsContent>

        <TabsContent value="inventory">
          <FileUpload
            onFileProcessed={(data) => handleFileProcessed(data, 'inventory')}
            expectedSchema={expectedSchemas.inventory}
            fileType="inventory"
          />
        </TabsContent>

        <TabsContent value="complaints">
          <FileUpload
            onFileProcessed={(data) => handleFileProcessed(data, 'complaints')}
            expectedSchema={expectedSchemas.complaints}
            fileType="complaints"
          />
        </TabsContent>

        <TabsContent value="staff">
          <FileUpload
            onFileProcessed={(data) => handleFileProcessed(data, 'staff')}
            expectedSchema={expectedSchemas.staff}
            fileType="staff"
          />
        </TabsContent>

        <TabsContent value="drivers">
          <FileUpload
            onFileProcessed={(data) => handleFileProcessed(data, 'drivers')}
            expectedSchema={expectedSchemas.drivers}
            fileType="drivers"
          />
        </TabsContent>
      </Tabs>

      {/* Expected File Formats */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Expected File Formats
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <h4 className="font-medium">Sales Data (ap_lpg_sales_sep10_oct16_2025.xlsx)</h4>
              <p className="text-sm text-muted-foreground">
                Columns: Sale_ID, Date, Consumer_ID_Masked, Cylinder_Type, Quantity, 
                Sale_Amount, Payment_Mode, Distributor_ID_Masked, Agent_ID_Masked
              </p>
            </div>
            <div>
              <h4 className="font-medium">Delivery Data (deliveries_sep10_oct16_2025_andhra_pradesh.xlsx)</h4>
              <p className="text-sm text-muted-foreground">
                Columns: Delivery_ID, Booking_Date, Delivery_Date, Status, OTP_Verified, 
                Location, Delivery_Agent_ID_Masked, Delivery_Route_ID, Feedback_Rating
              </p>
            </div>
            <div>
              <h4 className="font-medium">Inventory Data (inventory_ap_andhra_pradesh_sep10_oct16_2025.xlsx)</h4>
              <p className="text-sm text-muted-foreground">
                Columns: Date, Batch_ID, Cylinder_Type, Initial_Qty, Received, 
                Issued, Available, Safety_Rechecked, Agent_ID_Masked
              </p>
            </div>
            <div>
              <h4 className="font-medium">Complaint Data (complaints_sep10_oct16_2025_andhra_pradesh.xlsx)</h4>
              <p className="text-sm text-muted-foreground">
                Columns: Complaint_ID, Consumer_ID_Masked, Date_Received, Complaint_Type, 
                Description, Status, Resolution_Date, Handling_Agent_ID_Masked, Feedback
              </p>
            </div>
            <div>
              <h4 className="font-medium">Staff Data (staff_roster_sep10_oct16_2025_ap.xlsx)</h4>
              <p className="text-sm text-muted-foreground">
                Columns: Staff_ID_Masked, Name, Role, Date_Joined, Phone_Masked, 
                Aadhaar_Masked, Email_Masked
              </p>
            </div>
            <div>
              <h4 className="font-medium">Driver Data (drivers_ap_andhra_pradesh_sep10_oct16_2025.xlsx)</h4>
              <p className="text-sm text-muted-foreground">
                Columns: Driver_ID_Masked, Name, License_No_Masked, Vehicle_No, 
                Phone_Masked, Date_Joined
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default DataUpload;
