import { jsPDF } from 'jspdf';

interface PdfField {
  label: string;
  value: string;
}

interface PdfRelatedItem {
  title: string;
  lines: string[];
  sections?: PdfRelatedSection[];
}

interface PdfRelatedSection {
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

function drawHeader(doc: jsPDF, title: string, margin: number, pageWidth: number) {
  doc.setFillColor(18, 76, 102);
  doc.roundedRect(margin, margin, pageWidth - margin * 2, 24, 4, 4, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  doc.text(title, margin + 8, margin + 11);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('Reporte generado automaticamente', margin + 8, margin + 18);
  doc.setTextColor(33, 37, 41);
}

function drawSectionTitle(doc: jsPDF, title: string, margin: number, cursorY: number, contentWidth: number) {
  doc.setFillColor(232, 241, 245);
  doc.roundedRect(margin, cursorY, contentWidth, 9, 2, 2, 'F');
  doc.setTextColor(18, 76, 102);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(title, margin + 4, cursorY + 6);
  doc.setTextColor(33, 37, 41);
}

function drawInfoCard(
  doc: jsPDF,
  lines: string[],
  margin: number,
  cursorY: number,
  contentWidth: number,
  pageHeight: number,
) {
  const textLines = lines.flatMap((line) => doc.splitTextToSize(line, contentWidth - 12));
  const cardHeight = Math.max(16, textLines.length * 5 + 10);
  const nextY = ensureSpace(doc, cursorY, cardHeight, margin, pageHeight);

  doc.setDrawColor(214, 226, 232);
  doc.setFillColor(250, 252, 252);
  doc.roundedRect(margin, nextY, contentWidth, cardHeight, 3, 3, 'FD');
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(textLines, margin + 6, nextY + 8);

  return nextY + cardHeight + 4;
}

export function exportDetailPdf(config: PdfExportConfig) {
  const doc = new jsPDF();
  const margin = 10;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const contentWidth = pageWidth - margin * 2;
  let cursorY = margin;

  drawHeader(doc, config.title, margin, pageWidth);
  cursorY += 32;

  cursorY = ensureSpace(doc, cursorY, 18, margin, pageHeight);
  drawSectionTitle(doc, config.detailsTitle, margin, cursorY, contentWidth);
  cursorY += 13;

  const detailLines = config.details.map((field) => `${field.label}: ${field.value}`);
  cursorY = drawInfoCard(doc, detailLines, margin, cursorY, contentWidth, pageHeight);

  cursorY = ensureSpace(doc, cursorY, 18, margin, pageHeight);
  drawSectionTitle(doc, config.relatedTitle, margin, cursorY, contentWidth);
  cursorY += 13;

  if (config.relatedItems.length === 0) {
    cursorY = drawInfoCard(doc, [config.emptyRelatedText], margin, cursorY, contentWidth, pageHeight);
  } else {
    config.relatedItems.forEach((item, index) => {
      const estimatedLines = item.sections && item.sections.length > 0
        ? item.sections.flatMap((section) => [section.title, ...section.lines]).flatMap((line) => doc.splitTextToSize(line, contentWidth - 18))
        : item.lines.flatMap((line) => doc.splitTextToSize(line, contentWidth - 12));
      const hasTitle = item.title.trim().length > 0;
      const blockHeight = Math.max(24, estimatedLines.length * 5 + (item.sections && item.sections.length > 0 ? item.sections.length * 7 : 0) + (hasTitle ? 16 : 10));
      cursorY = ensureSpace(doc, cursorY, blockHeight, margin, pageHeight);

      doc.setDrawColor(214, 226, 232);
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(margin, cursorY, contentWidth, blockHeight, 4, 4, 'FD');
      let blockCursorY = cursorY + 10;

      if (hasTitle) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(18, 76, 102);
        doc.text(`${index + 1}. ${item.title}`, margin + 4, cursorY + 8);
        doc.setTextColor(33, 37, 41);
        blockCursorY = cursorY + 14;
      }

      if (item.sections && item.sections.length > 0) {
        item.sections.forEach((section) => {
          doc.setFillColor(243, 247, 249);
          doc.roundedRect(margin + 4, blockCursorY, contentWidth - 8, 7, 2, 2, 'F');
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(9);
          doc.text(section.title, margin + 7, blockCursorY + 5);
          blockCursorY += 10;

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(10);
          section.lines.forEach((line) => {
            const wrappedLines = doc.splitTextToSize(line, contentWidth - 12);
            doc.text(wrappedLines, margin + 6, blockCursorY);
            blockCursorY += wrappedLines.length * 5;
          });

          blockCursorY += 2;
        });
      } else {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        item.lines.forEach((line) => {
          const wrappedLines = doc.splitTextToSize(line, contentWidth - 8);
          doc.text(wrappedLines, margin + 4, blockCursorY);
          blockCursorY += wrappedLines.length * 5;
        });
      }

      cursorY += blockHeight + 5;
    });
  }

  doc.save(config.fileName);
}