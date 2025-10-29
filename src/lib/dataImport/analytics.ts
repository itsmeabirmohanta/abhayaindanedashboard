// Analytics Service Layer
// Read-only API functions for analytics pages with date-range filters and aggregations

import { supabase } from '@/integrations/supabase/client';

export interface DateRange {
  start: string; // ISO date string
  end: string; // ISO date string
}

export interface CylinderMix {
  type: string;
  count: number;
  percentage: number;
  revenue: number;
}

export interface DeliveryMetrics {
  onTimeRate: number;
  otpRate: number;
  avgDeliveryTime: number; // hours
  totalDeliveries: number;
}

export interface ComplaintMetrics {
  complaintRate: number; // per 1000 sales
  avgResolutionTime: number; // days
  byType: Array<{ type: string; count: number; resolved: number }>;
}

export interface InventoryMetrics {
  turnover: number;
  stockOutDays: number;
  avgAvailable: number;
  byType: Array<{ type: string; available: number; issued: number; turnover: number }>;
}

export class AnalyticsService {
  /**
   * Get sales data with filters
   */
  static async getSales(
    dateRange: DateRange,
    cylinderType?: string[],
    distributorId?: string,
    agentId?: string
  ): Promise<{
    total: number;
    unitsSold: number;
    avgTicketSize: number;
    cylinderMix: CylinderMix[];
    byDate: Array<{ date: string; sales: number; units: number }>;
  }> {
    let query = supabase
      .from('sales')
      .select('sale_amount, quantity, cylinder_type, date')
      .gte('date', dateRange.start)
      .lte('date', dateRange.end);

    if (cylinderType && cylinderType.length > 0) {
      query = query.in('cylinder_type', cylinderType);
    }

    if (distributorId) {
      query = query.eq('distributor_id_masked', distributorId);
    }

    if (agentId) {
      query = query.eq('agent_id_masked', agentId);
    }

    const { data, error } = await query;

    if (error || !data) {
      console.error('Error fetching sales:', error);
      return {
        total: 0,
        unitsSold: 0,
        avgTicketSize: 0,
        cylinderMix: [],
        byDate: []
      };
    }

    const total = data.reduce((sum, r) => sum + Number(r.sale_amount || 0), 0);
    const unitsSold = data.reduce((sum, r) => sum + Number(r.quantity || 0), 0);
    const avgTicketSize = unitsSold > 0 ? total / unitsSold : 0;

    // Cylinder mix
    const cylinderMap = new Map<string, { count: number; revenue: number }>();
    data.forEach(r => {
      const type = r.cylinder_type || 'Unknown';
      const qty = Number(r.quantity || 0);
      const amt = Number(r.sale_amount || 0);
      
      if (!cylinderMap.has(type)) {
        cylinderMap.set(type, { count: 0, revenue: 0 });
      }
      const current = cylinderMap.get(type)!;
      cylinderMap.set(type, { count: current.count + qty, revenue: current.revenue + amt });
    });

    const cylinderMix: CylinderMix[] = Array.from(cylinderMap.entries()).map(([type, stats]) => ({
      type,
      count: stats.count,
      percentage: unitsSold > 0 ? (stats.count / unitsSold) * 100 : 0,
      revenue: stats.revenue
    }));

    // By date
    const dateMap = new Map<string, { sales: number; units: number }>();
    data.forEach(r => {
      const date = new Date(r.date).toISOString().split('T')[0];
      if (!dateMap.has(date)) {
        dateMap.set(date, { sales: 0, units: 0 });
      }
      const current = dateMap.get(date)!;
      dateMap.set(date, {
        sales: current.sales + Number(r.sale_amount || 0),
        units: current.units + Number(r.quantity || 0)
      });
    });

    const byDate = Array.from(dateMap.entries()).map(([date, stats]) => ({
      date,
      ...stats
    })).sort((a, b) => a.date.localeCompare(b.date));

    return {
      total,
      unitsSold,
      avgTicketSize,
      cylinderMix,
      byDate
    };
  }

  /**
   * Get delivery metrics
   */
  static async getDeliveryMetrics(
    dateRange: DateRange,
    routeId?: string,
    agentId?: string
  ): Promise<DeliveryMetrics> {
    let query = supabase
      .from('deliveries')
      .select('booking_date, delivery_date, otp_verified, status')
      .gte('booking_date', dateRange.start)
      .lte('booking_date', dateRange.end);

    if (routeId) {
      query = query.eq('delivery_route_id', routeId);
    }

    if (agentId) {
      query = query.eq('delivery_agent_id_masked', agentId);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return {
        onTimeRate: 0,
        otpRate: 0,
        avgDeliveryTime: 0,
        totalDeliveries: 0
      };
    }

    const total = data.length;
    
    // Calculate on-time deliveries (<= 48 hours)
    const onTime = data.filter(d => {
      if (!d.booking_date || !d.delivery_date) return false;
      const booking = new Date(d.booking_date);
      const delivery = new Date(d.delivery_date);
      const hoursDiff = (delivery.getTime() - booking.getTime()) / (1000 * 60 * 60);
      return hoursDiff <= 48;
    }).length;

    const otpVerified = data.filter(d => d.otp_verified === true).length;

    let totalHours = 0;
    let validDeliveries = 0;
    data.forEach(d => {
      if (d.booking_date && d.delivery_date) {
        const booking = new Date(d.booking_date);
        const delivery = new Date(d.delivery_date);
        const hours = (delivery.getTime() - booking.getTime()) / (1000 * 60 * 60);
        if (hours >= 0) {
          totalHours += hours;
          validDeliveries++;
        }
      }
    });

    return {
      onTimeRate: total > 0 ? (onTime / total) * 100 : 0,
      otpRate: total > 0 ? (otpVerified / total) * 100 : 0,
      avgDeliveryTime: validDeliveries > 0 ? totalHours / validDeliveries : 0,
      totalDeliveries: total
    };
  }

