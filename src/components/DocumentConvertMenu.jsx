import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { 
  FileCheck2, 
  Receipt, 
  Truck, 
  PackageCheck, 
  ChevronDown 
} from 'lucide-react';

/**
 * Universal Document Conversion Dropdown Menu.
 * Uses React createPortal to render directly to document.body, guaranteeing
 * that the dropdown is never clipped by table boundaries, overflow-hidden,
 * or overflow-x-auto toolbars.
 */
function DocumentConvertMenu({
  document: doc,
  onConvert,
  variant = 'button', // 'button' | 'icon'
  buttonClassName = '',
  align = 'right' // 'left' | 'right'
}) {
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef(null);
  const dropdownRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: undefined, right: undefined });

  const updatePosition = useCallback(() => {
    if (!buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const menuWidth = 288;
    const menuHeight = 260;

    // Check vertical space (flip up if too close to viewport bottom)
    const spaceBelow = window.innerHeight - rect.bottom;
    const shouldFlipUp = spaceBelow < menuHeight && rect.top > menuHeight;
    const topPos = shouldFlipUp ? Math.max(8, rect.top - menuHeight - 6) : (rect.bottom + 6);

    let leftPos = undefined;
    let rightPos = undefined;

    if (align === 'left') {
      leftPos = Math.max(8, Math.min(rect.left, window.innerWidth - menuWidth - 8));
    } else {
      rightPos = Math.max(8, Math.min(window.innerWidth - rect.right, window.innerWidth - menuWidth - 8));
    }

    setCoords({
      top: topPos,
      left: leftPos,
      right: rightPos
    });
  }, [align]);

  const toggleOpen = useCallback((e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!isOpen) {
      updatePosition();
    }
    setIsOpen(prev => !prev);
  }, [isOpen, updatePosition]);

  useEffect(() => {
    if (!isOpen) return;

    const handleOutsideClick = (e) => {
      const target = e?.target;
      if (
        target && typeof target === 'object' && target instanceof Node && (
          (buttonRef.current && buttonRef.current.contains(target)) ||
          (dropdownRef.current && dropdownRef.current.contains(target))
        )
      ) {
        return;
      }
      setIsOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };

    const handleScrollOrResize = (e) => {
      const target = e?.target;
      if (target && typeof target === 'object' && target instanceof Node && dropdownRef.current && dropdownRef.current.contains(target)) {
        return;
      }
      setIsOpen(false);
    };

    window.addEventListener('mousedown', handleOutsideClick, true);
    window.addEventListener('touchstart', handleOutsideClick, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);

    return () => {
      window.removeEventListener('mousedown', handleOutsideClick, true);
      window.removeEventListener('touchstart', handleOutsideClick, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen]);

  if (!doc || !onConvert) return null;

  const isDemoChallanDoc = Boolean(
    doc.isDemoChallan || 
    doc.documentType === 'Demo Challan' || 
    doc.type === 'demo-challan' ||
    doc.purpose === 'Demonstration / Exhibition' || 
    (typeof doc.challanNo === 'string' && (doc.challanNo.includes('DEMO') || doc.challanNo.includes('DCD')))
  );
  const isChallanDoc = Boolean(
    isDemoChallanDoc || 
    doc.isDeliveryChallan || 
    doc.documentType === 'Delivery Challan' || 
    doc.type === 'challan'
  );
  const isTaxDoc = Boolean(
    !isChallanDoc && (
      doc.isTaxInvoice || 
      doc.documentType === 'Tax Invoice' || 
      doc.documentType === 'Final Invoice' ||
      doc.documentType === 'Invoice'
    )
  );
  const isProformaDoc = Boolean(
    !isChallanDoc && !isTaxDoc && (
      doc.isProforma || 
      doc.documentType === 'Proforma Invoice'
    )
  );
  const isStandardChallanDoc = isChallanDoc && !isDemoChallanDoc;
  const isQuotationDoc = !isTaxDoc && !isProformaDoc && !isChallanDoc;

  // Structured conversion permissions based on document hierarchy
  const canGenerateProforma = isQuotationDoc || isDemoChallanDoc;
  const canGenerateFinalInvoice = !isTaxDoc;
  const canGenerateDeliveryChallan = !isStandardChallanDoc;
  const canGenerateDemoChallan = !isDemoChallanDoc;

  const handleSelect = (targetType, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setIsOpen(false);
    if (typeof onConvert === 'function') {
      onConvert(doc, targetType);
    }
  };

  return (
    <div className="relative inline-block text-left shrink-0">
      {variant === 'button' ? (
        <button
          ref={buttonRef}
          type="button"
          onClick={toggleOpen}
          className={buttonClassName || "flex items-center space-x-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-full transition-all shadow-xs cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"}
          title="Create further documents (Proforma, Invoice, Delivery Challan, Demo Challan)"
        >
          <FileCheck2 className="w-3.5 h-3.5" />
          <span>Generate Document</span>
          <ChevronDown className={`w-3 h-3 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      ) : (
        <button
          ref={buttonRef}
          type="button"
          onClick={toggleOpen}
          className={buttonClassName || "p-1 sm:p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer flex items-center space-x-0.5"}
          title="Generate further document (Proforma, Invoice, Delivery Challan, Demo Challan)"
        >
          <FileCheck2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          <ChevronDown className={`w-2.5 h-2.5 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`} />
        </button>
      )}

      {isOpen && typeof document !== 'undefined' && createPortal(
        <div 
          ref={dropdownRef}
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            ...(coords.left !== undefined ? { left: `${coords.left}px` } : {}),
            ...(coords.right !== undefined ? { right: `${coords.right}px` } : {}),
            zIndex: 99999
          }}
          className="w-64 sm:w-72 bg-white rounded-2xl shadow-2xl border border-slate-200/90 p-1.5 animate-in fade-in zoom-in-95 duration-150 select-none"
        >
          <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
            Create Further Document
          </div>

          {/* 1. Proforma Invoice (Quotation or Demo Trial -> Proforma) */}
          {canGenerateProforma && (
            <button
              type="button"
              onClick={(e) => handleSelect('proforma', e)}
              className="w-full flex items-start space-x-2.5 px-3 py-2 rounded-xl text-left hover:bg-purple-50 transition-colors group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-purple-100 text-purple-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-800 group-hover:text-purple-700 flex items-center justify-between">
                  <span>Proforma Invoice</span>
                  <span className="text-[9px] font-mono text-purple-600 bg-purple-50 px-1 rounded border border-purple-200">PI</span>
                </div>
                <div className="text-[10px] text-slate-500 leading-tight">Commercial offer & advance payment terms</div>
              </div>
            </button>
          )}

          {/* 2. Final Invoice (Quotation, Proforma, or Challan -> Final Invoice) */}
          {canGenerateFinalInvoice && (
            <button
              type="button"
              onClick={(e) => handleSelect('tax-invoice', e)}
              className="w-full flex items-start space-x-2.5 px-3 py-2 rounded-xl text-left hover:bg-emerald-50 transition-colors group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Receipt className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-800 group-hover:text-emerald-700 flex items-center justify-between">
                  <span>Invoice</span>
                  <span className="text-[9px] font-mono text-emerald-600 bg-emerald-50 px-1 rounded border border-emerald-200">INV</span>
                </div>
                <div className="text-[10px] text-slate-500 leading-tight">Official invoice for billing & dispatch</div>
              </div>
            </button>
          )}

          {/* 3. Delivery Challan (Rule 55 - Quotation, Proforma, Final Invoice -> Delivery Challan) */}
          {canGenerateDeliveryChallan && (
            <button
              type="button"
              onClick={(e) => handleSelect('challan', e)}
              className="w-full flex items-start space-x-2.5 px-3 py-2 rounded-xl text-left hover:bg-blue-50 transition-colors group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Truck className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-800 group-hover:text-blue-700 flex items-center justify-between">
                  <span>Delivery Challan</span>
                  <span className="text-[9px] font-mono text-blue-600 bg-blue-50 px-1 rounded border border-blue-200">Rule 55</span>
                </div>
                <div className="text-[10px] text-slate-500 leading-tight">Goods dispatch for site installation</div>
              </div>
            </button>
          )}

          {/* 4. Demo Delivery Challan (Quotation, Proforma, Final Invoice -> Demo Challan) */}
          {canGenerateDemoChallan && (
            <button
              type="button"
              onClick={(e) => handleSelect('demo-challan', e)}
              className="w-full flex items-start space-x-2.5 px-3 py-2 rounded-xl text-left hover:bg-amber-50 transition-colors group cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <PackageCheck className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-800 group-hover:text-amber-700 flex items-center justify-between">
                  <span>Demo Delivery Challan</span>
                  <span className="text-[9px] font-mono text-amber-700 bg-amber-50 px-1 rounded border border-amber-200">Trial</span>
                </div>
                <div className="text-[10px] text-slate-500 leading-tight">7-Day trial / demo without rates & tax</div>
              </div>
            </button>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}

export default React.memo(DocumentConvertMenu);
