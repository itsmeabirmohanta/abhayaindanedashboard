// Admin Data Import Page
// Secure, admin-only data import flow with schema validation, progress tracking, and audit logs

import { useState, useCallback, useEffect } from 'react';
import { useDropzone } from 'react-dropzone';
import { Upload, FileCheck, AlertCircle, CheckCircle2, XCircle, Download, Loader2 } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer';
import { useToast } from '@/hooks/use-toast';
import { DataImportService, type ImportResult, type SchemaValidation, type SourceDataset } from '@/lib/dataImport/service';

const EXPECTED_FILES = [
  { name: 'ap_lpg_sales_sep10_oct16_2025.xlsx', dataset: 'sales' as SourceDataset },
  { name: 'deliveries_sep10_oct16_2025_andhra_pradesh.xlsx', dataset: 'deliveries' as SourceDataset },
  { name: 'inventory_ap_andhra_pradesh_sep10_oct16_2025.xlsx', dataset: 'inventory' as SourceDataset },
  { name: 'complaints_sep10_oct16_2025_andhra_pradesh.xlsx', dataset: 'complaints' as SourceDataset },
  { name: 'staff_roster_sep10_oct16_2025_ap.xlsx', dataset: 'staff' as SourceDataset },
  { name: 'drivers_ap_andhra_pradesh_sep10_oct16_2025.xlsx', dataset: 'drivers' as SourceDataset },
];

interface FileState {
  file: File | null;
  schemaValidation: SchemaValidation | null;
  status: 'idle' | 'validating' | 'valid' | 'invalid' | 'importing' | 'completed' | 'error';
  progress: number;
  result: ImportResult | null;
  error: string | null;
}

