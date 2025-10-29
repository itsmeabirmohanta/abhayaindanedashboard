// Data quality checks and validation utilities
import { DataQualityReport } from './types';

export class DataQualityChecker {
  static checkDataQuality(data: Record<string, unknown>[], schema: string[]): DataQualityReport {
    const report: DataQualityReport = {
      totalRecords: data.length,
      duplicateRecords: 0,
      missingValues: {},
      outliers: {},
      dataTypes: {},
      dateRange: { start: '', end: '' }
    };

    if (data.length === 0) return report;

    // Initialize missing values counter
    schema.forEach(field => {
      report.missingValues[field] = 0;
    });

    // Check for duplicates (assuming first column is ID)
    const idField = schema[0];
    const ids = data.map(record => record[idField]).filter(Boolean);
    const uniqueIds = new Set(ids);
    report.duplicateRecords = ids.length - uniqueIds.size;

    // Check missing values and data types
    data.forEach(record => {
      schema.forEach(field => {
        const value = record[field];
        
        // Count missing values
        if (value === null || value === undefined || value === '') {
          report.missingValues[field]++;
        }
        
        // Determine data type
        if (!report.dataTypes[field]) {
          report.dataTypes[field] = this.getDataType(value);
        }
      });
    });

    // Check for outliers in numeric fields
    schema.forEach(field => {
      const numericValues = data
        .map(record => record[field])
        .filter(value => typeof value === 'number' && !isNaN(value));
      
      if (numericValues.length > 0) {
        report.outliers[field] = this.detectOutliers(numericValues);
      }
    });

    // Determine date range
    const dateFields = schema.filter(field => 
      field.toLowerCase().includes('date') || 
      report.dataTypes[field] === 'date'
    );
    
    if (dateFields.length > 0) {
      const dates = data
        .flatMap(record => 
          dateFields.map(field => record[field]).filter(Boolean)
        )
        .map(date => new Date(date))
        .filter(date => !isNaN(date.getTime()))
        .sort((a, b) => a.getTime() - b.getTime());
      
      if (dates.length > 0) {
        report.dateRange.start = dates[0].toISOString().split('T')[0];
        report.dateRange.end = dates[dates.length - 1].toISOString().split('T')[0];
      }
    }

    return report;
  }

  private static getDataType(value: unknown): string {
    if (value === null || value === undefined) return 'null';
    if (typeof value === 'number') return 'number';
    if (typeof value === 'boolean') return 'boolean';
    if (typeof value === 'string') {
      // Check if it's a date
      const date = new Date(value);
      if (!isNaN(date.getTime()) && value.match(/^\d{4}-\d{2}-\d{2}/)) {
        return 'date';
      }
      return 'string';
    }
    return 'unknown';
  }

  private static detectOutliers(values: number[]): number {
    if (values.length < 4) return 0;
    
    const sorted = [...values].sort((a, b) => a - b);
    const q1 = this.percentile(sorted, 0.25);
    const q3 = this.percentile(sorted, 0.75);
    const iqr = q3 - q1;
    const lowerBound = q1 - 1.5 * iqr;
    const upperBound = q3 + 1.5 * iqr;
    
    return values.filter(value => value < lowerBound || value > upperBound).length;
  }

  private static percentile(sorted: number[], p: number): number {
    const index = p * (sorted.length - 1);
    const lower = Math.floor(index);
    const upper = Math.ceil(index);
    const weight = index % 1;
    
    if (upper >= sorted.length) return sorted[sorted.length - 1];
    return sorted[lower] * (1 - weight) + sorted[upper] * weight;
  }

  static cleanData(data: Record<string, unknown>[], schema: string[]): Record<string, unknown>[] {
    return data.map(record => {
      const cleaned: Record<string, unknown> = {};
      
      schema.forEach(field => {
        let value = record[field];
        
        // Clean string values
        if (typeof value === 'string') {
          value = value.trim().toUpperCase();
          
          // Handle empty strings
          if (value === '') {
            value = null;
          }
        }
        
        // Clean numeric values
        if (typeof value === 'number') {
          // Ensure non-negative for quantities and amounts
          if (field.toLowerCase().includes('qty') || 
              field.toLowerCase().includes('amount') ||
              field.toLowerCase().includes('quantity')) {
            value = Math.max(0, value);
          }
        }
        
        // Clean date values
        if (field.toLowerCase().includes('date') && value) {
          const date = new Date(value);
          if (!isNaN(date.getTime())) {
            // Convert to IST (UTC+5:30)
            const istDate = new Date(date.getTime() + (5.5 * 60 * 60 * 1000));
            value = istDate.toISOString().split('T')[0];
          }
        }
        
        cleaned[field] = value;
      });
      
      return cleaned;
    });
  }

  static removeDuplicates(data: Record<string, unknown>[], idField: string): Record<string, unknown>[] {
    const seen = new Set();
    return data.filter(record => {
      const id = record[idField];
      if (seen.has(id)) {
        return false;
      }
      seen.add(id);
      return true;
    });
  }

  static validateRequiredFields(data: Record<string, unknown>[], requiredFields: string[]): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];
    
    requiredFields.forEach(field => {
      const missingCount = data.filter(record => 
        !record[field] || record[field] === ''
      ).length;
      
      if (missingCount > 0) {
        errors.push(`${field}: ${missingCount} missing values`);
      }
    });
    
    return {
      valid: errors.length === 0,
      errors
    };
  }
}
