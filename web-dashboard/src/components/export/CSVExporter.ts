import Papa from 'papaparse';

export interface ExportMetadata {
  exportDate: string;
  userId: string;
  dateRange: { start: string; end: string };
}

export interface CSVExportOptions {
  data: any[];
  filename: string;
  metadata?: ExportMetadata;
}

export class CSVExporter {
  /**
   * Export data to CSV format with optional metadata
   */
  static exportToCSV(options: CSVExportOptions): void {
    const { data, filename, metadata } = options;

    try {
      if (!data || data.length === 0) {
        throw new Error('No data to export');
      }

      let csvContent = '';

      // Add metadata as comments if provided
      if (metadata) {
        csvContent += `# Export Date: ${metadata.exportDate}\n`;
        csvContent += `# User ID: ${metadata.userId}\n`;
        if (metadata.dateRange) {
          csvContent += `# Date Range: ${metadata.dateRange.start} - ${metadata.dateRange.end}\n`;
        }
        csvContent += '\n';
      }

      // Convert data to CSV using Papa Parse
      const csv = Papa.unparse(data, {
        header: true,
        skipEmptyLines: true,
      });

      csvContent += csv;

      // Create blob and trigger download
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);

      link.setAttribute('href', url);
      link.setAttribute('download', `${filename}.csv`);
      link.style.visibility = 'hidden';

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up the URL object
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error generating CSV:', error);
      throw new Error('Failed to generate CSV export');
    }
  }

  /**
   * Export data to CSV format with custom column mapping
   */
  static exportToCSVWithMapping(
    data: any[],
    filename: string,
    columnMapping: Record<string, string>,
    metadata?: ExportMetadata
  ): void {
    try {
      if (!data || data.length === 0) {
        throw new Error('No data to export');
      }

      // Transform data using column mapping
      const transformedData = data.map((row) => {
        const newRow: Record<string, any> = {};
        Object.entries(columnMapping).forEach(([originalKey, newKey]) => {
          if (originalKey in row) {
            newRow[newKey] = row[originalKey];
          }
        });
        return newRow;
      });

      this.exportToCSV({
        data: transformedData,
        filename,
        metadata,
      });
    } catch (error) {
      console.error('Error generating CSV with mapping:', error);
      throw new Error('Failed to generate CSV export');
    }
  }

  /**
   * Export nested data to CSV by flattening objects
   */
  static exportNestedToCSV(
    data: any[],
    filename: string,
    metadata?: ExportMetadata
  ): void {
    try {
      if (!data || data.length === 0) {
        throw new Error('No data to export');
      }

      // Flatten nested objects
      const flattenedData = data.map((row) => this.flattenObject(row));

      this.exportToCSV({
        data: flattenedData,
        filename,
        metadata,
      });
    } catch (error) {
      console.error('Error generating CSV from nested data:', error);
      throw new Error('Failed to generate CSV export');
    }
  }

  /**
   * Flatten nested object into single-level object with dot notation keys
   */
  private static flattenObject(
    obj: any,
    prefix: string = ''
  ): Record<string, any> {
    const flattened: Record<string, any> = {};

    Object.keys(obj).forEach((key) => {
      const value = obj[key];
      const newKey = prefix ? `${prefix}.${key}` : key;

      if (value === null || value === undefined) {
        flattened[newKey] = '';
      } else if (Array.isArray(value)) {
        flattened[newKey] = value.join(', ');
      } else if (typeof value === 'object' && !(value instanceof Date)) {
        Object.assign(flattened, this.flattenObject(value, newKey));
      } else {
        flattened[newKey] = value;
      }
    });

    return flattened;
  }
}
