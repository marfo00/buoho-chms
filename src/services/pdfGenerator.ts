import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AppSettings,
  ChurchOfficer,
  FinancialTransaction,
  Household,
  Member,
  MembershipFormConfig,
  ReportReturn,
  TitheRecord,
  VisitationRecord,
  WelfareEvent,
} from '../types/chms';
import { formatIsoToDmy } from '../lib/dateUtils';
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

function getMemberFieldDisplayValue(member: Member, key: string, household?: Household | null): string {
  const boolStr = (v: boolean | undefined) => (v === true ? 'Yes' : v === false ? 'No' : '—');
  switch (key) {
    case 'gender': return member.gender || '—';
    case 'firstName': return member.firstName || member.fullName.split(' ')[0] || '—';
    case 'middleName': return member.middleName || '—';
    case 'lastName': {
      if (member.lastName) return member.lastName;
      const parts = member.fullName.split(' ');
      return parts.length > 1 ? parts[parts.length - 1] : '—';
    }
    case 'dateOfBirth': return formatIsoToDmy(member.dateOfBirth) || '—';
    case 'placeOfBirth': return member.placeOfBirth || '—';
    case 'hometown': return member.hometown || '—';
    case 'memberType': return member.memberType || (member.membershipStatus === 'New Convert' ? 'New Convert' : 'Member');
    case 'maritalStatus': return member.maritalStatus || '—';
    case 'occupation': return member.occupation || '—';
    case 'educationLevel':
      return member.educationLevel === 'Other' && member.educationOther
        ? `Other — ${member.educationOther}`
        : member.educationLevel || '—';
    case 'phone': return member.phone || '—';
    case 'email': return member.email || '—';
    case 'gps': {
      const gps = member.gps || household?.gps;
      return gps ? `${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)}` : '—';
    }
    case 'gpsAddress': return member.gpsAddress || '—';
    case 'digitalAddress': return member.digitalAddress || household?.digitalAddress || '—';
    case 'addressLine1': return member.addressLine1 || household?.residentialAddress || member.address || '—';
    case 'streetName': return member.streetName || '—';
    case 'cityTown': return member.cityTown || '—';
    case 'community': return member.community || household?.community || '—';
    case 'dateConverted': return formatIsoToDmy(member.dateConverted) || '—';
    case 'dateJoined': return formatIsoToDmy(member.dateJoined) || '—';
    case 'holyGhostBaptized': return boolStr(member.holyGhostBaptized);
    case 'holySpiritBaptismDate': return formatIsoToDmy(member.holySpiritBaptismDate) || '—';
    case 'waterBaptized': return boolStr(member.waterBaptized);
    case 'dateBaptized': return formatIsoToDmy(member.dateBaptized) || '—';
    case 'waterBaptismPlace': return member.waterBaptismPlace || '—';
    case 'waterBaptismDistrictOrChurch': return member.waterBaptismDistrictOrChurch || '—';
    case 'waterBaptismMinister': return member.waterBaptismMinister || '—';
    case 'dedicated': return member.dedicated === undefined ? '—' : boolStr(member.dedicated);
    case 'dedicationDate': return formatIsoToDmy(member.dedicationDate) || '—';
    case 'dedicationMinister': return member.dedicationMinister || '—';
    case 'dedicationChurch': return member.dedicationChurch || '—';
    case 'communicant': return boolStr(member.communicant);
    default: {
      const val = member.customFields?.[key];
      if (val === true) return 'Yes';
      if (val === false) return 'No';
      if (val == null || val === '') return '—';
      if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) return formatIsoToDmy(val);
      return String(val);
    }
  }
}

function drawFormBanner(
  doc: jsPDF,
  config: MembershipFormConfig,
  settings: AppSettings,
  rightSubtitle: string
) {
  const width = doc.internal.pageSize.getWidth();
  const logoSrc = settings.logoUrl || DEFAULT_LOGO;
  preloadLogo(logoSrc);
  const logoData = logoSrc.startsWith('data:image/') ? logoSrc : cachedLogoDataUrl;

  doc.setFillColor(...NAVY);
  doc.rect(0, 0, width, 30, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 30, width, 2, 'F');

  const textX = logoData ? 36 : 14;
  if (logoData) {
    try {
      doc.setFillColor(255, 255, 255);
      doc.circle(22.5, 15, 9.8, 'F');
      doc.addImage(logoData, 'JPEG', 14, 6.5, 17, 17);
    } catch {
      // ignore image errors
    }
  }

  doc.setTextColor(...GOLD);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(config.organizationTitle.toUpperCase(), textX, 11.5);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10.5);
  doc.text(config.formTitle.toUpperCase(), textX, 18.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(226, 232, 240);
  doc.text(`${settings.areaName} • ${settings.districtName}`, textX, 24.5);
  doc.text(rightSubtitle, width - 14, 24.5, { align: 'right' });
}

