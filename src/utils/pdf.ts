import { jsPDF } from 'jspdf';

interface PdfField {
  label: string;
  value: string;
}

interface PdfRelatedItem {
  title: string;
  lines: string[];
}

interface PdfExportConfig {
  fileName: string;
  title: string;
  detailsTitle: string;
  details: PdfField[];
  relatedTitle: string;
  relatedItems: PdfRelatedItem[];
  emptyRelatedText: string;
}

function ensureSpace(doc: jsPDF, cursorY: number, requiredHeight: number, margin: number, pageHeight: number) {
  if (cursorY + requiredHeight <= pageHeight - margin) {
    return cursorY;
  }

  doc.addPage();
  return margin;
}

export function exportDetailPdf(config: PdfExportConfig) {
  const doc = new jsPDF();
  const margin = 16;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - margin * 2;
  let cursorY = margin;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(config.title, margin, cursorY);
  cursorY += 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(config.detailsTitle, margin, cursorY);
  cursorY += 8;

  doc.setFontSize(10);
  config.details.forEach((field) => {
    const lines = doc.splitTextToSize(`${field.label}: ${field.value}`, contentWidth);
    cursorY = ensureSpace(doc, cursorY, lines.length * 5 + 2, margin, pageHeight);
    doc.setFont('helvetica', 'normal');
    doc.text(lines, margin, cursorY);
    cursorY += lines.length * 5 + 2;
  });

  cursorY += 4;
  cursorY = ensureSpace(doc, cursorY, 10, margin, pageHeight);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(config.relatedTitle, margin, cursorY);
  cursorY += 8;

  doc.setFontSize(10);
  if (config.relatedItems.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.text(config.emptyRelatedText, margin, cursorY);
  } else {
    config.relatedItems.forEach((item, index) => {
      const blockLines = [item.title, ...item.lines].flatMap((line) => doc.splitTextToSize(line, contentWidth - 4));
      cursorY = ensureSpace(doc, cursorY, blockLines.length * 5 + 8, margin, pageHeight);

      doc.setFont('helvetica', 'bold');
      doc.text(`${index + 1}. ${item.title}`, margin, cursorY);
      cursorY += 5;

      doc.setFont('helvetica', 'normal');
      item.lines.forEach((line) => {
        const wrappedLines = doc.splitTextToSize(line, contentWidth - 4);
        doc.text(wrappedLines, margin + 4, cursorY);
        cursorY += wrappedLines.length * 5;
      });

      cursorY += 3;
    });
  }

  doc.save(config.fileName);
}