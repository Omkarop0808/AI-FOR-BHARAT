import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export interface ExportMetadata {
  exportDate: string;
  userId: string;
  dateRange: { start: string; end: string };
}

export interface PDFExportOptions {
  data: any[];
  filename: string;
  includeCharts?: boolean;
  metadata?: ExportMetadata;
  chartElements?: HTMLElement[];
  title?: string;
}

export class PDFExporter {
  /**
   * Export data to PDF format with optional charts and metadata
   */
  static async exportToPDF(options: PDFExportOptions): Promise<void> {
    const {
      data,
      filename,
      includeCharts = false,
      metadata,
      chartElements = [],
      title = 'Export Report',
    } = options;

    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      let yPosition = margin;

      // Add title
      pdf.setFontSize(18);
      pdf.setFont('helvetica', 'bold');
      pdf.text(title, margin, yPosition);
      yPosition += 10;

      // Add metadata if provided
      if (metadata) {
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'normal');
        pdf.text(`Export Date: ${metadata.exportDate}`, margin, yPosition);
        yPosition += 5;
        pdf.text(`User ID: ${metadata.userId}`, margin, yPosition);
        yPosition += 5;
        if (metadata.dateRange) {
          pdf.text(
            `Date Range: ${metadata.dateRange.start} - ${metadata.dateRange.end}`,
            margin,
            yPosition
          );
          yPosition += 5;
        }
        yPosition += 5;
      }

      // Add charts if requested
      if (includeCharts && chartElements.length > 0) {
        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Charts', margin, yPosition);
        yPosition += 8;

        for (const chartElement of chartElements) {
          // Check if we need a new page
          if (yPosition > pageHeight - 80) {
            pdf.addPage();
            yPosition = margin;
          }

          try {
            const canvas = await html2canvas(chartElement, {
              scale: 2,
              logging: false,
              useCORS: true,
            });

            const imgData = canvas.toDataURL('image/png');
            const imgWidth = pageWidth - 2 * margin;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;

            // Ensure image fits on page
            const maxHeight = pageHeight - yPosition - margin;
            const finalHeight = Math.min(imgHeight, maxHeight);
            const finalWidth = (canvas.width * finalHeight) / canvas.height;

            pdf.addImage(imgData, 'PNG', margin, yPosition, finalWidth, finalHeight);
            yPosition += finalHeight + 10;
          } catch (error) {
            console.error('Error rendering chart to PDF:', error);
            // Continue with other charts even if one fails
          }
        }

        yPosition += 5;
      }

      // Add data table
      if (data && data.length > 0) {
        // Check if we need a new page
        if (yPosition > pageHeight - 40) {
          pdf.addPage();
          yPosition = margin;
        }

        pdf.setFontSize(14);
        pdf.setFont('helvetica', 'bold');
        pdf.text('Data', margin, yPosition);
        yPosition += 8;

        // Get column headers from first data item
        const headers = Object.keys(data[0]);
        const columnWidth = (pageWidth - 2 * margin) / headers.length;

        // Draw table header
        pdf.setFontSize(10);
        pdf.setFont('helvetica', 'bold');
        pdf.setFillColor(240, 240, 240);
        pdf.rect(margin, yPosition - 5, pageWidth - 2 * margin, 7, 'F');

        headers.forEach((header, index) => {
          const xPos = margin + index * columnWidth;
          pdf.text(
            this.truncateText(header, columnWidth - 2),
            xPos + 1,
            yPosition
          );
        });
        yPosition += 7;

        // Draw table rows
        pdf.setFont('helvetica', 'normal');
        data.forEach((row, rowIndex) => {
          // Check if we need a new page
          if (yPosition > pageHeight - margin - 10) {
            pdf.addPage();
            yPosition = margin;

            // Redraw header on new page
            pdf.setFont('helvetica', 'bold');
            pdf.setFillColor(240, 240, 240);
            pdf.rect(margin, yPosition - 5, pageWidth - 2 * margin, 7, 'F');
            headers.forEach((header, index) => {
              const xPos = margin + index * columnWidth;
              pdf.text(
                this.truncateText(header, columnWidth - 2),
                xPos + 1,
                yPosition
              );
            });
            yPosition += 7;
            pdf.setFont('helvetica', 'normal');
          }

          // Alternate row colors
          if (rowIndex % 2 === 0) {
            pdf.setFillColor(250, 250, 250);
            pdf.rect(margin, yPosition - 5, pageWidth - 2 * margin, 7, 'F');
          }

          headers.forEach((header, index) => {
            const xPos = margin + index * columnWidth;
            const value = String(row[header] ?? '');
            pdf.text(this.truncateText(value, columnWidth - 2), xPos + 1, yPosition);
          });
          yPosition += 7;
        });
      }

      // Save the PDF
      pdf.save(`${filename}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      throw new Error('Failed to generate PDF export');
    }
  }

  /**
   * Truncate text to fit within specified width
   */
  private static truncateText(text: string, maxWidth: number): string {
    const charWidth = 2.5; // Approximate character width in mm
    const maxChars = Math.floor(maxWidth / charWidth);
    if (text.length <= maxChars) {
      return text;
    }
    return text.substring(0, maxChars - 3) + '...';
  }
}
