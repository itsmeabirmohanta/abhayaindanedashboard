// Excel file processing utilities
import * as XLSX from 'xlsx';
import { HeaderNormalizer } from './headerNormalizer';
import { DataQualityChecker } from './dataQuality';
import { 
  SalesRecord, 
  DeliveryRecord, 
  InventoryRecord, 
  ComplaintRecord, 
  StaffRecord, 
  DriverRecord,
  AnalyticsDataset,
  DataQualityReport 
} from './types';

export class ExcelProcessor {
  static readonly MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  static readonly SUPPORTED_MIME_TYPES = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'application/vnd.ms-excel.sheet.macroEnabled.12'
  ];

  static validateFile(file: File): { valid: boolean; error?: string } {
    // Check file size
    if (file.size > this.MAX_FILE_SIZE) {
      return { valid: false, error: 'File size exceeds 5MB limit' };
    }

    // Check MIME type
    if (!this.SUPPORTED_MIME_TYPES.includes(file.type)) {
      return { valid: false, error: 'Invalid file type. Please upload an Excel file (.xlsx, .xls)' };
    }

    return { valid: true };
  }

  static async processFile(file: File): Promise<{
    data: Record<string, unknown>[];
    headers: string[];
    normalizedHeaders: string[];
    qualityReport: DataQualityReport;
    preview: Record<string, unknown>[];
  }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          if (!data) {
            reject(new Error('Failed to read file'));
            return;
          }

          const workbook = XLSX.read(data, { type: 'array' });
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          
          // Convert to JSON
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
          
          if (jsonData.length === 0) {
            reject(new Error('File is empty'));
            return;
          }

          // Extract headers and data
          const headers = jsonData[0] as string[];
          const dataRows = jsonData.slice(1) as unknown[][];
          
          // Convert rows to objects
          const dataObjects = dataRows.map(row => {
            const obj: Record<string, unknown> = {};
            headers.forEach((header, index) => {
              obj[header] = row[index];
            });
            return obj;
          });

          // Normalize headers
          const normalizedHeaders = HeaderNormalizer.normalizeHeaders(headers);
          
          // Create normalized data objects
          const normalizedData = dataObjects.map(row => {
            const obj: Record<string, unknown> = {};
            headers.forEach((originalHeader, index) => {
              const normalizedHeader = normalizedHeaders[index];
              obj[normalizedHeader] = row[originalHeader];
            });
            return obj;
          });

          // Generate quality report
          const qualityReport = DataQualityChecker.checkDataQuality(
            normalizedData, 
            normalizedHeaders
          );

          // Get preview (first 10 rows)
          const preview = normalizedData.slice(0, 10);

          resolve({
            data: normalizedData,
            headers,
            normalizedHeaders,
            qualityReport,
            preview
          });
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };

      reader.readAsArrayBuffer(file);
    });
  }

  static async processSalesFile(file: File): Promise<{
    data: SalesRecord[];
    qualityReport: DataQualityReport;
    preview: SalesRecord[];
  }> {
    const result = await this.processFile(file);
    const salesData = result.data as SalesRecord[];
    
    // Clean and validate sales data
    const cleanedData = DataQualityChecker.cleanData(salesData, [
      'Sale_ID', 'Date', 'Consumer_ID_Masked', 'Cylinder_Type', 
      'Quantity', 'Sale_Amount', 'Payment_Mode', 'Distributor_ID_Masked', 'Agent_ID_Masked'
    ]);

    // Remove duplicates
    const uniqueData = DataQualityChecker.removeDuplicates(cleanedData, 'Sale_ID');

    return {
      data: uniqueData,
      qualityReport: result.qualityReport,
      preview: uniqueData.slice(0, 10)
    };
  }

  static async processDeliveryFile(file: File): Promise<{
    data: DeliveryRecord[];
    qualityReport: DataQualityReport;
    preview: DeliveryRecord[];
  }> {
    const result = await this.processFile(file);
    const deliveryData = result.data as DeliveryRecord[];
    
    // Clean and validate delivery data
    const cleanedData = DataQualityChecker.cleanData(deliveryData, [
      'Delivery_ID', 'Booking_Date', 'Delivery_Date', 'Status', 
      'OTP_Verified', 'Location', 'Delivery_Agent_ID_Masked', 
      'Delivery_Route_ID', 'Feedback_Rating'
    ]);

    // Convert OTP_Verified to boolean
    cleanedData.forEach(record => {
      if (typeof record.OTP_Verified === 'string') {
        record.OTP_Verified = record.OTP_Verified.toLowerCase() === 'true' || 
                             record.OTP_Verified === '1' || 
                             record.OTP_Verified === 'yes';
      }
    });

    // Remove duplicates
    const uniqueData = DataQualityChecker.removeDuplicates(cleanedData, 'Delivery_ID');

    return {
      data: uniqueData,
      qualityReport: result.qualityReport,
      preview: uniqueData.slice(0, 10)
    };
  }

  static async processInventoryFile(file: File): Promise<{
    data: InventoryRecord[];
    qualityReport: DataQualityReport;
    preview: InventoryRecord[];
  }> {
    const result = await this.processFile(file);
    const inventoryData = result.data as InventoryRecord[];
    
    // Clean and validate inventory data
    const cleanedData = DataQualityChecker.cleanData(inventoryData, [
      'Date', 'Batch_ID', 'Cylinder_Type', 'Initial_Qty', 
      'Received', 'Issued', 'Available', 'Safety_Rechecked', 'Agent_ID_Masked'
    ]);

    // Convert Safety_Rechecked to boolean
    cleanedData.forEach(record => {
      if (typeof record.Safety_Rechecked === 'string') {
        record.Safety_Rechecked = record.Safety_Rechecked.toLowerCase() === 'true' || 
                                 record.Safety_Rechecked === '1' || 
                                 record.Safety_Rechecked === 'yes';
      }
    });

    // Remove duplicates
    const uniqueData = DataQualityChecker.removeDuplicates(cleanedData, 'Batch_ID');

    return {
      data: uniqueData,
      qualityReport: result.qualityReport,
      preview: uniqueData.slice(0, 10)
    };
  }

  static async processComplaintFile(file: File): Promise<{
    data: ComplaintRecord[];
    qualityReport: DataQualityReport;
    preview: ComplaintRecord[];
  }> {
    const result = await this.processFile(file);
    const complaintData = result.data as ComplaintRecord[];
    
    // Clean and validate complaint data
    const cleanedData = DataQualityChecker.cleanData(complaintData, [
      'Complaint_ID', 'Consumer_ID_Masked', 'Date_Received', 'Complaint_Type',
      'Description', 'Status', 'Resolution_Date', 'Handling_Agent_ID_Masked', 'Feedback'
    ]);

    // Remove duplicates
    const uniqueData = DataQualityChecker.removeDuplicates(cleanedData, 'Complaint_ID');

    return {
      data: uniqueData,
      qualityReport: result.qualityReport,
      preview: uniqueData.slice(0, 10)
    };
  }

  static async processStaffFile(file: File): Promise<{
    data: StaffRecord[];
    qualityReport: DataQualityReport;
    preview: StaffRecord[];
  }> {
    const result = await this.processFile(file);
    const staffData = result.data as StaffRecord[];
    
    // Clean and validate staff data
    const cleanedData = DataQualityChecker.cleanData(staffData, [
      'Staff_ID_Masked', 'Name', 'Role', 'Date_Joined',
      'Phone_Masked', 'Aadhaar_Masked', 'Email_Masked'
    ]);

    // Remove duplicates
    const uniqueData = DataQualityChecker.removeDuplicates(cleanedData, 'Staff_ID_Masked');

    return {
      data: uniqueData,
      qualityReport: result.qualityReport,
      preview: uniqueData.slice(0, 10)
    };
  }

  static async processDriverFile(file: File): Promise<{
    data: DriverRecord[];
    qualityReport: DataQualityReport;
    preview: DriverRecord[];
  }> {
    const result = await this.processFile(file);
    const driverData = result.data as DriverRecord[];
    
    // Clean and validate driver data
    const cleanedData = DataQualityChecker.cleanData(driverData, [
      'Driver_ID_Masked', 'Name', 'License_No_Masked', 
      'Vehicle_No', 'Phone_Masked', 'Date_Joined'
    ]);

    // Remove duplicates
    const uniqueData = DataQualityChecker.removeDuplicates(cleanedData, 'Driver_ID_Masked');

    return {
      data: uniqueData,
      qualityReport: result.qualityReport,
      preview: uniqueData.slice(0, 10)
    };
  }

  static exportToCSV(data: Record<string, unknown>[], filename: string): void {
    if (data.length === 0) return;

    const headers = Object.keys(data[0]);
    const csvContent = [
      headers.join(','),
      ...data.map(row => 
        headers.map(header => {
          const value = row[header];
          // Escape commas and quotes
          if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
            return `"${value.replace(/"/g, '""')}"`;
          }
          return value;
        }).join(',')
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
}
