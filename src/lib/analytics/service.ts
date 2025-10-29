// Analytics service layer for data processing and joins
import { 
  AnalyticsDataset, 
  KPIMetrics, 
  ChartData, 
  FilterOptions,
  SalesRecord,
  DeliveryRecord,
  InventoryRecord,
  ComplaintRecord,
  StaffRecord,
  DriverRecord
} from './types';

export class AnalyticsService {
  private dataset: AnalyticsDataset = {
    sales: [],
    deliveries: [],
    inventory: [],
    complaints: [],
    staff: [],
    drivers: []
  };

  // Data management
  setDataset(dataset: Partial<AnalyticsDataset>) {
    this.dataset = { ...this.dataset, ...dataset };
  }

  getDataset(): AnalyticsDataset {
    return this.dataset;
  }

  // Filter data based on options
  private filterData<T extends Record<string, unknown>>(
    data: T[], 
    filters: FilterOptions
  ): T[] {
    return data.filter(record => {
      // Date range filter
      if (filters.dateRange.start && filters.dateRange.end) {
        const recordDate = this.getDateField(record);
        if (recordDate) {
          const date = new Date(recordDate);
          const startDate = new Date(filters.dateRange.start);
          const endDate = new Date(filters.dateRange.end);
          if (date < startDate || date > endDate) return false;
        }
      }

      // Cylinder type filter
      if (filters.cylinderType && filters.cylinderType.length > 0) {
        const cylinderType = record['cylinder_type'];
        if (!cylinderType || !filters.cylinderType.includes(cylinderType as string)) {
          return false;
        }
      }

      // Status filter
      if (filters.status && filters.status.length > 0) {
        const status = record['status'];
        if (!status || !filters.status.includes(status as string)) {
          return false;
        }
      }

      // Route filter
      if (filters.route && filters.route.length > 0) {
        const route = record['delivery_route_id'];
        if (!route || !filters.route.includes(route as string)) {
          return false;
        }
      }

      // Agent filter
      if (filters.agent && filters.agent.length > 0) {
        const agent = record['agent_id_masked'] || record['delivery_agent_id_masked'] || record['handling_agent_id_masked'];
        if (!agent || !filters.agent.includes(agent as string)) {
          return false;
        }
      }

      // Distributor filter
      if (filters.distributor && filters.distributor.length > 0) {
        const distributor = record['distributor_id_masked'];
        if (!distributor || !filters.distributor.includes(distributor as string)) {
          return false;
        }
      }

      return true;
    });
  }

  private getDateField(record: Record<string, unknown>): string | null {
    const dateFields = ['date', 'booking_date', 'delivery_date', 'date_received', 'date_joined'];
    for (const field of dateFields) {
      if (record[field]) return record[field] as string;
    }
    return null;
  }

