// File upload component for Excel files
import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { 
  Upload, 
  FileSpreadsheet, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Trash2
} from "lucide-react";
import { ExcelProcessor } from "@/lib/analytics/excelProcessor";
import { CsvXlsxPreview } from "./CsvXlsxPreview";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface FileUploadProps {
  onFileProcessed: (data: Record<string, unknown>[], filename: string) => void;
  expectedSchema: string[];
  fileType: 'sales' | 'deliveries' | 'inventory' | 'complaints' | 'staff' | 'drivers';
  className?: string;
}

export function FileUpload({
  onFileProcessed,
  expectedSchema,
  fileType,
  className
}: FileUploadProps) {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [processedData, setProcessedData] = useState<{
    data: Record<string, unknown>[];
    headers: string[];
    normalizedHeaders: string[];
    qualityReport: DataQualityReport;
    preview: Record<string, unknown>[];
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    // Validate file
    const validation = ExcelProcessor.validateFile(file);
    if (!validation.valid) {
      setError(validation.error || 'Invalid file');
      toast({
        variant: "destructive",
        title: "Upload Error",
        description: validation.error
      });
      return;
    }

    setUploadedFile(file);
    setError(null);
    setProcessing(true);
    setProgress(0);

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 100);

      let result;
      switch (fileType) {
        case 'sales':
          result = await ExcelProcessor.processSalesFile(file);
          break;
        case 'deliveries':
          result = await ExcelProcessor.processDeliveryFile(file);
          break;
        case 'inventory':
          result = await ExcelProcessor.processInventoryFile(file);
          break;
        case 'complaints':
          result = await ExcelProcessor.processComplaintFile(file);
          break;
        case 'staff':
          result = await ExcelProcessor.processStaffFile(file);
          break;
        case 'drivers':
          result = await ExcelProcessor.processDriverFile(file);
          break;
        default:
          throw new Error('Unknown file type');
      }

      clearInterval(progressInterval);
      setProgress(100);

      setProcessedData(result);
      onFileProcessed(result.data, file.name);

      toast({
        title: "File Processed Successfully",
        description: `Processed ${result.data.length} records from ${file.name}`
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process file');
      toast({
        variant: "destructive",
        title: "Processing Error",
        description: err instanceof Error ? err.message : 'Failed to process file'
      });
    } finally {
      setProcessing(false);
    }
  }, [fileType, onFileProcessed, toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls'],
      'application/vnd.ms-excel.sheet.macroEnabled.12': ['.xlsm']
    },
    maxFiles: 1,
    maxSize: ExcelProcessor.MAX_FILE_SIZE
  });

  const clearFile = () => {
    setUploadedFile(null);
    setProcessedData(null);
    setError(null);
    setProgress(0);
  };

  const getFileTypeLabel = () => {
    const labels = {
      sales: 'Sales Data',
      deliveries: 'Delivery Data',
      inventory: 'Inventory Data',
      complaints: 'Complaint Data',
      staff: 'Staff Roster',
      drivers: 'Driver Data'
    };
    return labels[fileType];
  };

  return (
    <div className={cn("space-y-4", className)}>
      {/* Upload Area */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload {getFileTypeLabel()}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!uploadedFile ? (
            <div
              {...getRootProps()}
              className={cn(
                "border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors",
                isDragActive 
                  ? "border-primary bg-primary/5" 
                  : "border-muted-foreground/25 hover:border-primary/50 hover:bg-primary/5"
              )}
            >
              <input {...getInputProps()} />
              <FileSpreadsheet className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <div className="space-y-2">
                <p className="text-lg font-medium">
                  {isDragActive ? 'Drop the file here' : 'Drag & drop your Excel file'}
                </p>
                <p className="text-sm text-muted-foreground">
                  or click to browse
                </p>
                <p className="text-xs text-muted-foreground">
                  Supports .xlsx, .xls files up to 5MB
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* File Info */}
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center gap-3">
                  <FileSpreadsheet className="h-8 w-8 text-blue-600" />
                  <div>
                    <p className="font-medium">{uploadedFile.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={clearFile}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>

              {/* Processing Status */}
              {processing && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span>Processing file...</span>
                    <span>{progress}%</span>
                  </div>
                  <Progress value={progress} className="w-full" />
                </div>
              )}

              {/* Error Display */}
              {error && (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* Success Display */}
              {processedData && !processing && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Successfully processed {processedData.data.length} records
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* File Preview */}
      {processedData && (
        <CsvXlsxPreview
          filename={uploadedFile?.name || 'Unknown'}
          headers={processedData.headers || []}
          normalizedHeaders={processedData.normalizedHeaders || []}
          preview={processedData.preview || []}
          qualityReport={processedData.qualityReport}
          expectedSchema={expectedSchema}
          onExport={() => {
            if (processedData.data) {
              ExcelProcessor.exportToCSV(processedData.data, uploadedFile?.name || 'data');
            }
          }}
        />
      )}
    </div>
  );
}
