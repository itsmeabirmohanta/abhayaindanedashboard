import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Database, Trash2, RefreshCw } from "lucide-react";
import { seedMockData, clearMockData } from "@/lib/mockData";
import { toast } from "sonner";

const MockDataManager = () => {
  const [loading, setLoading] = useState(false);

  const handleSeedData = async () => {
    setLoading(true);
    try {
      await seedMockData();
      toast.success("Mock data seeded successfully!");
    } catch (error) {
      console.error("Error seeding data:", error);
      toast.error("Failed to seed mock data");
    } finally {
      setLoading(false);
    }
  };

  const handleClearData = async () => {
    setLoading(true);
    try {
      await clearMockData();
      toast.success("Mock data cleared successfully!");
    } catch (error) {
      console.error("Error clearing data:", error);
      toast.error("Failed to clear mock data");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="border-dashed border-2 border-muted-foreground/25">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Mock Data Manager
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Alert>
          <AlertDescription>
            This tool helps you populate the dashboard with sample data for testing and demonstration purposes.
            Use it to quickly set up users, tasks, files, and comments.
          </AlertDescription>
        </Alert>

        <div className="flex gap-2">
          <Button
            onClick={handleSeedData}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            {loading ? "Seeding..." : "Seed Mock Data"}
          </Button>
          
          <Button
            variant="outline"
            onClick={handleClearData}
            disabled={loading}
            className="gap-2"
          >
            <Trash2 className="h-4 w-4" />
            {loading ? "Clearing..." : "Clear Mock Data"}
          </Button>
        </div>

        <div className="text-sm text-muted-foreground">
          <p><strong>Mock data includes:</strong></p>
          <ul className="list-disc list-inside mt-2 space-y-1">
            <li>5 users (1 admin, 4 employees)</li>
            <li>6 sample tasks with different statuses</li>
            <li>3 uploaded files</li>
            <li>3 comments</li>
            <li>3 reviews</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default MockDataManager;