  // Calculate KPIs
  calculateKPIs(filters: FilterOptions = { dateRange: { start: '', end: '' } }): KPIMetrics {
    const sales = this.filterData(this.dataset.sales as unknown as Record<string, unknown>[], filters);
    const deliveries = this.filterData(this.dataset.deliveries as unknown as Record<string, unknown>[], filters);
    const inventory = this.filterData(this.dataset.inventory as unknown as Record<string, unknown>[], filters);
    const complaints = this.filterData(this.dataset.complaints as unknown as Record<string, unknown>[], filters);
    const staff = this.dataset.staff;
    const drivers = this.dataset.drivers;

    // Sales metrics
    const totalSales = sales.reduce((sum, record) => sum + (Number(record.sale_amount) || 0), 0);
    const unitsSold = sales.reduce((sum, record) => sum + (Number(record.quantity) || 0), 0);
    const avgTicketSize = unitsSold > 0 ? totalSales / unitsSold : 0;

    // Cylinder type mix
    const cylinderTypeMix: Record<string, number> = {};
    sales.forEach(record => {
      const type = (record.cylinder_type as string) || 'Unknown';
      cylinderTypeMix[type] = (cylinderTypeMix[type] || 0) + (Number(record.quantity) || 0);
    });

    // Delivery metrics
    const totalDeliveries = deliveries.length;
    const onTimeDeliveries = deliveries.filter(record => {
      if (!record.booking_date || !record.delivery_date) return false;
      const bookingDate = new Date(record.booking_date as string);
      const deliveryDate = new Date(record.delivery_date as string);
      const hoursDiff = (deliveryDate.getTime() - bookingDate.getTime()) / (1000 * 60 * 60);
      return hoursDiff <= 48;
    }).length;
    const onTimeDeliveryRate = totalDeliveries > 0 ? (onTimeDeliveries / totalDeliveries) * 100 : 0;

    // OTP verification rate
    const otpVerified = deliveries.filter(record => record.otp_verified === true).length;
    const otpVerificationRate = totalDeliveries > 0 ? (otpVerified / totalDeliveries) * 100 : 0;

    // Complaint metrics
    const complaintRate = totalDeliveries > 0 ? (complaints.length / totalDeliveries) * 1000 : 0;
    const resolvedComplaints = complaints.filter(record => record.resolution_date).length;
    const avgResolutionTime = resolvedComplaints > 0 ? 
      complaints.reduce((sum, record) => {
        if (!record.date_received || !record.resolution_date) return sum;
        const received = new Date(record.date_received as string);
        const resolved = new Date(record.resolution_date as string);
        return sum + (resolved.getTime() - received.getTime()) / (1000 * 60 * 60);
      }, 0) / resolvedComplaints : 0;

    // Inventory metrics
    const avgInventory = inventory.reduce((sum, record) => sum + (Number(record.available) || 0), 0) / Math.max(inventory.length, 1);
    const totalIssued = inventory.reduce((sum, record) => sum + (Number(record.issued) || 0), 0);
    const inventoryTurnover = avgInventory > 0 ? totalIssued / avgInventory : 0;

    const stockOutDays = inventory.filter(record => (Number(record.available) || 0) === 0).length;
    const safetyRechecked = inventory.filter(record => record.safety_rechecked === true).length;
    const safetyRecheckCompliance = inventory.length > 0 ? (safetyRechecked / inventory.length) * 100 : 0;

    // Staff metrics
    const activeStaffByRole: Record<string, number> = {};
    staff.forEach(record => {
      const role = (record.role as string) || 'Unknown';
      activeStaffByRole[role] = (activeStaffByRole[role] || 0) + 1;
    });

    const activeDrivers = drivers.filter(d => d.active !== false).length;

    return {
      totalSales,
      unitsSold,
      avgTicketSize,
      cylinderTypeMix,
      totalDeliveries,
      onTimeDeliveryRate,
      otpVerificationRate,
      complaintRate,
      avgComplaintResolutionTime: avgResolutionTime,
      inventoryTurnover,
      stockOutDays,
      safetyRecheckCompliance,
      activeStaffByRole,
      activeDrivers
    };
  }

