// Export CSV utility component
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

interface ExportCsvProps {
  data: Record<string, unknown>[];
  filename: string;
  disabled?: boolean;
  className?: string;
}

export function ExportCsv({ data, filename, disabled = false, className }: ExportCsvProps) {
  const handleExport = () => {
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
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleExport}
      disabled={disabled || data.length === 0}
      className={className}
    >
      <Download className="h-4 w-4 mr-2" />
      Export CSV ({data.length} rows)
    </Button>
  );
}
