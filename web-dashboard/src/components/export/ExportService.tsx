import React, { useState } from 'react';
import { ExportButton } from './ExportButton';
import { PDFExporter, PDFExportOptions } from './PDFExporter';
import { CSVExporter, CSVExportOptions } from './CSVExporter';

export interface ExportServiceProps {
  data: any[];
  filename: string;
  metadata?: {
    exportDate: string;
    userId: string;
    dateRange: { start: string; end: string };
  };
  includeCharts?: boolean;
  chartElements?: HTMLElement[];
  title?: string;
  onExportStart?: () => void;
  onExportSuccess?: (format: 'pdf' | 'csv') => void;
  onExportError?: (error: Error, format: 'pdf' | 'csv') => void;
  className?: string;
}

export const ExportService: React.FC<ExportServiceProps> = ({
  data,
  filename,
  metadata,
  includeCharts = false,
  chartElements = [],
  title,
  onExportStart,
  onExportSuccess,
  onExportError,
  className,
}) => {
  const [error, setError] = useState<string | null>(null);
  const [retryFormat, setRetryFormat] = useState<'pdf' | 'csv' | null>(null);

  const handleExport = async (format: 'pdf' | 'csv') => {
    setError(null);
    setRetryFormat(null);

    if (onExportStart) {
      onExportStart();
    }

    try {
      if (format === 'pdf') {
        const pdfOptions: PDFExportOptions = {
          data,
          filename,
          includeCharts,
          metadata,
          chartElements,
          title,
        };
        await PDFExporter.exportToPDF(pdfOptions);
      } else {
        const csvOptions: CSVExportOptions = {
          data,
          filename,
          metadata,
        };
        CSVExporter.exportToCSV(csvOptions);
      }

      if (onExportSuccess) {
        onExportSuccess(format);
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Export failed');
      console.error(`Export error (${format}):`, error);
      setError(error.message);
      setRetryFormat(format);

      if (onExportError) {
        onExportError(error, format);
      }
    }
  };

  const handleRetry = () => {
    if (retryFormat) {
      handleExport(retryFormat);
    }
  };

  return (
    <div className={className}>
      <ExportButton onExport={handleExport} disabled={data.length === 0} />

      {error && (
        <div
          className="mt-4 p-4 bg-red-50 border border-red-200 rounded-md"
          role="alert"
        >
          <div className="flex items-start">
            <svg
              className="w-5 h-5 text-red-600 mt-0.5 mr-3 flex-shrink-0"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                clipRule="evenodd"
              />
            </svg>
            <div className="flex-1">
              <h3 className="text-sm font-medium text-red-800">Export Failed</h3>
              <p className="mt-1 text-sm text-red-700">{error}</p>
              {retryFormat && (
                <button
                  onClick={handleRetry}
                  className="mt-3 px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-md hover:bg-red-700 transition-colors"
                >
                  Retry Export
                </button>
              )}
            </div>
            <button
              onClick={() => {
                setError(null);
                setRetryFormat(null);
              }}
              className="ml-3 flex-shrink-0 text-red-600 hover:text-red-800"
              aria-label="Dismiss error"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
