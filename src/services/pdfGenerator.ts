import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ReportReturn, WelfareEvent } from '../types/chms';

export function generateReturnPDF(report: ReportReturn): void {
  const doc = new jsPDF();

  // Primary colors: Deep Navy (#0F172A) and COP Gold (#D4AF37)
  const navy = [15, 23, 42] as [number, number, number];
  const gold = [212, 175, 55] as [number, number, number];

  // Header Banner
  doc.setFillColor(navy[0], navy[1], navy[2]);
  doc.rect(0, 0, 210, 38, 'F');

  // Gold accent line
  doc.setFillColor(gold[0], gold[1], gold[2]);
  doc.rect(0, 38, 210, 3, 'F');

  // Church Title
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('THE CHURCH OF PENTECOST', 105, 14, { align: 'center' });

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(212, 175, 55);
  doc.text('BUOHO DISTRICT SECRETARIAT — SUAME AREA', 105, 22, { align: 'center' });

  doc.setFontSize(9);
  doc.setTextColor(200, 200, 200);
  doc.text('Official District Statistical & Operational Return', 105, 30, { align: 'center' });

  // Document Metadata Section
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(report.title, 14, 50);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);

  const leftMargin = 14;
  let currY = 58;

  doc.text(`Reference No: ${report.returnNumber}`, leftMargin, currY);
  doc.text(`Reporting Period: ${report.period}`, leftMargin + 90, currY);
  currY += 6;

  doc.text(
    `Jurisdiction: ${
      report.jurisdictionLevel === 'district'
        ? 'Buoho District (Consolidated)'
        : report.localAssemblyName || 'Local Assembly'
    }`,
    leftMargin,
    currY
  );
  doc.text(`Generated Date: ${report.createdAt}`, leftMargin + 90, currY);
  currY += 6;

  doc.text(`Submitted By: ${report.submittedBy} (${report.submittedRole})`, leftMargin, currY);
  doc.text(`Status: ${report.status.toUpperCase()}`, leftMargin + 90, currY);
  currY += 12;

  // Table of Summary Metrics
  const summary = report.dataSummary;
  const tableData = [
    ['Metric Description', 'Recorded Count / Total', 'Verification Status'],
    ['Total Verified Membership', summary.totalMembers.toLocaleString(), 'Confirmed'],
    ['New Converts (Period)', summary.newConverts.toLocaleString(), 'Verified'],
    ['Transferred In', summary.transfersIn.toLocaleString(), 'Verified'],
    ['Transferred Out', summary.transfersOut.toLocaleString(), 'Recorded'],
    ['Active Church Officers', summary.officersCount.toLocaleString(), 'Certified'],
    ['Average Service Attendance', summary.attendanceAverage.toLocaleString(), 'Audited'],
    ['Finance / Welfare Disbursed (GH₵)', `GH₵ ${summary.totalWelfareOrFinance.toLocaleString()}`, 'Reconciled'],
  ];

  autoTable(doc, {
    startY: currY,
    head: [tableData[0]],
    body: tableData.slice(1),
    theme: 'grid',
    headStyles: {
      fillColor: navy,
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10,
    },
    styles: {
      fontSize: 9,
      cellPadding: 5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  // Endorsement / Signature Block
  const finalY = (doc as any).lastAutoTable?.finalY || currY + 60;
  let sigY = finalY + 20;

  if (sigY > 250) {
    doc.addPage();
    sigY = 30;
  }

  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.text('OFFICIAL ATTESTATION & SIGNATURES', 14, sigY);

  sigY += 15;
  // Signature line 1
  doc.setDrawColor(200, 200, 200);
  doc.line(14, sigY, 90, sigY);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text('District Secretariat / Compiler', 14, sigY + 5);
  doc.text(report.submittedBy, 14, sigY + 10);

  // Signature line 2
  doc.line(120, sigY, 196, sigY);
  doc.text('District Pastor / Presiding Minister', 120, sigY + 5);
  doc.text('Ps. Thomas Appiah (District Overseer)', 120, sigY + 10);

  // Footer Note
  doc.setFontSize(7);
  doc.setTextColor(150, 150, 150);
  doc.text(
    `Buoho District CHMS — Generated on ${new Date().toLocaleString()} — Official Church Record`,
    105,
    285,
    { align: 'center' }
  );

  // Trigger real file download
  const sanitizedFilename = `Buoho_CHMS_${report.returnNumber.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
  doc.save(sanitizedFilename);
}

export function generateWelfareEventPDF(welfare: WelfareEvent): void {
  const doc = new jsPDF();
  const navy = [15, 23, 42] as [number, number, number];
  const gold = [212, 175, 55] as [number, number, number];

  // Header Banner
  doc.setFillColor(navy[0], navy[1], navy[2]);
  doc.rect(0, 0, 210, 36, 'F');
  doc.setFillColor(gold[0], gold[1], gold[2]);
  doc.rect(0, 36, 210, 3, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('THE CHURCH OF PENTECOST — BUOHO DISTRICT', 105, 14, { align: 'center' });

  doc.setFontSize(10);
  doc.setTextColor(212, 175, 55);
  doc.text(`OFFICERS WELFARE CONTRIBUTION REPORT: ${welfare.eventType.toUpperCase()}`, 105, 22, { align: 'center' });

  doc.setFontSize(8);
  doc.setTextColor(200, 200, 200);
  doc.text(`Official Reconciled Welfare Statement — Status: ${welfare.status.toUpperCase()}`, 105, 29, { align: 'center' });

  // Details
  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(welfare.title, 14, 48);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(71, 85, 105);

  doc.text(`Recipient: ${welfare.recipient}`, 14, 56);
  doc.text(`Declared Total: GH₵ ${welfare.declaredTotal?.toLocaleString() || 'N/A'}`, 120, 56);
  doc.text(`Date Recorded: ${welfare.createdAt}`, 14, 62);
  doc.text(`Calculated Total: GH₵ ${welfare.calculatedTotal.toLocaleString()}`, 120, 62);
  doc.text(`Payment Details: ${welfare.paymentInfo}`, 14, 68);
  doc.text(`Reconciliation: ${welfare.reconciled ? 'RECONCILED (Match)' : `Discrepancy (GH₵ ${welfare.difference})`}`, 120, 68);

  const tableRows = welfare.contributions.map((c, i) => [
    (i + 1).toString(),
    c.contributorName,
    c.matchedOfficerName ? `${c.matchedOfficerName} (${c.matchedLocalAssembly || 'District'})` : 'External / Member',
    c.matchStatus,
    `GH₵ ${c.amount.toFixed(2)}`,
    c.paymentStatus,
  ]);

  autoTable(doc, {
    startY: 74,
    head: [['#', 'Contributor Name', 'Officer Directory Match', 'Status', 'Amount', 'Payment']],
    body: tableRows,
    theme: 'grid',
    headStyles: {
      fillColor: navy,
      textColor: [255, 255, 255],
      fontSize: 8,
      fontStyle: 'bold',
    },
    styles: {
      fontSize: 8,
      cellPadding: 3.5,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
  });

  const finalY = (doc as any).lastAutoTable?.finalY || 180;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.text(`TOTAL RECONCILED AMOUNT: GH₵ ${welfare.calculatedTotal.toFixed(2)}`, 14, finalY + 10);

  const filename = `Buoho_Welfare_${welfare.eventType}_${welfare.recipient.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
  doc.save(filename);
}
