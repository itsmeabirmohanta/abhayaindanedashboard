// Sales Analytics page with drill-downs
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/analytics/DataTable";
import { DateRangePicker } from "@/components/analytics/DateRangePicker";
import { FacetChips } from "@/components/analytics/FacetChips";
import { ExportCsv } from "@/components/analytics/ExportCsv";
import { KPICard } from "@/components/analytics/KPICard";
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
  ResponsiveContainer
} from "recharts";
import { AnalyticsService } from "@/lib/analytics/service";
import { FilterOptions, SalesRecord } from "@/lib/analytics/types";
import { useAuth } from "@/contexts/AuthContext";
import { 
  DollarSign, 
  Package, 
  TrendingUp, 
  CreditCard,
  Building2,
  User
} from "lucide-react";

const AnalyticsSales = () => {
  const { role } = useAuth();
  const [analyticsService] = useState(() => new AnalyticsService());
  const [salesData, setSalesData] = useState<SalesRecord[]>([]);
  const [filteredData, setFilteredData] = useState<SalesRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterOptions>({
    dateRange: { start: '', end: '' }
  });
  const [selectedFilters, setSelectedFilters] = useState<{
    cylinderTypes: string[];
    paymentModes: string[];
    distributors: string[];
    agents: string[];
  }>({
    cylinderTypes: [],
    paymentModes: [],
    distributors: [],
    agents: []
  });

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    applyFilters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, selectedFilters, salesData]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Mock sales data
      const mockSalesData: SalesRecord[] = [
        {
          Sale_ID: 'S001',
          Date: '2025-09-10',
          Consumer_ID_Masked: 'C***123',
          Cylinder_Type: '14.2kg',
          Quantity: 1,
          Sale_Amount: 950,
          Payment_Mode: 'Cash',
          Distributor_ID_Masked: 'D***001',
          Agent_ID_Masked: 'A***001'
        },
        {
          Sale_ID: 'S002',
          Date: '2025-09-10',
          Consumer_ID_Masked: 'C***124',
          Cylinder_Type: '19kg',
          Quantity: 1,
          Sale_Amount: 1200,
          Payment_Mode: 'UPI',
          Distributor_ID_Masked: 'D***001',
          Agent_ID_Masked: 'A***002'
        },
        {
          Sale_ID: 'S003',
          Date: '2025-09-11',
          Consumer_ID_Masked: 'C***125',
          Cylinder_Type: '5kg',
          Quantity: 2,
          Sale_Amount: 600,
          Payment_Mode: 'Card',
          Distributor_ID_Masked: 'D***002',
          Agent_ID_Masked: 'A***001'
        }
      ];

      setSalesData(mockSalesData);
      analyticsService.setDataset({ sales: mockSalesData });
    } catch (error) {
      console.error('Error loading sales data:', error);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let filtered = [...salesData];

    // Date range filter
    if (filters.dateRange.start && filters.dateRange.end) {
      filtered = filtered.filter(record => {
        const recordDate = new Date(record.Date);
        const startDate = new Date(filters.dateRange.start);
        const endDate = new Date(filters.dateRange.end);
        return recordDate >= startDate && recordDate <= endDate;
      });
    }

    // Cylinder type filter
    if (selectedFilters.cylinderTypes.length > 0) {
      filtered = filtered.filter(record => 
        selectedFilters.cylinderTypes.includes(record.Cylinder_Type)
      );
    }

    // Payment mode filter
    if (selectedFilters.paymentModes.length > 0) {
      filtered = filtered.filter(record => 
        selectedFilters.paymentModes.includes(record.Payment_Mode)
      );
    }

    // Distributor filter
    if (selectedFilters.distributors.length > 0) {
      filtered = filtered.filter(record => 
        selectedFilters.distributors.includes(record.Distributor_ID_Masked)
      );
    }

    // Agent filter
    if (selectedFilters.agents.length > 0) {
      filtered = filtered.filter(record => 
        selectedFilters.agents.includes(record.Agent_ID_Masked)
      );
    }

    setFilteredData(filtered);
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

  const handleFilterChange = (type: keyof typeof selectedFilters, selected: string[]) => {
    setSelectedFilters(prev => ({
      ...prev,
      [type]: selected
    }));
  };

  const calculateKPIs = () => {
    const totalSales = filteredData.reduce((sum, record) => sum + record.Sale_Amount, 0);
    const totalUnits = filteredData.reduce((sum, record) => sum + record.Quantity, 0);
    const avgTicketSize = totalUnits > 0 ? totalSales / totalUnits : 0;
    const totalTransactions = filteredData.length;

    return { totalSales, totalUnits, avgTicketSize, totalTransactions };
  };

  const generateChartData = () => {
    // Daily sales trend
    const dailySales = filteredData.reduce((acc, record) => {
      const date = record.Date;
      if (!acc[date]) {
        acc[date] = { date, sales: 0, units: 0 };
      }
      acc[date].sales += record.Sale_Amount;
      acc[date].units += record.Quantity;
      return acc;
    }, {} as Record<string, { date: string; sales: number; units: number }>);

    const dailySalesArray = Object.values(dailySales).sort((a, b) => 
      new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Cylinder type distribution
    const cylinderTypeData = filteredData.reduce((acc, record) => {
      const type = record.Cylinder_Type;
      if (!acc[type]) {
        acc[type] = { type, count: 0, amount: 0 };
      }
      acc[type].count += record.Quantity;
      acc[type].amount += record.Sale_Amount;
      return acc;
    }, {} as Record<string, { type: string; count: number; amount: number }>);

    const cylinderTypeArray = Object.values(cylinderTypeData);

    // Payment mode distribution
    const paymentModeData = filteredData.reduce((acc, record) => {
      const mode = record.Payment_Mode;
      if (!acc[mode]) {
        acc[mode] = { mode, count: 0, amount: 0 };
      }
      acc[mode].count += 1;
      acc[mode].amount += record.Sale_Amount;
      return acc;
    }, {} as Record<string, { mode: string; count: number; amount: number }>);

    const paymentModeArray = Object.values(paymentModeData);

    return { dailySalesArray, cylinderTypeArray, paymentModeArray };
  };

  const kpis = calculateKPIs();
  const chartData = generateChartData();

  const tableColumns = [
    { key: 'Sale_ID', label: 'Sale ID', sortable: true },
    { key: 'Date', label: 'Date', sortable: true },
    { key: 'Consumer_ID_Masked', label: 'Consumer ID', sortable: true },
    { key: 'Cylinder_Type', label: 'Cylinder Type', sortable: true, filterable: true },
    { key: 'Quantity', label: 'Quantity', sortable: true },
    { key: 'Sale_Amount', label: 'Amount', sortable: true, render: (value: number) => `₹${value}` },
    { key: 'Payment_Mode', label: 'Payment Mode', sortable: true, filterable: true },
    { key: 'Distributor_ID_Masked', label: 'Distributor', sortable: true, filterable: true },
    { key: 'Agent_ID_Masked', label: 'Agent', sortable: true, filterable: true }
  ];

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'];

  // Get unique values for filters
  const uniqueValues = {
    cylinderTypes: [...new Set(salesData.map(s => s.Cylinder_Type))],
    paymentModes: [...new Set(salesData.map(s => s.Payment_Mode))],
    distributors: [...new Set(salesData.map(s => s.Distributor_ID_Masked))],
    agents: [...new Set(salesData.map(s => s.Agent_ID_Masked))]
  };

  if (loading) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Sales Analytics</h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Sales performance and insights</p>
        </div>
        <div className="text-center py-8 text-muted-foreground">Loading sales data...</div>
      </div>
    );
  }

  if (!salesData || salesData.length === 0) {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Sales Analytics</h2>
          <p className="text-sm sm:text-base text-muted-foreground mt-1">Sales performance and insights</p>
        </div>
        <div className="text-center py-8 text-muted-foreground">No sales data available</div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Sales Analytics</h2>
        <p className="text-sm sm:text-base text-muted-foreground mt-1">Sales performance and insights</p>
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
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FacetChips
              facets={uniqueValues.cylinderTypes.map(type => ({ 
                key: type, 
                label: type, 
                value: type,
                count: salesData.filter(s => s.Cylinder_Type === type).length
              }))}
              selected={selectedFilters.cylinderTypes}
              onSelectionChange={(selected) => handleFilterChange('cylinderTypes', selected)}
              maxVisible={5}
            />
            
            <FacetChips
              facets={uniqueValues.paymentModes.map(mode => ({ 
                key: mode, 
                label: mode, 
                value: mode,
                count: salesData.filter(s => s.Payment_Mode === mode).length
              }))}
              selected={selectedFilters.paymentModes}
              onSelectionChange={(selected) => handleFilterChange('paymentModes', selected)}
              maxVisible={5}
            />
          </div>
        </CardContent>
      </Card>

      {/* KPI Cards */}
      <div className="grid gap-3 sm:gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard
          title="Total Sales"
          value={`₹${kpis.totalSales.toLocaleString()}`}
          icon={DollarSign}
        />
        <KPICard
          title="Units Sold"
          value={kpis.totalUnits.toLocaleString()}
          icon={Package}
        />
        <KPICard
          title="Avg Ticket Size"
          value={`₹${kpis.avgTicketSize.toFixed(0)}`}
          icon={TrendingUp}
        />
        <KPICard
          title="Total Transactions"
          value={kpis.totalTransactions.toLocaleString()}
          icon={CreditCard}
        />
      </div>

      {/* Charts */}
      <Tabs defaultValue="trends" className="space-y-4">
        <TabsList>
          <TabsTrigger value="trends">Sales Trends</TabsTrigger>
          <TabsTrigger value="distribution">Distribution Analysis</TabsTrigger>
          <TabsTrigger value="data">Raw Data</TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Daily Sales Trend</CardTitle>
            </CardHeader>
            <CardContent>
              {chartData.dailySalesArray.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <LineChart data={chartData.dailySalesArray}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="left" />
                    <YAxis yAxisId="right" orientation="right" />
                    <Tooltip />
                    <Line yAxisId="left" type="monotone" dataKey="sales" stroke="#8884d8" strokeWidth={2} />
                    <Line yAxisId="right" type="monotone" dataKey="units" stroke="#82ca9d" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center py-8 text-muted-foreground">No chart data available</div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="distribution" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Cylinder Type Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.cylinderTypeArray.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={chartData.cylinderTypeArray}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ type, count }) => `${type}: ${count}`}
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                      >
                        {chartData.cylinderTypeArray.map((entry, index) => (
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

            <Card>
              <CardHeader>
                <CardTitle>Payment Mode Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                {chartData.paymentModeArray.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={chartData.paymentModeArray}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="mode" />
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
          </div>
        </TabsContent>

        <TabsContent value="data" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Sales Data</CardTitle>
              <ExportCsv data={filteredData} filename="sales_data" />
            </CardHeader>
            <CardContent>
              <DataTable
                data={filteredData}
                columns={tableColumns}
                searchable={true}
                pagination={true}
                pageSize={10}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AnalyticsSales;
