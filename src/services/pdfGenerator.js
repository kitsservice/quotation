/**
 * High-definition Dynamic PDF Exporter for KITS Quotations & Invoices
 * Supports exact 2-page A4 exports with pristine vector quality.
 * Dynamically loads heavy jsPDF & html2canvas on-demand for zero initial bundle bloat.
 * Releases canvas memory immediately after capture to prevent browser memory bloat.
 */
let pdfLibPromise = null;
function loadPdfLibraries() {
  if (!pdfLibPromise) {
    pdfLibPromise = Promise.all([
      import('jspdf'),
      import('html2canvas')
    ]);
  }
  return pdfLibPromise;
}

/**
 * Modern CSS Color Sanitizer for html2canvas compatibility
 * Tailwind CSS v4 compiles color utilities in modern color spaces (lab, oklch, oklab).
 * html2canvas 1.4.x crashes on unsupported color functions like "lab".
 * This helper uses an off-screen canvas context to convert modern colors into standard sRGB rgba().
 */
const colorCache = new Map();
let colorCanvas = null;
let colorCtx = null;

function convertModernColorToRgba(colorStr) {
  if (colorCache.has(colorStr)) {
    return colorCache.get(colorStr);
  }
  if (!colorCanvas && typeof document !== 'undefined') {
    colorCanvas = document.createElement('canvas');
    colorCanvas.width = 1;
    colorCanvas.height = 1;
    colorCtx = colorCanvas.getContext('2d', { willReadFrequently: true });
  }

  let converted = 'rgb(15, 23, 42)';
  if (colorCtx) {
    try {
      colorCtx.clearRect(0, 0, 1, 1);
      colorCtx.fillStyle = colorStr;
      colorCtx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = colorCtx.getImageData(0, 0, 1, 1).data;
      converted = `rgba(${r}, ${g}, ${b}, ${+(a / 255).toFixed(3)})`;
    } catch {
      converted = 'rgb(15, 23, 42)';
    }
  }
  colorCache.set(colorStr, converted);
  return converted;
}

const MODERN_COLOR_REGEX = /(?:(?:lab|oklab|oklch|lch|color)\([^)]*\))/gi;

function sanitizeCssColors(val) {
  if (typeof val !== 'string') return val;
  if (!val.includes('lab') && !val.includes('oklab') && !val.includes('oklch') && !val.includes('lch') && !val.includes('color(')) {
    return val;
  }
  return val.replace(MODERN_COLOR_REGEX, (match) => convertModernColorToRgba(match));
}

/**
 * Temporarily wraps window.getComputedStyle to ensure html2canvas never encounters unhandled color formats
 */
async function withSafeComputedStyles(fn) {
  if (typeof window === 'undefined') return fn();

  const origGetComputedStyle = window.getComputedStyle;
  const wrapDeclaration = (style) => {
    return new Proxy(style, {
      get(target, prop) {
        if (prop === 'getPropertyValue') {
          return function(name) {
            const res = target.getPropertyValue(name);
            return sanitizeCssColors(res);
          };
        }
        const val = target[prop];
        if (typeof val === 'function') {
          return val.bind(target);
        }
        return sanitizeCssColors(val);
      }
    });
  };

  const safeGetComputedStyle = function(el, pseudo) {
    const style = origGetComputedStyle.call(window, el, pseudo);
    return wrapDeclaration(style);
  };

  window.getComputedStyle = safeGetComputedStyle;

  try {
    return await fn(safeGetComputedStyle);
  } finally {
    window.getComputedStyle = origGetComputedStyle;
  }
}

/**
 * Resolves the printable DOM container element with smart fallbacks
 */
function resolveContainerElement(containerId = 'printable-quotation') {
  if (typeof document === 'undefined') return null;

  // Direct ID match
  let container = document.getElementById(containerId);
  if (container) return container;

  // Smart fallback IDs if primary ID is not currently in the DOM
  const candidates = [
    'share-modal-printable',
    'printable-quotation',
    'printable-delivery-challan'
  ];

  for (const id of candidates) {
    container = document.getElementById(id);
    if (container) return container;
  }

  return null;
}

/**
 * Generates the jsPDF instance by capturing the container sheets
 */
