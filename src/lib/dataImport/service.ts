// Data Import Service
// Handles secure, idempotent imports with SHA-256 deduplication, type coercion, and audit logging

import { supabase } from '@/integrations/supabase/client';
import { HeaderNormalizer } from '@/lib/analytics/headerNormalizer';
import * as XLSX from 'xlsx';
import type { 
  SalesRecord, 
  DeliveryRecord, 
  InventoryRecord, 
  ComplaintRecord, 
  StaffRecord, 
  DriverRecord 
} from '@/lib/analytics/types';

export type SourceDataset = 'sales' | 'deliveries' | 'inventory' | 'complaints' | 'staff' | 'drivers';
export type ImportStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'partial';

export interface ImportJob {
  id: string;
  filename: string;
  source_dataset: SourceDataset;
  file_sha256: string;
  started_at: string;
  finished_at: string | null;
  status: ImportStatus;
  rows_inserted: number;
  rows_updated: number;
  rows_skipped: number;
  errors: Array<{ row: number; error: string; field?: string; value?: unknown }>;
  actor_id: string | null;
  created_at: string;
}

export interface ImportResult {
  jobId: string;
  status: ImportStatus;
  rowsInserted: number;
  rowsUpdated: number;
  rowsSkipped: number;
  errors: Array<{ row: number; error: string; field?: string; value?: unknown }>;
}

export interface SchemaValidation {
  matches: string[];
  missing: string[];
  extra: string[];
}

