// CSV/Excel preview component with schema validation
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  FileSpreadsheet,
  Eye,
  Download
} from "lucide-react";
import { DataQualityReport } from "@/lib/analytics/types";
import { cn } from "@/lib/utils";

interface CsvXlsxPreviewProps {
  filename: string;
  headers: string[];
  normalizedHeaders: string[];
  preview: Record<string, unknown>[];
  qualityReport: DataQualityReport;
  expectedSchema: string[];
  onExport?: () => void;
  className?: string;
}

export function CsvXlsxPreview({
  filename,
  headers,
  normalizedHeaders,
  preview,
  qualityReport,
  expectedSchema,
  onExport,
  className
}: CsvXlsxPreviewProps) {
  const [activeTab, setActiveTab] = useState("preview");

  const schemaValidation = {
    matches: expectedSchema.filter(h => normalizedHeaders.includes(h)),
    missing: expectedSchema.filter(h => !normalizedHeaders.includes(h)),
    extra: normalizedHeaders.filter(h => !expectedSchema.includes(h))
  };

  const getQualityScore = (): number => {
    const totalIssues = qualityReport.duplicateRecords + 
                       Object.values(qualityReport.missingValues).reduce((sum, count) => sum + count, 0) +
                       Object.values(qualityReport.outliers).reduce((sum, count) => sum + count, 0);
    
    const maxPossibleIssues = qualityReport.totalRecords * expectedSchema.length;
    return Math.max(0, Math.round((1 - totalIssues / maxPossibleIssues) * 100));
  };

  const qualityScore = getQualityScore();

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-blue-600" />
            <CardTitle className="text-lg">{filename}</CardTitle>
          </div>
          {onExport && (
            <Button variant="outline" size="sm" onClick={onExport}>
              <Download className="h-4 w-4 mr-2" />
              Export Preview
            </Button>
          )}
        </div>
      </CardHeader>
      
      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="preview">Preview</TabsTrigger>
            <TabsTrigger value="schema">Schema</TabsTrigger>
            <TabsTrigger value="quality">Quality</TabsTrigger>
          </TabsList>

          <TabsContent value="preview" className="space-y-4">
            <div className="text-sm text-muted-foreground">
              Showing first {preview.length} rows of {qualityReport.totalRecords} total records
            </div>
            
            <div className="border rounded-md overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    {normalizedHeaders.map((header, index) => (
                      <th key={index} className="px-3 py-2 text-left font-medium">
                        {header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.map((row, rowIndex) => (
                    <tr key={rowIndex} className="border-t">
                      {normalizedHeaders.map((header, colIndex) => (
                        <td key={colIndex} className="px-3 py-2">
                          {row[header] !== null && row[header] !== undefined 
                            ? String(row[header]) 
                            : <span className="text-muted-foreground italic">-</span>
                          }
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </TabsContent>

          <TabsContent value="schema" className="space-y-4">
            <div className="space-y-4">
              {/* Schema Match Status */}
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">Schema Validation:</span>
                <Badge variant={schemaValidation.missing.length === 0 ? "default" : "destructive"}>
                  {schemaValidation.matches.length}/{expectedSchema.length} fields matched
                </Badge>
              </div>

              {/* Matched Fields */}
              {schemaValidation.matches.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-green-600 mb-2 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" />
                    Matched Fields ({schemaValidation.matches.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {schemaValidation.matches.map(field => (
                      <Badge key={field} variant="secondary" className="text-green-700">
                        {field}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Missing Fields */}
              {schemaValidation.missing.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-red-600 mb-2 flex items-center gap-2">
                    <XCircle className="h-4 w-4" />
                    Missing Fields ({schemaValidation.missing.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {schemaValidation.missing.map(field => (
                      <Badge key={field} variant="destructive">
                        {field}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Extra Fields */}
              {schemaValidation.extra.length > 0 && (
                <div>
                  <h4 className="text-sm font-medium text-orange-600 mb-2 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" />
                    Extra Fields ({schemaValidation.extra.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {schemaValidation.extra.map(field => (
                      <Badge key={field} variant="outline" className="text-orange-700">
                        {field}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Header Mapping */}
              <div>
                <h4 className="text-sm font-medium mb-2">Header Mapping</h4>
                <div className="space-y-2 text-sm">
                  {headers.map((original, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <code className="px-2 py-1 bg-muted rounded text-xs">
                        {original}
                      </code>
                      <span className="text-muted-foreground">→</span>
                      <code className="px-2 py-1 bg-muted rounded text-xs">
                        {normalizedHeaders[index]}
                      </code>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="quality" className="space-y-4">
            <div className="space-y-4">
              {/* Quality Score */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Data Quality Score</span>
                <Badge 
                  variant={qualityScore >= 80 ? "default" : qualityScore >= 60 ? "secondary" : "destructive"}
                >
                  {qualityScore}%
                </Badge>
              </div>

              {/* Quality Metrics */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-sm font-medium">Total Records</div>
                  <div className="text-2xl font-bold">{qualityReport.totalRecords.toLocaleString()}</div>
                </div>
                <div className="space-y-2">
                  <div className="text-sm font-medium">Duplicate Records</div>
                  <div className="text-2xl font-bold text-red-600">
                    {qualityReport.duplicateRecords.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* Missing Values */}
              {Object.keys(qualityReport.missingValues).length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Missing Values by Field</h4>
                  <div className="space-y-2">
                    {Object.entries(qualityReport.missingValues)
                      .filter(([_, count]) => count > 0)
                      .map(([field, count]) => (
                        <div key={field} className="flex items-center justify-between">
                          <span className="text-sm">{field}</span>
                          <Badge variant="destructive">{count}</Badge>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Outliers */}
              {Object.keys(qualityReport.outliers).length > 0 && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Outliers by Field</h4>
                  <div className="space-y-2">
                    {Object.entries(qualityReport.outliers)
                      .filter(([_, count]) => count > 0)
                      .map(([field, count]) => (
                        <div key={field} className="flex items-center justify-between">
                          <span className="text-sm">{field}</span>
                          <Badge variant="secondary">{count}</Badge>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {/* Data Types */}
              <div>
                <h4 className="text-sm font-medium mb-2">Data Types</h4>
                <div className="space-y-1">
                  {Object.entries(qualityReport.dataTypes).map(([field, type]) => (
                    <div key={field} className="flex items-center justify-between text-sm">
                      <span>{field}</span>
                      <Badge variant="outline">{type}</Badge>
                    </div>
                  ))}
                </div>
              </div>

              {/* Date Range */}
              {qualityReport.dateRange.start && qualityReport.dateRange.end && (
                <div>
                  <h4 className="text-sm font-medium mb-2">Date Range</h4>
                  <div className="text-sm text-muted-foreground">
                    {qualityReport.dateRange.start} to {qualityReport.dateRange.end}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
