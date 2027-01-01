import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  CheckCircle2,
  Clock,
  AlertCircle,
  ChevronDown,
  Check,
  Landmark,
  Smartphone,
  Banknote
} from 'lucide-react';

const STATUS_OPTIONS = [
  {
    value: 'Paid',
    label: 'Paid',
    desc: 'Full payment received',
    icon: CheckCircle2,
    triggerClass: 'bg-emerald-50 text-emerald-700 border-emerald-200/90 hover:bg-emerald-100/80 focus:ring-emerald-200',
    iconBgClass: 'bg-emerald-100 text-emerald-700',
    activeRowClass: 'bg-emerald-50/90 text-emerald-800'
  },
  {
    value: 'Unpaid',
    label: 'Unpaid',
    desc: 'Payment pending',
    icon: AlertCircle,
    triggerClass: 'bg-rose-50 text-rose-700 border-rose-200/90 hover:bg-rose-100/80 focus:ring-rose-200',
    iconBgClass: 'bg-rose-100 text-rose-700',
    activeRowClass: 'bg-rose-50/90 text-rose-800'
  },
  {
    value: 'Remaining',
    label: 'Remaining',
    desc: 'Partial / balance due',
    icon: Clock,
    triggerClass: 'bg-amber-50 text-amber-800 border-amber-200/90 hover:bg-amber-100/80 focus:ring-amber-200',
    iconBgClass: 'bg-amber-100 text-amber-700',
    activeRowClass: 'bg-amber-50/90 text-amber-800'
  }
];

const PAYMENT_MODE_OPTIONS = [
  {
    value: 'Cheque',
    label: 'Cheque',
    desc: 'Bank cheque clearance',
    icon: Landmark,
    iconBgClass: 'bg-blue-100 text-blue-700',
    activeRowClass: 'bg-blue-50/90 text-blue-800'
  },
  {
    value: 'UPI',
    label: 'UPI',
    desc: 'GPay / PhonePe / BHIM',
    icon: Smartphone,
    iconBgClass: 'bg-indigo-100 text-indigo-700',
    activeRowClass: 'bg-indigo-50/90 text-indigo-800'
  },
  {
    value: 'Cash',
    label: 'Cash',
    desc: 'Direct cash receipt',
    icon: Banknote,
    iconBgClass: 'bg-emerald-100 text-emerald-700',
    activeRowClass: 'bg-emerald-50/90 text-emerald-800'
  }
];

function PortalDropdown({
  buttonRef,
  isOpen,
  onClose,
  headerLabel,
  options,
  selectedValue,
  onSelect,
  width = 216
}) {
  const menuRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0 });

  useEffect(() => {
    if (!isOpen || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const estHeight = 195;
    const spaceBelow = window.innerHeight - rect.bottom;
    const flipUp = spaceBelow < estHeight && rect.top > estHeight;
    const top = flipUp ? Math.max(8, rect.top - estHeight - 6) : rect.bottom + 6;
    const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    setCoords({ top, left });
  }, [isOpen, buttonRef, width]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e) => {
      const t = e?.target;
      if (
        t instanceof Node &&
        ((buttonRef.current && buttonRef.current.contains(t)) ||
          (menuRef.current && menuRef.current.contains(t)))
      ) {
        return;
      }
      onClose();
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    const handleScroll = (e) => {
      const t = e?.target;
      if (t instanceof Node && menuRef.current && menuRef.current.contains(t)) return;
      onClose();
    };
    window.addEventListener('mousedown', handleOutside, true);
    window.addEventListener('touchstart', handleOutside, true);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('mousedown', handleOutside, true);
      window.removeEventListener('touchstart', handleOutside, true);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
    };
  }, [isOpen, buttonRef, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={menuRef}
      style={{
        position: 'fixed',
        top: `${coords.top}px`,
        left: `${coords.left}px`,
        width: `${width}px`,
        zIndex: 99999
      }}
      onClick={(e) => e.stopPropagation()}
      className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 p-1.5 animate-in fade-in zoom-in-95 duration-150 select-none"
    >
      <div className="px-2.5 py-1.5 text-[9.5px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
        {headerLabel}
      </div>
      <div className="space-y-0.5">
        {options.map((opt) => {
          const Icon = opt.icon;
          const isSelected = selectedValue === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(opt.value);
                onClose();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                isSelected ? opt.activeRowClass : 'hover:bg-slate-50 text-slate-700'
              }`}
            >
              <div className="flex items-center space-x-2.5 min-w-0">
                <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${opt.iconBgClass}`}>
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold leading-tight">{opt.label}</div>
                  <div className="text-[10px] text-slate-500 leading-tight mt-0.5">{opt.desc}</div>
                </div>
              </div>
              {isSelected && <Check className="w-3.5 h-3.5 shrink-0 ml-2" />}
            </button>
          );
        })}
      </div>
    </div>,
    document.body
  );
}

/**
 * Two-way synced Amount Paid & Remaining Amount inputs shown when status === 'Remaining'.
 */