/**
 * Generates an A4 printable blank Church Membership Registration Form
 * dynamically synchronized with the currently published configurable form schema.
 */
export function generateBlankMembershipFormPdf(config?: MembershipFormConfig) {
  const settings = storageService.getSettings();
  const activeConfig = config || storageService.getMembershipFormConfig();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 12;
  const contentWidth = pageWidth - margin * 2;

  drawFormBanner(doc, activeConfig, settings, `Form v${activeConfig.version} • Printable A4`);

  let y = 37;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  const introLines = doc.splitTextToSize(activeConfig.introText, contentWidth);
  doc.text(introLines, margin, y);
  y += introLines.length * 3.8 + 2.5;

  // Assembly & Household quick header line for handwriting
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(margin, y, contentWidth, 12, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(...NAVY);
  doc.text('Local Assembly:', margin + 3, y + 5);
  doc.text('Household Code (if linked):', margin + contentWidth / 2 + 2, y + 5);
  doc.setDrawColor(148, 163, 184);
  doc.line(margin + 26, y + 5.5, margin + contentWidth / 2 - 4, y + 5.5);
  doc.line(margin + contentWidth / 2 + 39, y + 5.5, pageWidth - margin - 3, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(100, 116, 139);
  doc.text('Date Recorded (DD/MM/YYYY): ____ / ____ / ________', margin + 3, y + 10);
  doc.text('Recorded By: _________________________________', margin + contentWidth / 2 + 2, y + 10);
  y += 16;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 19) {
      doc.addPage();
      y = 14;
    }
  };

  const visibleSections = [...activeConfig.sections]
    .filter((s) => !s.hidden)
    .sort((a, b) => a.order - b.order);

  for (const section of visibleSections) {
    const visibleFields = [...section.fields]
      .filter((f) => f.enabled && !f.hidden)
      .sort((a, b) => a.order - b.order);
    if (visibleFields.length === 0) continue;

    ensureSpace(16);
    doc.setFillColor(...BLUE);
    doc.rect(margin, y, contentWidth, 6.8, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.text(section.title.toUpperCase(), margin + 3, y + 4.6);
    y += 9;

    // Pair consecutive half-width fields into 2 columns
    let i = 0;
    while (i < visibleFields.length) {
      const f1 = visibleFields[i];
      const next = visibleFields[i + 1];
      const isPair =
        f1.width === 'half' &&
        next &&
        next.width === 'half' &&
        f1.type !== 'long_text' &&
        next.type !== 'long_text';

      const rowFields = isPair ? [f1, next] : [f1];
      const rowHeight = f1.type === 'long_text' ? 15 : 10.5;
      ensureSpace(rowHeight + 2);

      const colWidth = isPair ? (contentWidth - 6) / 2 : contentWidth;

      rowFields.forEach((field, colIdx) => {
        const x = margin + colIdx * (colWidth + 6);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(7.4);
        doc.setTextColor(30, 41, 59);
        const label = `${field.label}${field.required ? ' *' : ''}`;
        doc.text(label, x, y);

        if (field.type === 'yes_no') {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.4);
          doc.rect(x, y + 2.2, 3.2, 3.2);
          doc.text('Yes', x + 4.5, y + 4.8);
          doc.rect(x + 18, y + 2.2, 3.2, 3.2);
          doc.text('No', x + 22.5, y + 4.8);
        } else if (field.type === 'multiple_choice' && field.options && field.options.length > 0) {
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.2);
          let ox = x;
          field.options.slice(0, 4).forEach((opt) => {
            doc.rect(ox, y + 2.2, 3.0, 3.0);
            doc.text(opt, ox + 4.2, y + 4.7);
            ox += Math.max(22, opt.length * 1.9 + 9);
          });
        } else if (field.type === 'checkbox') {
          doc.rect(x, y + 2.2, 3.2, 3.2);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.2);
          doc.text(field.helpText || 'Checked', x + 4.5, y + 4.8);
        } else if (field.type === 'date') {
          doc.setDrawColor(148, 163, 184);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(100, 116, 139);
          doc.text('____ / ____ / ________  (DD/MM/YYYY)', x, y + 5.8);
        } else if (field.type === 'long_text') {
          doc.setDrawColor(148, 163, 184);
          doc.line(x, y + 6, x + colWidth, y + 6);
          doc.line(x, y + 11.5, x + colWidth, y + 11.5);
        } else if (field.type === 'dropdown' && field.options && field.options.length > 0) {
          doc.setDrawColor(148, 163, 184);
          doc.line(x, y + 5.5, x + colWidth, y + 5.5);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(6.2);
          doc.setTextColor(100, 116, 139);
          const hint = field.options.slice(0, 5).join(' / ') + (field.options.length > 5 ? ' / ...' : '');
          doc.text(doc.splitTextToSize(`Options: ${hint}`, colWidth)[0], x, y + 8.3);
        } else {
          doc.setDrawColor(148, 163, 184);
          doc.line(x, y + 5.8, x + colWidth, y + 5.8);
        }
      });

      y += rowHeight;
      i += isPair ? 2 : 1;
    }

    y += 2;
  }

  // Official Sign-off block
  ensureSpace(22);
  y += 4;
  doc.setDrawColor(148, 163, 184);
  doc.line(margin, y + 9, margin + 70, y + 9);
  doc.line(pageWidth - margin - 70, y + 9, pageWidth - margin, y + 9);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text('Member / Respondent Signature & Date', margin, y + 13);
  doc.text('Presiding Elder / Secretary Signature & Date', pageWidth - margin - 70, y + 13);

  drawFooter(doc, settings);
  doc.save(`${settings.districtCode || 'cop'}-membership-registration-form-v${activeConfig.version}.pdf`);
}