const BATCH_SIZE = 1500; // Process 1.5k rows per batch
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export class DataImportService {
  // Expected schemas for each dataset (lowercase with underscores to match DB schema)
  private static readonly SCHEMAS: Record<SourceDataset, string[]> = {
    sales: ['sale_id', 'date', 'consumer_id_masked', 'cylinder_type', 'quantity', 'sale_amount', 'payment_mode', 'distributor_id_masked', 'agent_id_masked'],
    deliveries: ['delivery_id', 'booking_date', 'delivery_date', 'status', 'otp_verified', 'location', 'delivery_agent_id_masked', 'delivery_route_id', 'feedback_rating', 'consumer_id_masked'],
    inventory: ['date', 'batch_id', 'cylinder_type', 'initial_qty', 'received', 'issued', 'available', 'safety_rechecked', 'agent_id_masked'],
    complaints: ['complaint_id', 'consumer_id_masked', 'date_received', 'complaint_type', 'description', 'status', 'resolution_date', 'handling_agent_id_masked', 'feedback'],
    staff: ['staff_id_masked', 'name', 'role', 'date_joined', 'phone_masked', 'aadhaar_masked', 'email_masked'],
    drivers: ['driver_id_masked', 'name', 'license_no_masked', 'vehicle_no', 'phone_masked', 'date_joined']
  };

  // Primary key fields (lowercase)
  private static readonly PRIMARY_KEYS: Record<SourceDataset, string> = {
    sales: 'sale_id',
    deliveries: 'delivery_id',
    inventory: 'id', // Note: inventory uses UUID, but we'll handle batch_id + date
    complaints: 'complaint_id',
    staff: 'staff_id_masked',
    drivers: 'driver_id_masked'
  };

  /**
   * Compute SHA-256 hash of file
   */
  static async computeSHA256(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  /**
   * Validate file before import
   */
  static validateFile(file: File): { valid: boolean; error?: string } {
    if (file.size > MAX_FILE_SIZE) {
      return { valid: false, error: `File size exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit` };
    }

    const validExtensions = ['.xlsx', '.xls'];
    const fileExtension = file.name.toLowerCase().substring(file.name.lastIndexOf('.'));
    
    if (!validExtensions.includes(fileExtension)) {
      return { valid: false, error: 'Only Excel files (.xlsx, .xls) are allowed' };
    }

    return { valid: true };
  }

  /**
   * Detect source dataset from filename
   */
  static detectDataset(filename: string): SourceDataset | null {
    const lower = filename.toLowerCase();
    if (lower.includes('sales')) return 'sales';
    if (lower.includes('delivery')) return 'deliveries';
    if (lower.includes('inventory')) return 'inventory';
    if (lower.includes('complaint')) return 'complaints';
    if (lower.includes('staff') || lower.includes('roster')) return 'staff';
    if (lower.includes('driver')) return 'drivers';
    return null;
  }

  /**
   * Validate schema against expected columns
   */
  static validateSchema(headers: string[], dataset: SourceDataset): SchemaValidation {
    const expectedSchema = this.SCHEMAS[dataset];
    return HeaderNormalizer.validateSchema(headers, expectedSchema);
  }

  /**
   * Check for duplicate file (same dataset + SHA-256)
   */
  static async checkDuplicate(dataset: SourceDataset, sha256: string): Promise<ImportJob | null> {
    const { data, error } = await supabase
      .from('import_jobs')
      .select('*')
      .eq('source_dataset', dataset)
      .eq('file_sha256', sha256)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
      console.error('Error checking duplicate:', error);
      return null;
    }

    return data || null;
  }

  /**
   * Parse Excel file
   */
  static async parseExcelFile(file: File): Promise<{
    headers: string[];
    normalizedHeaders: string[];
    rows: Record<string, unknown>[];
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
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: null });
          
          if (jsonData.length === 0) {
            reject(new Error('File is empty'));
            return;
          }

          // Extract headers and data
          const headers = (jsonData[0] as string[]).map(h => String(h || '').trim());
          const dataRows = jsonData.slice(1) as unknown[][];
          
          // Normalize headers
          const normalizedHeaders = HeaderNormalizer.normalizeHeaders(headers);
          
          // Convert rows to objects
          const rows = dataRows.map((row, rowIndex) => {
            const obj: Record<string, unknown> = {};
            headers.forEach((originalHeader, index) => {
              const normalizedHeader = normalizedHeaders[index];
              let value = row[index];
              
              // Trim string values
              if (typeof value === 'string') {
                value = value.trim();
              }
              
              obj[normalizedHeader] = value || null;
            });
            return obj;
          });

          resolve({ headers, normalizedHeaders, rows });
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

  /**
   * Coerce and validate data types
   */
  static coerceTypes(
    rows: Record<string, unknown>[],
    dataset: SourceDataset,
    errors: Array<{ row: number; error: string; field?: string; value?: unknown }>
  ): Record<string, unknown>[] {
    return rows.map((row, index) => {
      const coerced: Record<string, unknown> = { ...row };
      const schema = this.SCHEMAS[dataset];

      for (const field of schema) {
        let value = coerced[field];

        // Handle ID fields: trim and uppercase
        if (field.includes('_id') || field.includes('id_masked')) {
          if (typeof value === 'string') {
            coerced[field] = value.trim().toUpperCase();
          } else if (value === null || value === undefined || value === '') {
            coerced[field] = null;
          } else {
            coerced[field] = String(value).trim().toUpperCase();
          }
          continue;
        }

        // Handle dates: convert to IST timestamptz (or DATE for date_joined)
        if (field.includes('date')) {
          if (value === null || value === undefined || value === '') {
            coerced[field] = null;
          } else {
            let date: Date;
            if (value instanceof Date) {
              date = value;
            } else if (typeof value === 'string' || typeof value === 'number') {
              date = new Date(value);
            } else {
              errors.push({
                row: index + 2, // +2 because header row + 0-indexed
                error: `Invalid date format for ${field}`,
                field,
                value
              });
              coerced[field] = null;
              continue;
            }

            if (isNaN(date.getTime())) {
              errors.push({
                row: index + 2,
                error: `Invalid date value for ${field}`,
                field,
                value
              });
              coerced[field] = null;
            } else {
              // For date_joined (staff/drivers), store as date string (YYYY-MM-DD)
              // For other dates, store as ISO string (PostgreSQL timestamptz)
              if (field === 'date_joined') {
                coerced[field] = date.toISOString().split('T')[0];
              } else {
                coerced[field] = date.toISOString();
              }
            }
          }
          continue;
        }

        // Handle numeric fields
        if (field.includes('amount') || field.includes('qty') || field.includes('quantity') || field === 'feedback_rating') {
          // Quantity defaults to 1 if blank (for sales)
          if (field === 'quantity' && (value === null || value === undefined || value === '')) {
            coerced[field] = 1;
            continue;
          }
          
          if (value === null || value === undefined || value === '') {
            coerced[field] = null;
          } else {
            const num = typeof value === 'number' ? value : parseFloat(String(value));
            if (isNaN(num)) {
              errors.push({
                row: index + 2,
                error: `Invalid numeric value for ${field}`,
                field,
                value
              });
              coerced[field] = null;
            } else {
              // Cap absurd outliers (flag in errors but don't fail)
              if (num < 0) {
                errors.push({
                  row: index + 2,
                  error: `Negative value for ${field}, setting to 0`,
                  field,
                  value
                });
                coerced[field] = 0;
              } else if (num > 1000000 && (field.includes('qty') || field.includes('quantity'))) {
                errors.push({
                  row: index + 2,
                  error: `Outlier quantity detected for ${field}: ${num}`,
                  field,
                  value
                });
                coerced[field] = Math.min(num, 1000000); // Cap at 1M
              } else {
                coerced[field] = num;
              }
            }
          }
          continue;
        }

        // Handle boolean fields
        if (field === 'otp_verified' || field === 'safety_rechecked' || field === 'active') {
          if (value === null || value === undefined || value === '') {
            coerced[field] = false;
          } else if (typeof value === 'boolean') {
            coerced[field] = value;
          } else if (typeof value === 'string') {
            const lower = value.toLowerCase().trim();
            coerced[field] = lower === 'true' || lower === '1' || lower === 'yes' || lower === 'y';
          } else if (typeof value === 'number') {
            coerced[field] = value === 1 || value !== 0;
          } else {
            coerced[field] = Boolean(value);
          }
          continue;
        }

        // Handle email: lowercase and trim
        if (field === 'email_masked') {
          if (typeof value === 'string') {
            coerced[field] = value.trim().toLowerCase() || null;
          } else if (value === null || value === undefined || value === '') {
            coerced[field] = null;
          } else {
            coerced[field] = String(value).trim().toLowerCase() || null;
          }
          continue;
        }

        // Handle vehicle_no: uppercase, strip spaces
        if (field === 'vehicle_no') {
          if (typeof value === 'string') {
            coerced[field] = value.replace(/\s+/g, '').toUpperCase() || null;
          } else if (value === null || value === undefined || value === '') {
            coerced[field] = null;
          } else {
            coerced[field] = String(value).replace(/\s+/g, '').toUpperCase() || null;
          }
          continue;
        }

        // Handle text fields: trim
        if (typeof value === 'string') {
          coerced[field] = value.trim() || null;
        } else if (value === null || value === undefined || value === '') {
          coerced[field] = null;
        } else {
          coerced[field] = String(value).trim() || null;
        }
      }

      return coerced;
    });
  }

  /**
   * Remove duplicate primary keys (keep latest)
   */
  static deduplicateByPrimaryKey(
    rows: Record<string, unknown>[],
    dataset: SourceDataset,
    errors: Array<{ row: number; error: string; field?: string; value?: unknown }>
  ): Record<string, unknown>[] {
    const pkField = this.PRIMARY_KEYS[dataset];
    const seen = new Map<string, { row: Record<string, unknown>; index: number }>();

    rows.forEach((row, index) => {
      const pkValue = row[pkField];
      if (!pkValue) {
        errors.push({
          row: index + 2,
          error: `Missing primary key ${pkField}`,
          field: pkField
        });
        return;
      }

      const pk = String(pkValue).trim().toUpperCase();
      if (seen.has(pk)) {
        // Keep the later row (assuming it's more up-to-date)
        errors.push({
          row: seen.get(pk)!.index + 2,
          error: `Duplicate primary key ${pkField}=${pk}, skipping earlier row`,
          field: pkField,
          value: pk
        });
      }
      seen.set(pk, { row, index });
    });

    return Array.from(seen.values()).map(v => v.row);
  }

  /**
   * Import data with idempotent upserts
   */
  static async importData(
    dataset: SourceDataset,
    rows: Record<string, unknown>[],
    jobId: string,
    errors: Array<{ row: number; error: string; field?: string; value?: unknown }>
  ): Promise<{ inserted: number; updated: number; skipped: number }> {
    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    const pkField = this.PRIMARY_KEYS[dataset];
    const table = dataset;

    // Special handling for inventory (uses UUID, not Batch_ID as PK)
    if (dataset === 'inventory') {
      // For inventory, we need to check by Batch_ID + Date combination or insert new
      // Since it's UUID primary key, we'll do a different approach
      for (const row of rows) {
        try {
          const batchId = String(row.batch_id || '').trim().toUpperCase();
          const date = row.date;
          
          if (!batchId || !date) {
            errors.push({
              row: rows.indexOf(row) + 2,
              error: 'Missing batch_id or date for inventory record'
            });
            skipped++;
            continue;
          }

          // Check if record exists
          const { data: existing } = await supabase
            .from('inventory')
            .select('id')
            .eq('batch_id', batchId)
            .eq('date', date)
            .single();

          if (existing) {
            // Update existing
            const { error } = await supabase
              .from('inventory')
              .update({
                ...row,
                updated_at: new Date().toISOString()
              })
              .eq('id', existing.id);

            if (error) throw error;
            updated++;
          } else {
            // Insert new
            const { error } = await supabase
              .from('inventory')
              .insert({
                ...row,
                updated_at: new Date().toISOString()
              });

            if (error) throw error;
            inserted++;
          }
        } catch (error) {
          errors.push({
            row: rows.indexOf(row) + 2,
            error: `Failed to upsert inventory record: ${error instanceof Error ? error.message : String(error)}`
          });
          skipped++;
        }
      }

      return { inserted, updated, skipped };
    }

    // For other tables, process in batches
    // First, check which records exist (to count updates vs inserts)
    const existingPks = new Set<string>();
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch = rows.slice(i, i + BATCH_SIZE);
      const pkValues = batch.map(row => String(row[pkField] || '').trim().toUpperCase()).filter(Boolean);
      
      if (pkValues.length > 0) {
        const { data: existing } = await supabase
          .from(table)
          .select(pkField)
          .in(pkField, pkValues);

        if (existing) {
          existing.forEach(record => {
            const pk = String(record[pkField]).trim().toUpperCase();
            existingPks.add(pk);
          });
        }
      }
    }

    // Process in batches
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch = rows.slice(i, i + BATCH_SIZE);
      
      try {
        // Prepare batch for upsert
        const batchWithTimestamps = batch.map(row => ({
          ...row,
          updated_at: new Date().toISOString()
        }));

        // Use Supabase upsert (ON CONFLICT)
        const { error } = await supabase
          .from(table)
          .upsert(batchWithTimestamps, {
            onConflict: pkField,
            ignoreDuplicates: false
          });

        if (error) {
          throw error;
        }

        // Count based on what we checked earlier
        batch.forEach(row => {
          const pk = String(row[pkField] || '').trim().toUpperCase();
          if (existingPks.has(pk)) {
            updated++;
          } else {
            inserted++;
          }
        });

      } catch (error) {
        console.error(`Error processing batch ${Math.floor(i / BATCH_SIZE) + 1}:`, error);
        // Add to errors but continue
        batch.forEach((row, batchIndex) => {
          errors.push({
            row: i + batchIndex + 2,
            error: `Batch insert failed: ${error instanceof Error ? error.message : String(error)}`
          });
          skipped++;
        });
      }
    }

    return { inserted, updated, skipped };
  }

  /**
   * Perform lightweight linkage passes
   */
  static async performLinkage(dataset: SourceDataset, rows: Record<string, unknown>[]): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    if (dataset === 'deliveries') {
      // Try to link Consumer_ID_Masked if missing, using sales data within ±3 days
      for (const row of rows) {
        if (!row.consumer_id_masked && row.delivery_date) {
          const deliveryDate = new Date(row.delivery_date as string);
          const startDate = new Date(deliveryDate);
          startDate.setDate(startDate.getDate() - 3);
          const endDate = new Date(deliveryDate);
          endDate.setDate(endDate.getDate() + 3);

          // Try to find matching sales within date range
          // Note: This is a lightweight pass, won't update deliveries table
          // Just log missing links to audit
          await this.writeAuditLog(
            user.id,
            'deliveries',
            row.delivery_id as string,
            'link_miss',
            {
              missing_field: 'consumer_id_masked',
              delivery_date: row.delivery_date,
              attempted_linkage: true
            }
          );
        }
      }
    }

    // Log missing agent/driver references
    if (dataset === 'deliveries') {
      for (const row of rows) {
        if (row.delivery_agent_id_masked) {
          const agentId = String(row.delivery_agent_id_masked).trim().toUpperCase();
          // Check if agent exists in staff table
          const { data: staff } = await supabase
            .from('staff')
            .select('staff_id_masked')
            .eq('staff_id_masked', agentId)
            .single();

          if (!staff && agentId) {
            await this.writeAuditLog(
              user.id,
              'deliveries',
              row.delivery_id as string,
              'link_miss',
              {
                missing_reference: 'delivery_agent_id_masked',
                agent_id: agentId,
                entity: 'staff'
              }
            );
          }
        }
      }
    }

    if (dataset === 'sales') {
      for (const row of rows) {
        if (row.agent_id_masked) {
          const agentId = String(row.agent_id_masked).trim().toUpperCase();
          const { data: staff } = await supabase
            .from('staff')
            .select('staff_id_masked')
            .eq('staff_id_masked', agentId)
            .single();

          if (!staff && agentId) {
            await this.writeAuditLog(
              user.id,
              'sales',
              row.sale_id as string,
              'link_miss',
              {
                missing_reference: 'agent_id_masked',
                agent_id: agentId,
                entity: 'staff'
              }
            );
          }
        }
      }
    }
  }

  /**
   * Write audit log entry
   */
  static async writeAuditLog(
    actorId: string,
    entity: string,
    entityId: string | null,
    action: string,
    diff?: Record<string, unknown>
  ): Promise<void> {
    try {
      await supabase.from('audit_logs').insert({
        user_id: actorId,
        entity_type: entity,
        entity_id: entityId,
        action,
        diff: diff ? JSON.parse(JSON.stringify(diff)) : null,
        details: diff ? { diff } : null
      });
    } catch (error) {
      console.error('Error writing audit log:', error);
    }
  }

  /**
   * Main import function
   */
  static async importFile(
    file: File,
    dataset: SourceDataset,
    allowReimport: boolean = false
  ): Promise<ImportResult> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('Authentication required');
    }

    // Validate file
    const validation = this.validateFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    // Compute SHA-256
    const sha256 = await this.computeSHA256(file);

    // Check for duplicates
    const duplicate = await this.checkDuplicate(dataset, sha256);
    if (duplicate && !allowReimport) {
      throw new Error(`File already imported (job ${duplicate.id}, ${duplicate.status})`);
    }

    // Create import job
    const { data: job, error: jobError } = await supabase
      .from('import_jobs')
      .insert({
        filename: file.name,
        source_dataset: dataset,
        file_sha256: sha256,
        status: 'processing',
        actor_id: user.id
      })
      .select()
      .single();

    if (jobError || !job) {
      throw new Error(`Failed to create import job: ${jobError?.message}`);
    }

    const errors: Array<{ row: number; error: string; field?: string; value?: unknown }> = [];

    try {
      // Audit: import start
      await this.writeAuditLog(user.id, 'import_jobs', job.id, 'import_start', {
        filename: file.name,
        dataset
      });

      // Parse Excel file
      const { headers, normalizedHeaders, rows: rawRows } = await this.parseExcelFile(file);

      // Validate schema
      const schemaValidation = this.validateSchema(normalizedHeaders, dataset);
      if (schemaValidation.missing.length > 0) {
        errors.push({
          row: 0,
          error: `Missing required columns: ${schemaValidation.missing.join(', ')}`
        });
      }

      if (rawRows.length === 0) {
        throw new Error('No data rows found in file');
      }

      // Coerce types
      const coercedRows = this.coerceTypes(rawRows, dataset, errors);

      // Deduplicate by primary key
      const uniqueRows = this.deduplicateByPrimaryKey(coercedRows, dataset, errors);

      // Perform linkage (after import, as a separate pass)
      // Note: We'll skip this for now to avoid blocking, but it can run async
      // In production, you might want to run this as a background job

      // Import data
      const { inserted, updated, skipped } = await this.importData(dataset, uniqueRows, job.id, errors);

      // Update job status
      const status: ImportStatus = errors.length > uniqueRows.length * 0.5 ? 'partial' : 'completed';
      
      await supabase
        .from('import_jobs')
        .update({
          status,
          finished_at: new Date().toISOString(),
          rows_inserted: inserted,
          rows_updated: updated,
          rows_skipped: skipped + errors.length,
          errors: errors.slice(0, 1000) // Limit to 1000 errors
        })
        .eq('id', job.id);

      // Audit: import finish
      await this.writeAuditLog(user.id, 'import_jobs', job.id, 'import_finish', {
        rowsInserted: inserted,
        rowsUpdated: updated,
        rowsSkipped: skipped,
        errorCount: errors.length
      });

      return {
        jobId: job.id,
        status,
        rowsInserted: inserted,
        rowsUpdated: updated,
        rowsSkipped: skipped,
        errors: errors.slice(0, 1000)
      };

    } catch (error) {
      // Update job status to failed
      await supabase
        .from('import_jobs')
        .update({
          status: 'failed',
          finished_at: new Date().toISOString(),
          errors: [{ error: error instanceof Error ? error.message : String(error) }]
        })
        .eq('id', job.id);

      // Audit: import error
      await this.writeAuditLog(user.id, 'import_jobs', job.id, 'import_error', {
        error: error instanceof Error ? error.message : String(error)
      });

      throw error;
    }
  }

  /**
   * Get import job status
   */
  static async getImportJob(jobId: string): Promise<ImportJob | null> {
    const { data, error } = await supabase
      .from('import_jobs')
      .select('*')
      .eq('id', jobId)
      .single();

    if (error) {
      console.error('Error fetching import job:', error);
      return null;
    }

    return data as ImportJob;
  }

  /**
   * Get recent import jobs
   */
  static async getRecentImportJobs(limit: number = 10): Promise<ImportJob[]> {
    const { data, error } = await supabase
      .from('import_jobs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching import jobs:', error);
      return [];
    }

    return (data || []) as ImportJob[];
  }
}

