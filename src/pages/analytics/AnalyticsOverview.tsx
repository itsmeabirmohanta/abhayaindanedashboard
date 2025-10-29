// Analytics Overview page with KPIs and charts
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  LineChart, 
  Line, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  Area,
  AreaChart
} from "recharts";
import { KPICard } from "@/components/analytics/KPICard";
import { DateRangePicker } from "@/components/analytics/DateRangePicker";
import { FacetChips } from "@/components/analytics/FacetChips";
import { AnalyticsService } from "@/lib/analytics/service";
import { FilterOptions, KPIMetrics, ChartData } from "@/lib/analytics/types";
import { useAuth } from "@/contexts/AuthContext";
import { 
  DollarSign, 
  Package, 
  TrendingUp, 
  Truck, 
  CheckCircle, 
  AlertTriangle,
  Users,
  Clock,
  BarChart3,
  PieChart as PieChartIcon
} from "lucide-react";

const AnalyticsOverview = () => {
  const { role } = useAuth();
  const [analyticsService] = useState(() => new AnalyticsService());
  const [kpis, setKpis] = useState<KPIMetrics | null>(null);
  const [chartData, setChartData] = useState<ChartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterOptions>({
    dateRange: { start: '', end: '' }
  });

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    setLoading(true);
    try {
      // In a real app, this would load data from the service
      // For now, we'll use mock data
      const mockKpis: KPIMetrics = {
        totalSales: 2450000,
        unitsSold: 12500,
        avgTicketSize: 196,
        cylinderTypeMix: {
          '14.2kg': 4500,
          '19kg': 3800,
          '5kg': 4200
        },
        totalDeliveries: 11800,
        onTimeDeliveryRate: 87.5,
        otpVerificationRate: 94.2,
        complaintRate: 2.3,
        avgComplaintResolutionTime: 18.5,
        inventoryTurnover: 4.2,
        stockOutDays: 3,
        safetyRecheckCompliance: 96.8,
        activeStaffByRole: {
          'Delivery Agent': 45,
          'Sales Agent': 32,
          'Manager': 8,
          'Support Staff': 12
        },
        activeDrivers: 28
      };

      const mockChartData: ChartData = {
        timeSeries: [
          { date: '2025-09-10', sales: 45000, units: 230 },
          { date: '2025-09-11', sales: 52000, units: 265 },
          { date: '2025-09-12', sales: 48000, units: 245 },
          { date: '2025-09-13', sales: 61000, units: 310 },
          { date: '2025-09-14', sales: 55000, units: 280 },
          { date: '2025-09-15', sales: 67000, units: 340 },
          { date: '2025-09-16', sales: 59000, units: 300 }
        ],
        cylinderTypeMix: [
          { type: '14.2kg', count: 4500, percentage: 36 },
          { type: '19kg', count: 3800, percentage: 30.4 },
          { type: '5kg', count: 4200, percentage: 33.6 }
        ],
        deliverySLA: [
          { range: '0-24h', count: 4200 },
          { range: '24-48h', count: 6100 },
          { range: '48-72h', count: 1200 },
          { range: '72h+', count: 300 }
        ],
        topRoutes: [
          { route: 'Route-001', deliveries: 450, avgDelay: 2.5 },
          { route: 'Route-002', deliveries: 380, avgDelay: 3.2 },
          { route: 'Route-003', deliveries: 320, avgDelay: 1.8 }
        ],
        deliveryFunnel: [
          { stage: 'Booked', count: 11800 },
          { stage: 'OTP Verified', count: 11116 },
          { stage: 'Delivered', count: 10325 }
        ],
        complaintsByType: [
          { type: 'Delivery Delay', count: 45, resolved: 42 },
          { type: 'Quality Issue', count: 32, resolved: 30 },
          { type: 'Payment Problem', count: 28, resolved: 25 }
        ],
        inventoryWaterfall: [
          { stage: 'Initial', value: 15000 },
          { stage: 'Received', value: 12000 },
          { stage: 'Issued', value: -12500 },
          { stage: 'Available', value: 14500 }
        ]
      };

      setKpis(mockKpis);
      setChartData(mockChartData);
    } catch (error) {
      console.error('Error loading analytics data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDateRangeChange = (range: { start: Date | undefined; end: Date | undefined }) => {
    setFilters(prev => ({
      ...prev,
      dateRange: {
        start: range.start?.toISOString().split('T')[0] || '',
        end: range.end?.toISOString().split('T')[0] || ''
      }
    }));
  };

  const handleFilterChange = (selected: string[]) => {
    // Handle filter changes based on role
    if (role === 'employee') {
      // Employees can only filter by their territory/route
      setFilters(prev => ({ ...prev, route: selected }));
    } else {
      // Admins can filter by any criteria
      setFilters(prev => ({ ...prev, route: selected }));
    }
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Analytics Overview</h2>
          <p className="text-muted-foreground">Key performance indicators and insights</p>
        </div>
        <div className="text-center py-8 text-muted-foreground">Loading analytics...</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Analytics Overview</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Key performance indicators and insights</p>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg sm:text-xl">Filters</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
            <DateRangePicker
              value={{
                start: filters.dateRange.start ? new Date(filters.dateRange.start) : undefined,
                end: filters.dateRange.end ? new Date(filters.dateRange.end) : undefined
              }}
              onChange={handleDateRangeChange}
            />
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Sales"
          value={`₹${(kpis?.totalSales || 0).toLocaleString()}`}
          icon={DollarSign}
          trend={{ value: "+12.5%", isPositive: true, period: "vs last month" }}
        />
        <KPICard
          title="Units Sold"
          value={(kpis?.unitsSold || 0).toLocaleString()}
          icon={Package}
          trend={{ value: "+8.3%", isPositive: true, period: "vs last month" }}
        />
        <KPICard
          title="Avg Ticket Size"
          value={`₹${kpis?.avgTicketSize || 0}`}
          icon={TrendingUp}
          trend={{ value: "+4.1%", isPositive: true, period: "vs last month" }}
        />
        <KPICard
          title="Total Deliveries"
          value={(kpis?.totalDeliveries || 0).toLocaleString()}
          icon={Truck}
          trend={{ value: "+15.2%", isPositive: true, period: "vs last month" }}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="On-Time Delivery Rate"
          value={`${kpis?.onTimeDeliveryRate || 0}%`}
          icon={CheckCircle}
          trend={{ value: "+2.1%", isPositive: true, period: "vs last month" }}
        />
        <KPICard
          title="OTP Verification Rate"
          value={`${kpis?.otpVerificationRate || 0}%`}
          icon={CheckCircle}
          trend={{ value: "+1.3%", isPositive: true, period: "vs last month" }}
        />
        <KPICard
          title="Complaint Rate"
          value={`${kpis?.complaintRate || 0} per 1K deliveries`}
          icon={AlertTriangle}
          trend={{ value: "-0.5", isPositive: true, period: "vs last month" }}
        />
        <KPICard
          title="Avg Resolution Time"
          value={`${kpis?.avgComplaintResolutionTime || 0}h`}
          icon={Clock}
          trend={{ value: "-2.3h", isPositive: true, period: "vs last month" }}
        />
      </div>

      {/* Charts */}
      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sales">Sales Trends</TabsTrigger>
          <TabsTrigger value="deliveries">Delivery Performance</TabsTrigger>
          <TabsTrigger value="inventory">Inventory Analysis</TabsTrigger>
          <TabsTrigger value="complaints">Complaints Overview</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Daily Sales Trend
                </CardTitle>
              </CardHeader>
              <CardContent>
                {chartData?.timeSeries && chartData.timeSeries.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <AreaChart data={chartData.timeSeries}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="sales" stroke="#8884d8" fill="#8884d8" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">No chart data available</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChartIcon className="h-5 w-5" />
                  Cylinder Type Mix
                </CardTitle>
              </CardHeader>
              <CardContent>
                {chartData?.cylinderTypeMix && chartData.cylinderTypeMix.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={chartData.cylinderTypeMix}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ type, percentage }) => `${type}: ${percentage.toFixed(1)}%`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                      >
                        {chartData.cylinderTypeMix.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">No chart data available</div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="deliveries" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Delivery SLA Performance</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData?.deliverySLA && chartData.deliverySLA.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData.deliverySLA}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="range" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#8884d8" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">No chart data available</div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Delivery Funnel</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData?.deliveryFunnel && chartData.deliveryFunnel.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData.deliveryFunnel}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="stage" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="count" fill="#00C49F" />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">No chart data available</div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="inventory" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Inventory Waterfall</CardTitle>
            </CardHeader>
            <CardContent>
              {chartData?.inventoryWaterfall && chartData.inventoryWaterfall.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData.inventoryWaterfall}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="stage" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#FFBB28" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No chart data available</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="complaints" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Complaints by Type</CardTitle>
            </CardHeader>
            <CardContent>
              {chartData?.complaintsByType && chartData.complaintsByType.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={chartData.complaintsByType}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="type" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="count" fill="#FF8042" />
                    <Bar dataKey="resolved" fill="#00C49F" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No chart data available</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Staff and Driver Summary */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Active Staff by Role
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {Object.entries(kpis?.activeStaffByRole || {}).map(([role, count]) => (
                <div key={role} className="flex items-center justify-between">
                  <span className="text-sm">{role}</span>
                  <span className="font-medium">{count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5" />
              Active Drivers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center">
              <div className="text-3xl font-bold">{kpis?.activeDrivers || 0}</div>
              <p className="text-sm text-muted-foreground">Total active drivers</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AnalyticsOverview;