/**
 * Generates an A4 filled Member Registration Sheet PDF synchronized with the form schema.
 */
export function generateMemberRegistrationPdf(
  member: Member,
  household?: Household | null,
  config?: MembershipFormConfig
) {
  const settings = storageService.getSettings();
  const activeConfig = config || storageService.getMembershipFormConfig();
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 12;

  drawFormBanner(doc, activeConfig, settings, `Member Record • ${member.memberCode || member.id}`);

  let y = 36;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(...NAVY);
  doc.text(member.fullName, margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${member.localAssemblyName}  •  ${member.memberType || member.membershipStatus}  •  Communicant: ${member.communicant ? 'Yes' : 'No'}`,
    margin,
    y + 4.8
  );
  if (household) {
    doc.text(
      `Household: ${household.name} (${household.householdCode})${member.relationshipToHead ? ` — ${member.relationshipToHead}` : ''}`,
      margin,
      y + 9.2
    );
    y += 12;
  } else {
    y += 8;
  }

  const sections = [...activeConfig.sections]
    .filter((s) => !s.hidden)
    .sort((a, b) => a.order - b.order);

  for (const section of sections) {
    const bodyRows: [string, string][] = [...section.fields]
      .filter((f) => f.enabled && !f.hidden)
      .sort((a, b) => a.order - b.order)
      .map((f) => [f.label, getMemberFieldDisplayValue(member, f.key, household)]);

    if (bodyRows.length === 0) continue;

    autoTable(doc, {
      startY: y,
      head: [[section.title, 'Recorded Information']],
      body: bodyRows,
      margin: { left: margin, right: margin },
      headStyles: { fillColor: BLUE, fontSize: 8, cellPadding: 2.2 },
      bodyStyles: { fontSize: 7.8, cellPadding: 2 },
      columnStyles: { 0: { cellWidth: 68, fontStyle: 'bold' } },
      alternateRowStyles: { fillColor: [248, 250, 252] },
    });

    y = ((doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY || y + 20) + 4;
  }

  // Include any historical custom fields not currently in visible sections
  if (member.customFields && Object.keys(member.customFields).length > 0) {
    const shownKeys = new Set(
      sections.flatMap((s) => s.fields.filter((f) => f.enabled && !f.hidden).map((f) => f.key))
    );
    const extraEntries = Object.entries(member.customFields).filter(([k, v]) => !shownKeys.has(k) && v !== '' && v != null);
    if (extraEntries.length > 0) {
      autoTable(doc, {
        startY: y,
        head: [['Additional Recorded Fields (Archived / Hidden)', 'Value']],
        body: extraEntries.map(([k, v]) => [k.replace(/_/g, ' '), String(v)]),
        margin: { left: margin, right: margin },
        headStyles: { fillColor: [71, 85, 105], fontSize: 8 },
        bodyStyles: { fontSize: 7.8 },
      });
    }
  }

  drawFooter(doc, settings);
  const safeName = member.fullName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`member-registration-${safeName}.pdf`);
}