  // Generate chart data
  generateChartData(filters: FilterOptions = { dateRange: { start: '', end: '' } }): ChartData {
    const sales = this.filterData(this.dataset.sales as unknown as Record<string, unknown>[], filters);
    const deliveries = this.filterData(this.dataset.deliveries as unknown as Record<string, unknown>[], filters);
    const inventory = this.filterData(this.dataset.inventory as unknown as Record<string, unknown>[], filters);
    const complaints = this.filterData(this.dataset.complaints as unknown as Record<string, unknown>[], filters);

    // Time series data (daily)
    const timeSeriesMap: Record<string, { sales: number; units: number }> = {};
    sales.forEach(record => {
      const dateStr = record.date as string;
      const date = dateStr?.split('T')[0] || 'Unknown';
      if (!timeSeriesMap[date]) {
        timeSeriesMap[date] = { sales: 0, units: 0 };
      }
      timeSeriesMap[date].sales += Number(record.sale_amount) || 0;
      timeSeriesMap[date].units += Number(record.quantity) || 0;
    });

    const timeSeries = Object.entries(timeSeriesMap)
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Cylinder type mix
    const cylinderTypeCounts: Record<string, number> = {};
    sales.forEach(record => {
      const type = (record.cylinder_type as string) || 'Unknown';
      cylinderTypeCounts[type] = (cylinderTypeCounts[type] || 0) + (Number(record.quantity) || 0);
    });

    const totalUnits = Object.values(cylinderTypeCounts).reduce((sum, count) => sum + count, 0);
    const cylinderTypeMix = Object.entries(cylinderTypeCounts).map(([type, count]) => ({
      type,
      count,
      percentage: totalUnits > 0 ? (count / totalUnits) * 100 : 0
    }));

    // Delivery SLA histogram
    const deliveryTimes: number[] = [];
    deliveries.forEach(record => {
      if (record.booking_date && record.delivery_date) {
        const bookingDate = new Date(record.booking_date as string);
        const deliveryDate = new Date(record.delivery_date as string);
        const hoursDiff = (deliveryDate.getTime() - bookingDate.getTime()) / (1000 * 60 * 60);
        deliveryTimes.push(hoursDiff);
      }
    });

    const slaRanges = [
      { range: '0-24h', min: 0, max: 24 },
      { range: '24-48h', min: 24, max: 48 },
      { range: '48-72h', min: 48, max: 72 },
      { range: '72h+', min: 72, max: Infinity }
    ];

    const deliverySLA = slaRanges.map(range => ({
      range: range.range,
      count: deliveryTimes.filter(time => time >= range.min && time < range.max).length
    }));

    // Top routes by delay
    const routeDelays: Record<string, { deliveries: number; totalDelay: number }> = {};
    deliveries.forEach(record => {
      const route = (record.delivery_route_id as string) || 'Unknown';
      if (!routeDelays[route]) {
        routeDelays[route] = { deliveries: 0, totalDelay: 0 };
      }
      routeDelays[route].deliveries++;
      
      if (record.booking_date && record.delivery_date) {
        const bookingDate = new Date(record.booking_date as string);
        const deliveryDate = new Date(record.delivery_date as string);
        const hoursDiff = (deliveryDate.getTime() - bookingDate.getTime()) / (1000 * 60 * 60);
        routeDelays[route].totalDelay += Math.max(0, hoursDiff - 48); // Delay beyond 48h
      }
    });

    const topRoutes = Object.entries(routeDelays)
      .map(([route, data]) => ({
        route,
        deliveries: data.deliveries,
        avgDelay: data.deliveries > 0 ? data.totalDelay / data.deliveries : 0
      }))
      .sort((a, b) => b.avgDelay - a.avgDelay)
      .slice(0, 10);

    // Delivery funnel
    const booked = deliveries.length;
    const otpVerified = deliveries.filter(record => record.otp_verified === true).length;
    const delivered = deliveries.filter(record => (record.status as string)?.toUpperCase() === 'DELIVERED').length;

    const deliveryFunnel = [
      { stage: 'Booked', count: booked },
      { stage: 'OTP Verified', count: otpVerified },
      { stage: 'Delivered', count: delivered }
    ];

    // Complaints by type
    const complaintsByType: Record<string, { count: number; resolved: number }> = {};
    complaints.forEach(record => {
      const type = (record.complaint_type as string) || 'Unknown';
      if (!complaintsByType[type]) {
        complaintsByType[type] = { count: 0, resolved: 0 };
      }
      complaintsByType[type].count++;
      if (record.resolution_date) {
        complaintsByType[type].resolved++;
      }
    });

    const complaintsByTypeArray = Object.entries(complaintsByType).map(([type, data]) => ({
      type,
      count: data.count,
      resolved: data.resolved
    }));

    // Inventory waterfall
    const totalInitial = inventory.reduce((sum, record) => sum + (Number(record.initial_qty) || 0), 0);
    const totalReceived = inventory.reduce((sum, record) => sum + (Number(record.received) || 0), 0);
    const totalIssued = inventory.reduce((sum, record) => sum + (Number(record.issued) || 0), 0);
    const totalAvailable = inventory.reduce((sum, record) => sum + (Number(record.available) || 0), 0);

    const inventoryWaterfall = [
      { stage: 'Initial', value: totalInitial },
      { stage: 'Received', value: totalReceived },
      { stage: 'Issued', value: -totalIssued },
      { stage: 'Available', value: totalAvailable }
    ];

    return {
      timeSeries,
      cylinderTypeMix,
      deliverySLA,
      topRoutes,
      deliveryFunnel,
      complaintsByType: complaintsByTypeArray,
      inventoryWaterfall
    };
  }

  // Get filtered data for drill-downs
  getFilteredData(type: keyof AnalyticsDataset, filters: FilterOptions) {
    return this.filterData(this.dataset[type] as unknown as Record<string, unknown>[], filters);
  }

  // Get unique values for filters
  getFilterOptions(): {
    cylinderTypes: string[];
    statuses: string[];
    routes: string[];
    agents: string[];
    distributors: string[];
  } {
    const cylinderTypes = [...new Set(this.dataset.sales.map(s => s.cylinder_type).filter(Boolean))];
    const statuses = [...new Set([
      ...this.dataset.deliveries.map(d => d.status),
      ...this.dataset.complaints.map(c => c.status)
    ].filter(Boolean))];
    const routes = [...new Set(this.dataset.deliveries.map(d => d.delivery_route_id).filter(Boolean))];
    const agents = [...new Set([
      ...this.dataset.sales.map(s => s.agent_id_masked),
      ...this.dataset.deliveries.map(d => d.delivery_agent_id_masked),
      ...this.dataset.complaints.map(c => c.handling_agent_id_masked)
    ].filter(Boolean))];
    const distributors = [...new Set(this.dataset.sales.map(s => s.distributor_id_masked).filter(Boolean))];

    return {
      cylinderTypes,
      statuses,
      routes,
      agents,
      distributors
    };
  }
}