  /**
   * Get complaint metrics
   */
  static async getComplaintMetrics(
    dateRange: DateRange,
    agentId?: string
  ): Promise<ComplaintMetrics> {
    // Get complaints
    let complaintQuery = supabase
      .from('complaints')
      .select('date_received, resolution_date, complaint_type, status')
      .gte('date_received', dateRange.start)
      .lte('date_received', dateRange.end);

    if (agentId) {
      complaintQuery = complaintQuery.eq('handling_agent_id_masked', agentId);
    }

    const { data: complaints, error: complaintError } = await complaintQuery;

    // Get sales count for rate calculation
    const { count: salesCount } = await supabase
      .from('sales')
      .select('*', { count: 'exact', head: true })
      .gte('date', dateRange.start)
      .lte('date', dateRange.end);

    if (complaintError || !complaints) {
      return {
        complaintRate: 0,
        avgResolutionTime: 0,
        byType: []
      };
    }

    const totalComplaints = complaints.length;
    const complaintRate = salesCount && salesCount > 0
      ? (totalComplaints / salesCount) * 1000
      : 0;

    // Calculate resolution times
    let totalResolutionDays = 0;
    let resolvedCount = 0;
    complaints.forEach(c => {
      if (c.date_received && c.resolution_date) {
        const received = new Date(c.date_received);
        const resolved = new Date(c.resolution_date);
        const days = (resolved.getTime() - received.getTime()) / (1000 * 60 * 60 * 24);
        if (days >= 0) {
          totalResolutionDays += days;
          resolvedCount++;
        }
      }
    });

    // By type
    const typeMap = new Map<string, { count: number; resolved: number }>();
    complaints.forEach(c => {
      const type = c.complaint_type || 'Unknown';
      if (!typeMap.has(type)) {
        typeMap.set(type, { count: 0, resolved: 0 });
      }
      const current = typeMap.get(type)!;
      typeMap.set(type, {
        count: current.count + 1,
        resolved: current.resolved + (c.status?.toLowerCase().includes('resolve') || c.resolution_date ? 1 : 0)
      });
    });

    const byType = Array.from(typeMap.entries()).map(([type, stats]) => ({
      type,
      ...stats
    }));

    return {
      complaintRate,
      avgResolutionTime: resolvedCount > 0 ? totalResolutionDays / resolvedCount : 0,
      byType
    };
  }

  /**
   * Get inventory metrics
   */
  static async getInventoryMetrics(
    dateRange: DateRange,
    cylinderType?: string[],
    agentId?: string
  ): Promise<InventoryMetrics> {
    let query = supabase
      .from('inventory')
      .select('date, cylinder_type, initial_qty, received, issued, available')
      .gte('date', dateRange.start)
      .lte('date', dateRange.end)
      .order('date', { ascending: true });

    if (cylinderType && cylinderType.length > 0) {
      query = query.in('cylinder_type', cylinderType);
    }

    if (agentId) {
      query = query.eq('agent_id_masked', agentId);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      return {
        turnover: 0,
        stockOutDays: 0,
        avgAvailable: 0,
        byType: []
      };
    }

    // Calculate turnover (Issued / Average Available)
    const totalIssued = data.reduce((sum, r) => sum + Number(r.issued || 0), 0);
    const totalAvailable = data.reduce((sum, r) => sum + Number(r.available || 0), 0);
    const avgAvailable = data.length > 0 ? totalAvailable / data.length : 0;
    const turnover = avgAvailable > 0 ? totalIssued / avgAvailable : 0;

    // Stock-out days (when Available = 0)
    const stockOutDays = data.filter(r => Number(r.available || 0) === 0).length;

    // By type
    const typeMap = new Map<string, { available: number; issued: number; count: number }>();
    data.forEach(r => {
      const type = r.cylinder_type || 'Unknown';
      if (!typeMap.has(type)) {
        typeMap.set(type, { available: 0, issued: 0, count: 0 });
      }
      const current = typeMap.get(type)!;
      typeMap.set(type, {
        available: current.available + Number(r.available || 0),
        issued: current.issued + Number(r.issued || 0),
        count: current.count + 1
      });
    });

    const byType = Array.from(typeMap.entries()).map(([type, stats]) => ({
      type,
      available: stats.available,
      issued: stats.issued,
      turnover: stats.available > 0 ? stats.issued / stats.available : 0
    }));

    return {
      turnover,
      stockOutDays,
      avgAvailable,
      byType
    };
  }

  /**
   * Get staff metrics
   */
  static async getStaffMetrics(): Promise<{
    total: number;
    byRole: Array<{ role: string; count: number }>;
    active: number;
  }> {
    const { data, error } = await supabase
      .from('staff')
      .select('role, active');

    if (error || !data) {
      return { total: 0, byRole: [], active: 0 };
    }

    const active = data.filter(s => s.active === true).length;
    const roleMap = new Map<string, number>();
    data.forEach(s => {
      const role = s.role || 'Unknown';
      roleMap.set(role, (roleMap.get(role) || 0) + 1);
    });

    const byRole = Array.from(roleMap.entries()).map(([role, count]) => ({
      role,
      count
    }));

    return {
      total: data.length,
      byRole,
      active
    };
  }

  /**
   * Get driver metrics
   */
  static async getDriverMetrics(): Promise<{
    total: number;
    active: number;
  }> {
    const { data, error } = await supabase
      .from('drivers')
      .select('active');

    if (error || !data) {
      return { total: 0, active: 0 };
    }

    const active = data.filter(d => d.active === true).length;

    return {
      total: data.length,
      active
    };
  }
}
