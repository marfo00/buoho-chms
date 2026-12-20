import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AppSettings,
  ChurchOfficer,
  FinancialTransaction,
  ReportReturn,
  TitheRecord,
  VisitationRecord,
  WelfareEvent,
} from '../types/chms';
import { storageService } from './storageService';

const NAVY: [number, number, number] = [11, 27, 79];
const BLUE: [number, number, number] = [18, 48, 125];
const GOLD: [number, number, number] = [248, 195, 0];

const DEFAULT_LOGO = '/assets/aistudio/buoho_central_logo_3768320d.jpg';
let cachedLogoDataUrl: string | null = null;
let cachedLogoSrc: string | null = null;

function preloadLogo(src: string) {
  if (typeof Image === 'undefined' || !src) return;
  if (src.startsWith('data:image/')) {
    cachedLogoDataUrl = src;
    cachedLogoSrc = src;
    return;
  }
  if (cachedLogoSrc === src && cachedLogoDataUrl) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 160;
      canvas.height = 160;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 160, 160);
      ctx.drawImage(img, 4, 4, 152, 152);
      cachedLogoDataUrl = canvas.toDataURL('image/jpeg', 0.88);
      cachedLogoSrc = src;
    } catch {
      // ignore canvas errors
    }
  };
  img.src = src;
}

if (typeof window !== 'undefined') {
  preloadLogo(DEFAULT_LOGO);
}

function drawHeader(doc: jsPDF, title: string, subtitle: string, settings: AppSettings) {
  const width = doc.internal.pageSize.getWidth();
  const logoSrc = settings.logoUrl || DEFAULT_LOGO;
  preloadLogo(logoSrc);
  const logoData = logoSrc.startsWith('data:image/') ? logoSrc : cachedLogoDataUrl;

  doc.setFillColor(...NAVY);
  doc.rect(0, 0, width, 28, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 28, width, 1.8, 'F');

  const textX = logoData ? 35 : 14;
  if (logoData) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.circle(22, 14, 9.2, 'F');
      doc.addImage(logoData, 'JPEG', 14, 6, 16, 16);
    } catch {
      // fallback silently to text-only header
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(settings.organizationName.toUpperCase(), textX, 11);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(`${settings.areaName} • ${settings.districtName}`, textX, 17);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(...GOLD);
  doc.text(title, textX, 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240);
  doc.text(subtitle, width - 14, 24, { align: 'right' });
}

function drawFooter(doc: jsPDF, settings: AppSettings) {
  const pageCount = doc.getNumberOfPages();
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, height - 13, width - 14, height - 13);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `${settings.districtName} CHMS • Generated ${new Date().toLocaleDateString()} • Confidential Church Record`,
      14,
      height - 8
    );
    doc.text(`Page ${i} of ${pageCount}`, width - 14, height - 8, { align: 'right' });
  }
}

export function generateOfficersDirectoryPdf(officers: ChurchOfficer[], filterLabel = 'All Assemblies') {
  const settings = storageService.getSettings();
  const doc = new jsPDF({ orientation: 'landscape' });
  drawHeader(doc, 'Church Officers Directory', filterLabel, settings);

  autoTable(doc, {
    startY: 36,
    head: [['Name', 'Role', 'Assembly', 'Phone', 'Status', 'Verification']],
    body: officers.map((o) => [
      o.fullName,
      o.officerRole,
      o.localAssemblyName,
      o.phone || '—',
      o.status,
      o.verificationStatus,
    ]),
    headStyles: { fillColor: BLUE, fontSize: 8.5 },
    bodyStyles: { fontSize: 8 },
    alternateRowStyles: { fillColor: [248, 250, 252] },
  });

  drawFooter(doc, settings);
  doc.save(`${settings.districtCode || 'district'}-officers-directory.pdf`);
}