function RemainingAmountFields({
  grandTotal = 0,
  paidAmount = 0,
  onChangePaidAmount,
  isForm = false,
  debounceMs = 0
}) {
  const total = Math.max(0, Number(grandTotal) || 0);
  const propPaid = Math.max(0, Number(paidAmount) || 0);
  const propRemaining = Math.max(0, total - propPaid);

  const [editingField, setEditingField] = useState(null); // 'paid' | 'remaining' | null
  const [paidText, setPaidText] = useState(() => (propPaid > 0 ? String(propPaid) : ''));
  const [remText, setRemText] = useState(() => String(propRemaining));
  const [prevPropKey, setPrevPropKey] = useState(`${total}-${propPaid}`);
  const debounceTimerRef = useRef(null);
  const pendingValueRef = useRef(null);

  const propKey = `${total}-${propPaid}`;
  if (propKey !== prevPropKey && editingField === null) {
    setPrevPropKey(propKey);
    setPaidText(propPaid > 0 ? String(propPaid) : '');
    setRemText(String(propRemaining));
  }

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const commitValue = useCallback((val, immediate = false) => {
    if (!onChangePaidAmount) return;
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    if (immediate || debounceMs <= 0) {
      pendingValueRef.current = null;
      onChangePaidAmount(val);
    } else {
      pendingValueRef.current = val;
      debounceTimerRef.current = setTimeout(() => {
        debounceTimerRef.current = null;
        const v = pendingValueRef.current;
        pendingValueRef.current = null;
        if (v !== null) onChangePaidAmount(v);
      }, debounceMs);
    }
  }, [onChangePaidAmount, debounceMs]);

  const handlePaidChange = (raw) => {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    setPaidText(cleaned);
    const num = Math.max(0, parseFloat(cleaned) || 0);
    const clamped = total > 0 ? Math.min(total, num) : num;
    setRemText(String(Math.max(0, total - clamped)));
    commitValue(clamped, false);
  };

  const handleRemChange = (raw) => {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    setRemText(cleaned);
    const remNum = Math.max(0, parseFloat(cleaned) || 0);
    const clampedRem = total > 0 ? Math.min(total, remNum) : remNum;
    const computedPaid = Math.max(0, total - clampedRem);
    setPaidText(computedPaid > 0 ? String(computedPaid) : '');
    commitValue(computedPaid, false);
  };

  const handleBlur = () => {
    setEditingField(null);
    if (pendingValueRef.current !== null) {
      commitValue(pendingValueRef.current, true);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur();
    }
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className={
        isForm
          ? 'grid grid-cols-2 gap-2.5 pt-0.5'
          : 'grid grid-cols-2 gap-1.5 p-1.5 bg-amber-50/70 border border-amber-200/80 rounded-xl'
      }
    >
      {/* Field 1: Amount Paid */}
      <div>
        <label
          className={
            isForm
              ? 'block text-[10.5px] font-bold text-emerald-800 uppercase tracking-wide mb-1'
              : 'block text-[8.5px] font-bold text-emerald-800 uppercase tracking-wider mb-0.5'
          }
        >
          Amount Paid
        </label>
        <div className="relative">
          <span
            className={`absolute left-2 top-1/2 -translate-y-1/2 font-mono font-bold text-emerald-700 pointer-events-none ${
              isForm ? 'text-xs' : 'text-[10px]'
            }`}
          >
            ₹
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={paidText}
            onFocus={() => setEditingField('paid')}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onChange={(e) => handlePaidChange(e.target.value)}
            placeholder="0"
            className={`w-full bg-white border border-emerald-200/90 font-mono font-bold text-emerald-900 placeholder:text-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 outline-none transition-all ${
              isForm
                ? 'pl-6 pr-2.5 py-1.5 rounded-xl text-xs'
                : 'pl-4.5 pr-1.5 py-1 rounded-lg text-[10.5px]'
            }`}
          />
        </div>
      </div>

      {/* Field 2: Remaining Amount */}
      <div>
        <label
          className={
            isForm
              ? 'block text-[10.5px] font-bold text-amber-800 uppercase tracking-wide mb-1'
              : 'block text-[8.5px] font-bold text-amber-800 uppercase tracking-wider mb-0.5'
          }
        >
          Remaining
        </label>
        <div className="relative">
          <span
            className={`absolute left-2 top-1/2 -translate-y-1/2 font-mono font-bold text-amber-700 pointer-events-none ${
              isForm ? 'text-xs' : 'text-[10px]'
            }`}
          >
            ₹
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={remText}
            onFocus={() => setEditingField('remaining')}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            onChange={(e) => handleRemChange(e.target.value)}
            placeholder="0"
            className={`w-full bg-white border border-amber-200/90 font-mono font-bold text-amber-900 placeholder:text-slate-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-100 outline-none transition-all ${
              isForm
                ? 'pl-6 pr-2.5 py-1.5 rounded-xl text-xs'
                : 'pl-4.5 pr-1.5 py-1 rounded-lg text-[10.5px]'
            }`}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Reusable Payment Status (Paid / Unpaid / Remaining) + Paid Mode (Cheque / UPI / Cash)
 * + Remaining Partial Payment Fields (Amount Paid & Remaining).
 */
function InvoicePaymentControls({
  paymentStatus = 'Unpaid',
  paymentMethod = 'Cheque',
  grandTotal = 0,
  paidAmount = 0,
  onChangeStatus,
  onChangeMethod,
  onChangePaidAmount,
  variant = 'compact'
}) {
  const [openMenu, setOpenMenu] = useState(null); // 'status' | 'mode' | null
  const statusBtnRef = useRef(null);
  const modeBtnRef = useRef(null);

  const closeMenu = useCallback(() => setOpenMenu(null), []);

  const currentStatus = STATUS_OPTIONS.find((s) => s.value === paymentStatus) || STATUS_OPTIONS[1];
  const currentMode = PAYMENT_MODE_OPTIONS.find((m) => m.value === paymentMethod) || PAYMENT_MODE_OPTIONS[0];
  const StatusIcon = currentStatus.icon;
  const ModeIcon = currentMode.icon;

  const isForm = variant === 'form';

  return (
    <div className="space-y-2">
      <div
        className={
          isForm
            ? `grid ${paymentStatus === 'Paid' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'} gap-2.5`
            : 'flex items-center flex-wrap gap-1.5'
        }
      >
        {/* 1. Payment Status Dropdown */}
        <div className={isForm ? 'min-w-0' : 'inline-block'}>
          {isForm && (
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">
              Payment Status
            </label>
          )}
          <button
            ref={statusBtnRef}
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenMenu((prev) => (prev === 'status' ? null : 'status'));
            }}
            aria-haspopup="listbox"
            aria-expanded={openMenu === 'status'}
            className={`${
              isForm
                ? 'w-full justify-between px-3 py-2 rounded-xl text-xs'
                : 'px-2.5 py-1 rounded-lg text-[10.5px]'
            } inline-flex items-center border font-bold shadow-2xs transition-all cursor-pointer focus:outline-none focus:ring-2 ${
              currentStatus.triggerClass
            }`}
            title="Change Payment Status (Paid, Unpaid, Remaining)"
          >
            <span className="inline-flex items-center space-x-1.5 min-w-0">
              <StatusIcon className={isForm ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} />
              <span className="truncate">{currentStatus.label}</span>
            </span>
            <ChevronDown
              className={`${isForm ? 'w-3.5 h-3.5 ml-2' : 'w-3 h-3 ml-1.5'} shrink-0 transition-transform duration-150 ${
                openMenu === 'status' ? 'rotate-180' : ''
              }`}
            />
          </button>

          <PortalDropdown
            buttonRef={statusBtnRef}
            isOpen={openMenu === 'status'}
            onClose={closeMenu}
            headerLabel="Select Payment Status"
            options={STATUS_OPTIONS}
            selectedValue={currentStatus.value}
            onSelect={(val) => onChangeStatus && onChangeStatus(val)}
            width={220}
          />
        </div>

        {/* 2. Payment Mode Dropdown (shown when Paid) */}
        {paymentStatus === 'Paid' && (
          <div className={isForm ? 'min-w-0' : 'inline-block'}>
            {isForm && (
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Payment Mode
              </label>
            )}
            <button
              ref={modeBtnRef}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenu((prev) => (prev === 'mode' ? null : 'mode'));
              }}
              aria-haspopup="listbox"
              aria-expanded={openMenu === 'mode'}
              className={`${
                isForm
                  ? 'w-full justify-between px-3 py-2 rounded-xl text-xs'
                  : 'px-2.5 py-1 rounded-lg text-[10.5px]'
              } inline-flex items-center border bg-blue-50 text-blue-700 border-blue-200/90 hover:bg-blue-100/80 focus:ring-blue-200 font-bold shadow-2xs transition-all cursor-pointer focus:outline-none focus:ring-2`}
              title="Select Payment Mode (Cheque, UPI, Cash)"
            >
              <span className="inline-flex items-center space-x-1.5 min-w-0">
                <ModeIcon className={isForm ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} />
                <span className="truncate">{currentMode.label}</span>
              </span>
              <ChevronDown
                className={`${isForm ? 'w-3.5 h-3.5 ml-2' : 'w-3 h-3 ml-1.5'} shrink-0 transition-transform duration-150 ${
                  openMenu === 'mode' ? 'rotate-180' : ''
                }`}
              />
            </button>

            <PortalDropdown
              buttonRef={modeBtnRef}
              isOpen={openMenu === 'mode'}
              onClose={closeMenu}
              headerLabel="Select Paid Mode"
              options={PAYMENT_MODE_OPTIONS}
              selectedValue={currentMode.value}
              onSelect={(val) => onChangeMethod && onChangeMethod(val)}
              width={220}
            />
          </div>
        )}
      </div>

      {/* 3. Amount Paid & Remaining Fields (shown when Remaining is selected) */}
      {paymentStatus === 'Remaining' && onChangePaidAmount && (
        <RemainingAmountFields
          grandTotal={grandTotal}
          paidAmount={paidAmount}
          onChangePaidAmount={onChangePaidAmount}
          isForm={isForm}
          debounceMs={isForm ? 0 : 450}
        />
      )}
    </div>
  );
}

export default React.memo(InvoicePaymentControls);
