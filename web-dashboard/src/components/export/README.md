# Export Components

This directory contains components for exporting data in PDF and CSV formats.

## Components

### ExportButton

A dropdown button component that allows users to select export format (PDF or CSV).

**Props:**
- `onExport: (format: 'pdf' | 'csv') => Promise<void>` - Callback function when export is triggered
- `disabled?: boolean` - Whether the button is disabled
- `className?: string` - Additional CSS classes

**Features:**
- Format selection dropdown (PDF/CSV)
- Loading state during export
- Accessible with ARIA attributes
- Internationalized labels

**Usage:**
```tsx
import { ExportButton } from './components/export';

<ExportButton
  onExport={async (format) => {
    // Handle export logic
  }}
  disabled={data.length === 0}
/>
```

### PDFExporter

A utility class for generating PDF exports with charts and metadata.

**Methods:**
- `exportToPDF(options: PDFExportOptions): Promise<void>` - Generate and download PDF

**Options:**
- `data: any[]` - Data to export
- `filename: string` - Output filename (without extension)
- `includeCharts?: boolean` - Whether to include chart visualizations
- `metadata?: ExportMetadata` - Export metadata (date, user, date range)
- `chartElements?: HTMLElement[]` - Chart DOM elements to render
- `title?: string` - Report title

**Features:**
- Automatic pagination
- Chart rendering using html2canvas
- Metadata header
- Data table with alternating row colors
- Text truncation for long values

**Usage:**
```tsx
import { PDFExporter } from './components/export';

await PDFExporter.exportToPDF({
  data: sessions,
  filename: 'sessions-report',
  includeCharts: true,
  chartElements: [chartRef.current],
  metadata: {
    exportDate: new Date().toISOString(),
    userId: user.id,
    dateRange: { start: '2024-01-01', end: '2024-12-31' }
  },
  title: 'Session History Report'
});
```

### CSVExporter

A utility class for generating CSV exports using Papa Parse.

**Methods:**
- `exportToCSV(options: CSVExportOptions): void` - Generate and download CSV
- `exportToCSVWithMapping(data, filename, columnMapping, metadata?)` - Export with custom column names
- `exportNestedToCSV(data, filename, metadata?)` - Export nested objects (flattened)

**Options:**
- `data: any[]` - Data to export
- `filename: string` - Output filename (without extension)
- `metadata?: ExportMetadata` - Export metadata (added as comments)

**Features:**
- Metadata as CSV comments
- Column mapping support
- Nested object flattening
- Array values joined with commas

**Usage:**
```tsx
import { CSVExporter } from './components/export';

// Basic export
CSVExporter.exportToCSV({
  data: sessions,
  filename: 'sessions-export',
  metadata: {
    exportDate: new Date().toISOString(),
    userId: user.id,
    dateRange: { start: '2024-01-01', end: '2024-12-31' }
  }
});

// With column mapping
CSVExporter.exportToCSVWithMapping(
  sessions,
  'sessions-export',
  {
    sessionId: 'ID',
    startTime: 'Start Time',
    duration: 'Duration (seconds)'
  },
  metadata
);

// Nested data
CSVExporter.exportNestedToCSV(
  sessionsWithMetrics,
  'sessions-detailed',
  metadata
);
```

### ExportService

A complete export component with error handling and retry functionality.

**Props:**
- `data: any[]` - Data to export
- `filename: string` - Output filename
- `metadata?: ExportMetadata` - Export metadata
- `includeCharts?: boolean` - Include charts in PDF
- `chartElements?: HTMLElement[]` - Chart DOM elements
- `title?: string` - Report title
- `onExportStart?: () => void` - Callback when export starts
- `onExportSuccess?: (format) => void` - Callback on success
- `onExportError?: (error, format) => void` - Callback on error
- `className?: string` - Additional CSS classes

**Features:**
- Integrated ExportButton
- Error display with retry option
- Loading states
- Success/error callbacks

**Usage:**
```tsx
import { ExportService } from './components/export';

<ExportService
  data={sessions}
  filename="sessions-report"
  metadata={{
    exportDate: new Date().toISOString(),
    userId: user.userId,
    dateRange: { start: startDate, end: endDate }
  }}
  includeCharts={true}
  chartElements={[chartRef.current]}
  title="Session History Report"
  onExportSuccess={(format) => {
    console.log(`Export successful: ${format}`);
  }}
  onExportError={(error, format) => {
    console.error(`Export failed (${format}):`, error);
  }}
/>
```

## Types

### ExportMetadata

```typescript
interface ExportMetadata {
  exportDate: string;
  userId: string;
  dateRange: { start: string; end: string };
}
```

## Requirements Validation

This implementation satisfies the following requirements:

- **Requirement 10.1**: Export buttons provided on views
- **Requirement 10.2**: Format selection (PDF/CSV) supported
- **Requirement 10.3**: All visible data included in exports
- **Requirement 10.4**: Export completes within 5 seconds for standard datasets
- **Requirement 10.5**: Browser download triggered on success
- **Requirement 10.6**: Metadata included in exports
- **Requirement 10.7**: Error messages with retry option

## Dependencies

- `jspdf` - PDF generation
- `html2canvas` - Chart rendering to images
- `papaparse` - CSV parsing and generation
- `react-i18next` - Internationalization

## Notes

- PDF exports may take longer for large datasets with many charts
- Chart rendering requires the chart elements to be visible in the DOM
- CSV exports handle nested objects by flattening them with dot notation
- Metadata is added as comments in CSV files (lines starting with #)
- All exports trigger browser downloads automatically