const AdminDataImport = () => {
  const { toast } = useToast();
  const [files, setFiles] = useState<Map<SourceDataset, FileState>>(new Map());
  const [currentImport, setCurrentImport] = useState<SourceDataset | null>(null);
  const [allowReimport, setAllowReimport] = useState(false);
  const [resultsDrawerOpen, setResultsDrawerOpen] = useState(false);
  const [activeResult, setActiveResult] = useState<{ dataset: SourceDataset; result: ImportResult } | null>(null);

  // Initialize file states
  const initializeFiles = useCallback(() => {
    const newFiles = new Map<SourceDataset, FileState>();
    EXPECTED_FILES.forEach(({ dataset }) => {
      newFiles.set(dataset, {
        file: null,
        schemaValidation: null,
        status: 'idle',
        progress: 0,
        result: null,
        error: null
      });
    });
    setFiles(newFiles);
  }, []);

  useEffect(() => {
    initializeFiles();
  }, [initializeFiles]);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    // Detect dataset from filename
    const detected = DataImportService.detectDataset(file.name) || 
                     EXPECTED_FILES.find(f => f.name.toLowerCase() === file.name.toLowerCase())?.dataset;

    if (!detected) {
      toast({
        variant: 'destructive',
        title: 'Unknown file',
        description: 'Could not detect dataset type from filename. Please use one of the expected file names.'
      });
      return;
    }

    // Validate file
    const validation = DataImportService.validateFile(file);
    if (!validation.valid) {
      toast({
        variant: 'destructive',
        title: 'Invalid file',
        description: validation.error
      });
      return;
    }

    // Update file state
    setFiles(prev => {
      const newFiles = new Map(prev);
      const state = newFiles.get(detected) || {
        file: null,
        schemaValidation: null,
        status: 'idle' as const,
        progress: 0,
        result: null,
        error: null
      };
      newFiles.set(detected, {
        ...state,
        file,
        status: 'validating',
        error: null
      });
      return newFiles;
    });

    // Validate schema
    try {
      const parsed = await DataImportService.parseExcelFile(file);
      const schemaValidation = DataImportService.validateSchema(parsed.normalizedHeaders, detected);

      setFiles(prev => {
        const newFiles = new Map(prev);
        const state = newFiles.get(detected)!;
        newFiles.set(detected, {
          ...state,
          schemaValidation,
          status: schemaValidation.missing.length === 0 ? 'valid' : 'invalid'
        });
        return newFiles;
      });

      if (schemaValidation.missing.length > 0) {
        toast({
          variant: 'destructive',
          title: 'Schema mismatch',
          description: `Missing required columns: ${schemaValidation.missing.join(', ')}`
        });
      } else {
        toast({
          title: 'File validated',
          description: `Schema matches for ${detected} dataset`
        });
      }
    } catch (error) {
      setFiles(prev => {
        const newFiles = new Map(prev);
        const state = newFiles.get(detected)!;
        newFiles.set(detected, {
          ...state,
          status: 'error',
          error: error instanceof Error ? error.message : 'Failed to validate schema'
        });
        return newFiles;
      });
    }
  }, [toast]);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.ms-excel': ['.xls']
    },
    maxFiles: 1,
    multiple: false
  });

  const handleImport = async (dataset: SourceDataset) => {
    const fileState = files.get(dataset);
    if (!fileState || !fileState.file || fileState.status !== 'valid') {
      toast({
        variant: 'destructive',
        title: 'Invalid file',
        description: 'Please select and validate a file first'
      });
      return;
    }

    setCurrentImport(dataset);
    setFiles(prev => {
      const newFiles = new Map(prev);
      const state = newFiles.get(dataset)!;
      newFiles.set(dataset, {
        ...state,
        status: 'importing',
        progress: 10
      });
      return newFiles;
    });

    try {
      const result = await DataImportService.importFile(fileState.file!, dataset, allowReimport);

      setFiles(prev => {
        const newFiles = new Map(prev);
        const state = newFiles.get(dataset)!;
        newFiles.set(dataset, {
          ...state,
          status: result.status === 'completed' ? 'completed' : result.status === 'partial' ? 'completed' : 'error',
          progress: 100,
          result
        });
        return newFiles;
      });

      setActiveResult({ dataset, result });
      setResultsDrawerOpen(true);

      toast({
        title: 'Import completed',
        description: `Inserted: ${result.rowsInserted}, Updated: ${result.rowsUpdated}, Skipped: ${result.rowsSkipped}`
      });
    } catch (error) {
      setFiles(prev => {
        const newFiles = new Map(prev);
        const state = newFiles.get(dataset)!;
        newFiles.set(dataset, {
          ...state,
          status: 'error',
          error: error instanceof Error ? error.message : 'Import failed'
        });
        return newFiles;
      });

      toast({
        variant: 'destructive',
        title: 'Import failed',
        description: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    } finally {
      setCurrentImport(null);
    }
  };

  const handleImportAll = async () => {
    const validFiles = Array.from(files.entries()).filter(([_, state]) => 
      state.file && state.status === 'valid'
    );

    if (validFiles.length === 0) {
      toast({
        variant: 'destructive',
        title: 'No valid files',
        description: 'Please validate at least one file before importing'
      });
      return;
    }

    for (const [dataset] of validFiles) {
      await handleImport(dataset);
      // Small delay between imports
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  };

  const exportErrorsToCSV = (result: ImportResult) => {
    if (!result.errors || result.errors.length === 0) return;

    const csvRows = [
      ['Row', 'Error', 'Field', 'Value'],
      ...result.errors.map(e => [
        e.row.toString(),
        e.error,
        e.field || '',
        e.value ? String(e.value) : ''
      ])
    ];

    const csvContent = csvRows.map(row => 
      row.map(cell => {
        const str = String(cell);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      }).join(',')
    ).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `import_errors_${Date.now()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: FileState['status']) => {
    switch (status) {
      case 'valid':
        return <Badge variant="default" className="bg-green-500"><CheckCircle2 className="w-3 h-3 mr-1" />Match</Badge>;
      case 'invalid':
        return <Badge variant="destructive"><XCircle className="w-3 h-3 mr-1" />Missing</Badge>;
      case 'importing':
        return <Badge variant="secondary"><Loader2 className="w-3 h-3 mr-1 animate-spin" />Importing</Badge>;
      case 'completed':
        return <Badge variant="default" className="bg-blue-500"><CheckCircle2 className="w-3 h-3 mr-1" />Done</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Error</Badge>;
      default:
        return <Badge variant="outline">Pending</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Data Import</h2>
        <p className="text-muted-foreground mt-1">
          Securely import Excel workbooks with automatic schema validation and audit logging
        </p>
      </div>

      <Alert>
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Only Excel files (.xlsx) up to 5MB are accepted. Files are validated against expected schemas before import.
          Duplicate files (by SHA-256 hash) are automatically detected unless re-import is enabled.
        </AlertDescription>
      </Alert>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="allow-reimport"
            checked={allowReimport}
            onChange={(e) => setAllowReimport(e.target.checked)}
            className="rounded"
          />
          <label htmlFor="allow-reimport" className="text-sm">
            Allow re-import of duplicate files
          </label>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Upload Files</CardTitle>
          <CardDescription>
            Drag and drop Excel files or click to browse
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
              isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25'
            }`}
          >
            <input {...getInputProps()} />
            <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              {isDragActive ? 'Drop the file here' : 'Drag & drop an Excel file here, or click to select'}
            </p>
            <p className="text-xs text-muted-foreground mt-2">
              Maximum file size: 5MB • XLSX format only
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Expected Files</h3>
          <Button onClick={handleImportAll} disabled={currentImport !== null}>
            Import All Valid
          </Button>
        </div>

        {EXPECTED_FILES.map(({ name, dataset }) => {
          const fileState = files.get(dataset);
          if (!fileState) return null;

          return (
            <Card key={dataset}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <FileCheck className="w-5 h-5 text-muted-foreground" />
                      <span className="font-medium">{name}</span>
                      {getStatusBadge(fileState.status)}
                    </div>
                    
                    {fileState.file && (
                      <div className="ml-8 space-y-2">
                        <p className="text-sm text-muted-foreground">
                          File: {fileState.file.name} ({(fileState.file.size / 1024).toFixed(2)} KB)
                        </p>
                        
                        {fileState.schemaValidation && (
                          <div className="flex items-center gap-2 text-xs">
                            <span className="text-green-600">
                              Match: {fileState.schemaValidation.matches.length}
                            </span>
                            {fileState.schemaValidation.missing.length > 0 && (
                              <span className="text-red-600">
                                Missing: {fileState.schemaValidation.missing.join(', ')}
                              </span>
                            )}
                          </div>
                        )}

                        {fileState.status === 'importing' && (
                          <div className="space-y-2">
                            <Progress value={fileState.progress} className="w-full" />
                            <p className="text-xs text-muted-foreground">Importing...</p>
                          </div>
                        )}

                        {fileState.result && (
                          <div className="space-y-1 text-xs">
                            <p className="text-green-600">
                              ✓ Inserted: {fileState.result.rowsInserted} | Updated: {fileState.result.rowsUpdated}
                            </p>
                            {fileState.result.rowsSkipped > 0 && (
                              <p className="text-yellow-600">
                                ⚠ Skipped: {fileState.result.rowsSkipped}
                              </p>
                            )}
                            {fileState.result.errors.length > 0 && (
                              <p className="text-red-600">
                                ✗ Errors: {fileState.result.errors.length}
                              </p>
                            )}
                          </div>
                        )}

                        {fileState.error && (
                          <Alert variant="destructive" className="mt-2">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription className="text-xs">{fileState.error}</AlertDescription>
                          </Alert>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {fileState.status === 'valid' && (
                      <Button
                        size="sm"
                        onClick={() => handleImport(dataset)}
                        disabled={currentImport !== null}
                      >
                        Import
                      </Button>
                    )}
                    {fileState.result && fileState.result.errors.length > 0 && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => exportErrorsToCSV(fileState.result!)}
                      >
                        <Download className="w-4 h-4 mr-2" />
                        Export Errors
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <Drawer open={resultsDrawerOpen} onOpenChange={setResultsDrawerOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Import Results</DrawerTitle>
            <DrawerDescription>
              Detailed results for {activeResult?.dataset} dataset
            </DrawerDescription>
          </DrawerHeader>
          <div className="p-6 space-y-4">
            {activeResult && (
              <>
                <div className="grid grid-cols-3 gap-4">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-green-600">{activeResult.result.rowsInserted}</p>
                        <p className="text-sm text-muted-foreground">Rows Inserted</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-blue-600">{activeResult.result.rowsUpdated}</p>
                        <p className="text-sm text-muted-foreground">Rows Updated</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-yellow-600">{activeResult.result.rowsSkipped}</p>
                        <p className="text-sm text-muted-foreground">Rows Skipped</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {activeResult.result.errors.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span>Errors ({activeResult.result.errors.length})</span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => exportErrorsToCSV(activeResult.result)}
                        >
                          <Download className="w-4 h-4 mr-2" />
                          Export CSV
                        </Button>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="max-h-96 overflow-y-auto space-y-2">
                        {activeResult.result.errors.slice(0, 100).map((error, idx) => (
                          <Alert key={idx} variant="destructive">
                            <AlertDescription className="text-xs">
                              Row {error.row}: {error.error}
                              {error.field && ` (Field: ${error.field})`}
                              {error.value && ` (Value: ${String(error.value)})`}
                            </AlertDescription>
                          </Alert>
                        ))}
                        {activeResult.result.errors.length > 100 && (
                          <p className="text-xs text-muted-foreground text-center">
                            Showing first 100 of {activeResult.result.errors.length} errors
                          </p>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
};

export default AdminDataImport;