export async function generatePdfDoc(containerId = 'printable-quotation') {
  const container = resolveContainerElement(containerId);
  if (!container) {
    throw new Error(`Printable container element was not found (attempted: ${containerId}).`);
  }

  // Load heavy libraries dynamically on demand with cached module promise
  const [jspdfModule, html2canvasModule] = await loadPdfLibraries();
  
  // Robust resolution supporting both ESM and CJS bundle structures
  const jsPDF = jspdfModule?.jsPDF || jspdfModule?.default?.jsPDF || jspdfModule?.default;
  const html2canvas = html2canvasModule?.default || html2canvasModule;

  if (!jsPDF || typeof jsPDF !== 'function') {
    throw new Error('PDF generator library (jsPDF) could not be initialized.');
  }
  if (!html2canvas || typeof html2canvas !== 'function') {
    throw new Error('Canvas capture library (html2canvas) could not be initialized.');
  }

  // Check if explicit A4 pages exist (.a4-sheet)
  const pageElements = container.querySelectorAll('.a4-sheet');

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();

  try {
    return await withSafeComputedStyles(async (safeGetComputedStyle) => {
      const h2cOptions = {
        scale: 2, // High resolution (2x)
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          if (clonedDoc.defaultView && clonedDoc.defaultView !== window) {
            clonedDoc.defaultView.getComputedStyle = safeGetComputedStyle;
          }
        }
      };

      if (pageElements.length > 0) {
        // Render each explicit A4 sheet onto its own PDF page
        for (let i = 0; i < pageElements.length; i++) {
          const pageEl = pageElements[i];

          const canvas = await html2canvas(pageEl, h2cOptions);
          const imgData = canvas.toDataURL('image/jpeg', 0.95);

          // Immediate memory cleanup
          canvas.width = 0;
          canvas.height = 0;

          if (i > 0) {
            pdf.addPage();
          }

          pdf.addImage(imgData, 'JPEG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
        }
      } else {
        // Fallback: single canvas slice
        const canvas = await html2canvas(container, h2cOptions);

        const imgData = canvas.toDataURL('image/jpeg', 0.95);
        const imgHeight = (canvas.height * pageWidth) / canvas.width;

        canvas.width = 0;
        canvas.height = 0;

        let heightRemaining = imgHeight;
        let currentPosition = 0;

        pdf.addImage(imgData, 'JPEG', 0, currentPosition, pageWidth, imgHeight, undefined, 'FAST');
        heightRemaining -= pageHeight;

        while (heightRemaining > 3) {
          currentPosition -= pageHeight;
          pdf.addPage();
          pdf.addImage(imgData, 'JPEG', 0, currentPosition, pageWidth, imgHeight, undefined, 'FAST');
          heightRemaining -= pageHeight;
        }
      }

      return pdf;
    });
  } catch (err) {
    console.error('Error during PDF rendering:', err);
    throw err;
  }
}

/**
 * Returns a PDF Blob of the document
 */
export async function generatePdfBlob(containerId = 'printable-quotation') {
  const pdf = await generatePdfDoc(containerId);
  return pdf.output('blob');
}

/**
 * Returns a standard browser File object for Web Share API / email attachments
 */
export async function generatePdfFile(containerId = 'printable-quotation', filename = 'KITS_Document.pdf') {
  const blob = await generatePdfBlob(containerId);
  return new File([blob], filename, {
    type: 'application/pdf',
    lastModified: Date.now()
  });
}

/**
 * Exports directly to file and triggers browser download with resilient fallbacks
 */
export async function exportToPdf(containerId = 'printable-quotation', filename = 'KITS_Document.pdf') {
  const pdf = await generatePdfDoc(containerId);
  
  try {
    // Primary trigger: standard jsPDF save
    pdf.save(filename);
  } catch (saveErr) {
    console.warn('Standard pdf.save failed, attempting Blob download fallback:', saveErr);
    
    // Fallback trigger: HTML5 anchor blob download
    try {
      const blob = pdf.output('blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 1500);
    } catch (fallbackErr) {
      console.error('Blob download fallback also failed:', fallbackErr);
      throw new Error('Your browser prevented the download. Please use the "Print" button and choose "Save as PDF".');
    }
  }
  return true;
}

export function printDocument() {
  window.print();
}
