/**
 * Shared Document Classification & Normalization Utilities
 * Centralizes document type detection, phone sanitization, company name normalization,
 * and shared statutory constants to prevent cross-component duplication and bundle coupling.
 */

export const DEFAULT_DEMO_TERMS = `1. The above-mentioned materials are supplied solely for a 7-day demonstration/trial of the IOT PID Based Temperature Monitoring system.
2. The demonstration is provided Free of Cost (₹0/-).
3. All materials listed above remain the property of KITS Robotics and Automation Pvt. Ltd. and are to be returned in good working condition upon completion of the demonstration period.
4. The receiving party shall take reasonable care of the equipment during the demonstration period.`;

export const OFFICIAL_COMPANY_NAME = 'KITS ROBOTICS & AUTOMATION PVT.LTD.';

export const OLD_COMPANY_NAMES = [
  'KITS ROBOTICS AND AUTOMATION PVT.LTD.',
  'KITS Robotics and Automation Pvt.Ltd.',
  'KITS Robotics & Automation Pvt.Ltd',
  'KITS Robotics & Automation Pvt. Ltd.',
  'KITS Robotics and Automation Pvt.Ltd',
  'KITS ROBOTICS & AUTOMATION PVT. LTD.',
  'KITS ROBOTICS & AUTOMATION PVT.LTD',
  'KITS Robotics & Automation',
  'KITS Robotics & Automation Pvt Ltd'
];

const OLD_COMPANY_NAME_SET = new Set(OLD_COMPANY_NAMES);

export function normalizeCompanyName(rawName) {
  const trimmed = (rawName || '').trim();
  if (!trimmed || OLD_COMPANY_NAME_SET.has(trimmed)) {
    return OFFICIAL_COMPANY_NAME;
  }
  return rawName;
}

const SOFTWARE_EXCLUDED_PHONE_REGEX = /(?:^|\s*[/,-]\s*)9453536807(?:\s*[/,-]\s*|$)/g;
const MULTI_SPACE_REGEX = /\s+/g;
const TRIM_SEPARATORS_REGEX = /^[/\s,-]+|[/\s,-]+$/g;

export function cleanSoftwarePhone(rawPhone, fallback = '9823042432/7385582242') {
  if (!rawPhone || typeof rawPhone !== 'string') return fallback;
  const cleaned = rawPhone
    .replace(SOFTWARE_EXCLUDED_PHONE_REGEX, ' ')
    .replace(MULTI_SPACE_REGEX, ' ')
    .replace(TRIM_SEPARATORS_REGEX, '')
    .trim();
  return cleaned || fallback;
}

export function isDemoChallanDoc(doc) {
  if (!doc) return false;
  return Boolean(
    doc.isDemoChallan ||
    doc.documentType === 'Demo Challan' ||
    doc.type === 'demo-challan' ||
    doc.purpose === 'Demonstration / Exhibition' ||
    (typeof doc.challanNo === 'string' && (doc.challanNo.includes('DEMO') || doc.challanNo.includes('DCD')))
  );
}

export function isDeliveryChallanDoc(doc) {
  if (!doc) return false;
  return Boolean(
    isDemoChallanDoc(doc) ||
    doc.isDeliveryChallan ||
    doc.documentType === 'Delivery Challan' ||
    doc.type === 'challan'
  );
}

export function isTaxInvoiceDoc(doc) {
  if (!doc || isDeliveryChallanDoc(doc)) return false;
  return Boolean(
    doc.isTaxInvoice ||
    doc.documentType === 'Tax Invoice' ||
    doc.documentType === 'Final Invoice' ||
    doc.documentType === 'Invoice' ||
    (typeof doc.invoiceNo === 'string' && (doc.invoiceNo.includes('/INV/') || doc.invoiceNo.startsWith('INV-')))
  );
}

export function isProformaDoc(doc) {
  if (!doc || isDeliveryChallanDoc(doc) || isTaxInvoiceDoc(doc)) return false;
  return Boolean(
    doc.isProforma ||
    doc.documentType === 'Proforma Invoice' ||
    (typeof doc.quotationNumber === 'string' && doc.quotationNumber.startsWith('PI-')) ||
    (typeof doc.invoiceNo === 'string' && doc.invoiceNo.startsWith('PI-'))
  );
}

/**
 * Classifies any document into one of:
 * 'demo-challan' | 'challan' | 'invoice' | 'proforma' | 'quotation'
 */
export function classifyDocumentType(doc) {
  if (!doc) return 'quotation';
  if (isDemoChallanDoc(doc)) return 'demo-challan';
  if (isDeliveryChallanDoc(doc)) return 'challan';
  if (isTaxInvoiceDoc(doc)) return 'invoice';
  if (isProformaDoc(doc)) return 'proforma';
  return 'quotation';
}

export function getDocumentNumber(doc, fallback = 'Document') {
  if (!doc) return fallback;
  return doc.challanNo || doc.invoiceNo || doc.quotationNumber || fallback;
}