export function generateWelfareEventPdf(event: WelfareEvent) {
  const settings = storageService.getSettings();
  const doc = new jsPDF();
  drawHeader(doc, 'Officers Welfare Reconciliation Sheet', `Status: ${event.status}`, settings);

  const sym = settings.currencySymbol || 'GH₵';
  const declaredStr = event.declaredTotal !== null ? `${sym} ${event.declaredTotal.toLocaleString()}` : 'Not declared';
  const reconLabel =
    event.declaredTotal === null
      ? 'No Declared Total'
      : event.reconciled
      ? 'Reconciled'
      : `Difference: ${sym} ${event.difference.toLocaleString()}`;

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.text(event.title, 14, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.text(`Event Type: ${event.eventType}   |   Recipient: ${event.recipient || '—'}`, 14, 44);
  doc.text(`Declared Total: ${declaredStr}   |   Calculated Total: ${sym} ${event.calculatedTotal.toLocaleString()}   |   ${reconLabel}`, 14, 50);

  autoTable(doc, {
    startY: 57,
    head: [['Contributor', 'Matched Officer', 'Assembly', `Amount (${sym})`, 'Match', 'Payment Status']],
    body: event.contributions.map((c) => [
      c.contributorName,
      c.matchedOfficerName || (c.isJoint ? 'Joint (unsplit)' : 'Unmatched'),
      c.matchedLocalAssembly || '—',
      c.amount.toLocaleString(),
      c.matchStatus,
      c.paymentStatus,
    ]),
    headStyles: { fillColor: BLUE, fontSize: 8 },
    bodyStyles: { fontSize: 7.5 },
  });

  drawFooter(doc, settings);
  doc.save(`welfare-${event.id}.pdf`);
}

export function generateReturnPdf(ret: ReportReturn) {
  const settings = storageService.getSettings();
  const doc = new jsPDF();
  drawHeader(doc, ret.title, `${ret.returnNumber} • Status: ${ret.status}`, settings);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(9);
  doc.text(`Period: ${ret.period}`, 14, 39);
  doc.text(`Scope: ${ret.localAssemblyName || ret.districtName}`, 14, 45);
  doc.text(`Submitted By: ${ret.submittedBy} (${ret.submittedRole})`, 14, 51);
  doc.text(`Approval Status: ${ret.status}${ret.approvedBy ? ` (by ${ret.approvedBy})` : ''}`, 14, 57);

  const sym = settings.currencySymbol || 'GH₵';
  autoTable(doc, {
    startY: 64,
    head: [['Metric', 'Recorded Value']],
    body: [
      ['Total Recorded Members', String(ret.dataSummary.totalMembers)],
      ['New Converts', String(ret.dataSummary.newConverts)],
      ['Transfers In', String(ret.dataSummary.transfersIn)],
      ['Transfers Out', String(ret.dataSummary.transfersOut)],
      ['Active Officers', String(ret.dataSummary.officersCount)],
      ['Average Recorded Attendance', String(ret.dataSummary.attendanceAverage)],
      [`Recorded Welfare / Finance Total`, `${sym} ${ret.dataSummary.totalWelfareOrFinance.toLocaleString()}`],
    ],
    headStyles: { fillColor: BLUE, fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
  });

  const finalY = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || 130;
  if (ret.dataSummary.notes) {
    doc.setFontSize(8.5);
    doc.text('Notes:', 14, finalY + 10);
    doc.setFontSize(8);
    doc.text(doc.splitTextToSize(ret.dataSummary.notes, 180), 14, finalY + 16);
  }

  // Dynamic signature lines (never hardcoded person unless set in district settings)
  const sigY = Math.min(250, finalY + 40);
  doc.setDrawColor(148, 163, 184);
  doc.line(14, sigY, 80, sigY);
  doc.line(120, sigY, 190, sigY);
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(settings.pastorName ? `${settings.pastorName} — District Pastor` : 'District Pastor Signature', 14, sigY + 5);
  doc.text(settings.clerkName ? `${settings.clerkName} — District Secretary` : 'District Secretary Signature', 120, sigY + 5);

  drawFooter(doc, settings);
  doc.save(`${ret.returnNumber || ret.id}.pdf`);
}

export function generateVisitationReportPdf(records: VisitationRecord[], label = 'District Visitation Report') {
  const settings = storageService.getSettings();
  const doc = new jsPDF({ orientation: 'landscape' });
  drawHeader(doc, label, `${records.length} visit record(s)`, settings);

  autoTable(doc, {
    startY: 36,
    head: [['Date', 'Assembly', 'Household / Member', 'Purpose', 'Team', 'Follow-Up', 'Summary']],
    body: records.map((r) => [
      r.visitDate,
      r.localAssemblyName,
      r.householdName || r.memberName || '—',
      r.purpose,
      r.teamMembers.join(', ') || '—',
      r.followUpRequired ? `Yes${r.nextVisitDate ? ` (${r.nextVisitDate})` : ''}` : 'No',
      r.summary,
    ]),
    headStyles: { fillColor: BLUE, fontSize: 8 },
    bodyStyles: { fontSize: 7.5 },
  });

  drawFooter(doc, settings);
  doc.save(`visitation-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function generateFinanceAuditPdf(
  transactions: FinancialTransaction[],
  tithes: TitheRecord[],
  periodLabel: string
) {
  const settings = storageService.getSettings();
  const sym = settings.currencySymbol || 'GH₵';
  const doc = new jsPDF();
  drawHeader(doc, 'Financial & Tithe Audit Sheet', periodLabel, settings);

  const totalInc = transactions.filter((t) => t.type === 'Income').reduce((s, t) => s + t.amount, 0);
  const totalExp = transactions.filter((t) => t.type === 'Expense').reduce((s, t) => s + t.amount, 0);
  const totalTithe = tithes.reduce((s, t) => s + t.amount, 0);

  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Recorded Income: ${sym} ${totalInc.toLocaleString()}   |   Expenses: ${sym} ${totalExp.toLocaleString()}   |   Net: ${sym} ${(totalInc - totalExp).toLocaleString()}`, 14, 38);
  doc.text(`Recorded Tithes: ${sym} ${totalTithe.toLocaleString()} (${tithes.length} receipt(s))`, 14, 44);

  autoTable(doc, {
    startY: 50,
    head: [['Ref', 'Date', 'Assembly', 'Type', 'Category', `Amount (${sym})`, 'Status']],
    body: transactions.map((t) => [
      t.referenceNumber,
      t.date,
      t.localAssemblyName || settings.districtName,
      t.type,
      t.categoryName,
      t.amount.toLocaleString(),
      t.verificationStatus,
    ]),
    headStyles: { fillColor: BLUE, fontSize: 7.5 },
    bodyStyles: { fontSize: 7 },
  });

  drawFooter(doc, settings);
  doc.save(`finance-audit-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export function generateTemplatePdf(title: string, header: string, fields: { label: string; value: string }[]) {
  const settings = storageService.getSettings();
  const doc = new jsPDF();
  drawHeader(doc, header || title, title, settings);

  autoTable(doc, {
    startY: 38,
    head: [['Field', 'Entry']],
    body: fields.map((f) => [f.label, f.value || '—']),
    headStyles: { fillColor: BLUE, fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    columnStyles: { 0: { cellWidth: 60, fontStyle: 'bold' } },
  });

  drawFooter(doc, settings);
  doc.save(`${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`);
}
