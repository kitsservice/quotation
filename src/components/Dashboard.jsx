import React, { useState, useMemo, useEffect } from 'react';
import { 
  FileText, 
  FileCheck2, 
  Receipt, 
  Clock, 
  Plus, 
  Calendar, 
  ChevronDown, 
  ArrowUpRight, 
  User, 
  CheckCircle2, 
  Eye,
  Edit3,
  Share2,
  Trash2,
  Search,
  Download,
  FileSpreadsheet,
  TrendingUp,
  Truck,
  PackageCheck
} from 'lucide-react';
import { formatCurrency, formatDate } from '../utils/formatters';
import DocumentConvertMenu from './DocumentConvertMenu';

const STATUS_CONFIG = {
  Draft: { bg: 'bg-slate-100 text-slate-700 border-slate-300', dot: 'bg-slate-500' },
  Sent: { bg: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' },
  'Under Review': { bg: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' },
  Approved: { bg: 'bg-emerald-50 text-emerald-700 border-emerald-200', dot: 'bg-emerald-500' },
  Rejected: { bg: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' },
  'Converted to PO': { bg: 'bg-purple-50 text-purple-700 border-purple-200', dot: 'bg-purple-500' }
};

function Dashboard({
  quotations = [],
  searchQuery = '',
  onNewQuotation,
  onCreateProforma,
  onCreateFinalInvoice,
  onCreateChallan,
  onCreateDemoChallan,
  onViewQuotation,
  onEditQuotation,
  onDeleteQuotation,
  onShareQuotation,
  onNavigateTab,
  onConvertToProforma,
  onConvertDocument
}) {
  const [timeRange, setTimeRange] = useState('All Records');
  const [showTimeMenu, setShowTimeMenu] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateMenu, setShowCreateMenu] = useState(false);
  const [referenceTimestamp] = useState(() => Date.now());

  // Auto close create dropdown & period menu on outside click or Escape
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.dashboard-create-dropdown')) {
        setShowCreateMenu(false);
      }
      if (!e.target.closest('.dashboard-time-dropdown')) {
        setShowTimeMenu(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowCreateMenu(false);
        setShowTimeMenu(false);
      }
    };

    if (showCreateMenu || showTimeMenu) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('keydown', handleKeyDown);
      return () => {
        document.removeEventListener('mousedown', handleOutsideClick);
        document.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [showCreateMenu, showTimeMenu]);

  // Partition strictly genuine commercial quotations (excluding Proformas, Tax Invoices, Delivery Challans)
  const genuineQuotations = useMemo(() => {
    const list = Array.isArray(quotations) ? quotations : [];
    let hasOtherDoc = false;
    for (let i = 0; i < list.length; i++) {
      const q = list[i];
      if (q && (q.isDeliveryChallan || q.documentType === 'Delivery Challan' || q.isTaxInvoice || q.documentType === 'Tax Invoice' || q.documentType === 'Final Invoice' || q.documentType === 'Invoice' || q.isProforma || q.documentType === 'Proforma Invoice')) {
        hasOtherDoc = true;
        break;
      }
    }
    if (!hasOtherDoc) return list;
    return list.filter(q => {
      if (!q) return false;
      const isDC = q.isDeliveryChallan || q.documentType === 'Delivery Challan';
      const isTI = q.isTaxInvoice || q.documentType === 'Tax Invoice' || q.documentType === 'Final Invoice' || q.documentType === 'Invoice';
      const isPI = q.isProforma || q.documentType === 'Proforma Invoice';
      return !isDC && !isTI && !isPI;
    });
  }, [quotations]);

  const scopedQuotations = useMemo(() => {
    if (timeRange === 'All Records') return genuineQuotations;
    const now = new Date(referenceTimestamp);
    const cutoff = new Date(referenceTimestamp);
    if (timeRange === 'Last 30 Days') cutoff.setDate(now.getDate() - 30);
    else if (timeRange === 'Last 90 Days') cutoff.setDate(now.getDate() - 90);
    else if (timeRange === 'This Year') cutoff.setMonth(0, 1);
    return genuineQuotations.filter(q => {
      const d = new Date(q.date || q.createdAt);
      return isNaN(d.getTime()) || d >= cutoff;
    });
  }, [genuineQuotations, timeRange, referenceTimestamp]);

  // Exact calculations from genuine quotation data in a single optimized pass
  const { metrics, funnelStages, monthlyTrend } = useMemo(() => {
    let totalValue = 0;
    let wonValue = 0;
    let totalCost = 0;
    let approvedCount = 0;
    let proformaCount = 0;
    let proformaValue = 0;
    let pendingCount = 0;
    let reviewCount = 0;
    let reviewValue = 0;
    let wonCount = 0;

    scopedQuotations.forEach(q => {
      if (!q) return;
      const gTotal = Number(q.grandTotal || 0);
      totalValue += gTotal;

      const isWon = q.status === 'Approved' || q.status === 'Converted to PO';
      const isReview = q.status === 'Sent' || q.status === 'Under Review';
      const isProforma = q.status === 'Converted to PO' || q.isProforma || q.documentType === 'Proforma Invoice';

      if (isWon) {
        wonValue += gTotal;
        wonCount++;
        approvedCount++;
      } else {
        pendingCount++;
      }

      if (isReview) {
        reviewCount++;
        reviewValue += gTotal;
      }

      if (isProforma) {
        proformaCount++;
        proformaValue += gTotal;
      }

      if (Array.isArray(q.items)) {
        for (let i = 0; i < q.items.length; i++) {
          const item = q.items[i];
          totalCost += (item.costPrice || 0) * (item.qty || 1);
        }
      }
    });

    const outstandingValue = totalValue - wonValue;
    const totalProfit = totalValue - totalCost;
    const avgMargin = totalValue > 0 ? ((totalProfit / totalValue) * 100).toFixed(1) : 0;
    const winRate = scopedQuotations.length > 0 ? Math.round((approvedCount / scopedQuotations.length) * 100) : 0;

    const proposalCount = scopedQuotations.length;
    const proposalValue = totalValue;
    const activeNegotiationCount = reviewCount > 0 ? reviewCount : Math.max(0, proposalCount - wonCount);
    const activeNegotiationValue = reviewValue > 0 ? reviewValue : Math.max(0, proposalValue - wonValue);

    const stage1Pct = proposalCount > 0 ? 100 : 0;
    const stage2Pct = proposalCount > 0 ? Math.round((activeNegotiationCount / proposalCount) * 100) : 0;
    const stage3Pct = proposalCount > 0 ? Math.round((proformaCount / proposalCount) * 100) : 0;
    const stage4Pct = proposalCount > 0 ? Math.round((wonCount / proposalCount) * 100) : 0;

    // 6-month live chart aggregation
    const now = new Date(referenceTimestamp);
    const months = [];
    for (let m = 5; m >= 0; m--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - m, 1);
      months.push({
        key: `${dt.getFullYear()}-${dt.getMonth()}`,
        label: dt.toLocaleString('en-US', { month: 'short' }),
        quoted: 0,
        won: 0
      });
    }
    const monthMap = new Map(months.map(m => [m.key, m]));
    scopedQuotations.forEach(q => {
      const d = new Date(q.date || q.createdAt);
      if (isNaN(d.getTime())) return;
      const bucket = monthMap.get(`${d.getFullYear()}-${d.getMonth()}`);
      if (bucket) {
        const val = Number(q.grandTotal || 0);
        bucket.quoted += val;
        if (q.status === 'Approved' || q.status === 'Converted to PO') {
          bucket.won += val;
        }
      }
    });
    const maxMonthlyVal = Math.max(1, ...months.map(m => m.quoted));
    const trendPoints = months.map((m, idx) => {
      const x = 60 + idx * 88;
      const yQuoted = 155 - Math.round((m.quoted / maxMonthlyVal) * 125);
      const yWon = 155 - Math.round((m.won / maxMonthlyVal) * 125);
      return { ...m, x, yQuoted, yWon };
    });

    return {
      metrics: {
        totalCount: scopedQuotations.length,
        totalValue,
        wonValue,
        outstandingValue,
        approvedCount,
        proformaCount: proformaCount || approvedCount,
        pendingCount,
        totalProfit,
        avgMargin,
        winRate
      },
      monthlyTrend: { points: trendPoints, maxVal: maxMonthlyVal },
      funnelStages: [
        {
          id: 'stage-proposals',
          name: 'Proposals Drafted',
          count: proposalCount,
          value: proposalValue,
          pct: stage1Pct,
          barWidth: proposalCount > 0 ? 100 : 0,
          gradient: 'from-blue-600 to-indigo-600',
          badgeBg: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: FileText
        },
        {
          id: 'stage-review',
          name: 'Under Review & Discussion',
          count: activeNegotiationCount,
          value: activeNegotiationValue,
          pct: stage2Pct,
          barWidth: activeNegotiationCount > 0 ? Math.max(16, stage2Pct) : 0,
          gradient: 'from-amber-500 to-orange-500',
          badgeBg: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: Clock
        },
        {
          id: 'stage-proforma',
          name: 'Proforma Issued (Advance)',
          count: proformaCount,
          value: proformaValue,
          pct: stage3Pct,
          barWidth: proformaCount > 0 ? Math.max(14, stage3Pct) : 0,
          gradient: 'from-cyan-500 to-teal-600',
          badgeBg: 'bg-cyan-50 text-cyan-700 border-cyan-200',
          icon: FileCheck2
        },
        {
          id: 'stage-won',
          name: 'Orders Won & Approved',
          count: wonCount,
          value: wonValue,
          pct: stage4Pct,
          barWidth: wonCount > 0 ? Math.max(12, stage4Pct) : 0,
          gradient: 'from-emerald-500 to-teal-600',
          badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: CheckCircle2
        }
      ]
    };
  }, [scopedQuotations, referenceTimestamp]);

  // Filtered quotations for the dashboard proposals table
  const filteredQuotations = useMemo(() => {
    const s = (searchTerm || searchQuery || '').trim().toLowerCase();
    return scopedQuotations.filter(q => {
      if (!s) return true;
      return (
        (q.quotationNumber || '').toLowerCase().includes(s) ||
        (q.clientName || '').toLowerCase().includes(s) ||
        (q.subject || '').toLowerCase().includes(s) ||
        (q.contactPerson || '').toLowerCase().includes(s) ||
        (q.category || '').toLowerCase().includes(s)
      );
    });
  }, [scopedQuotations, searchTerm, searchQuery]);

  // Real recent activity derived strictly from actual quotations
  const recentActivities = useMemo(() => {
    if (genuineQuotations.length > 0) {
      return genuineQuotations.slice(0, 4).map((q, idx) => ({
        id: q.id || idx,
        type: q.status === 'Approved' || q.status === 'Converted to PO' ? 'paid' : 'quote',
        title: q.status === 'Approved'
          ? `Quotation #${q.quotationNumber} approved by ${q.clientName}`
          : q.status === 'Converted to PO'
          ? `Order #${q.quotationNumber} converted to PO (${q.clientName})`
          : `Quotation #${q.quotationNumber} created for ${q.clientName}`,
        time: formatDate(q.date),
        rawQuote: q
      }));
    }
    return [];
  }, [genuineQuotations]);

  // Export CSV of real quotation data
  const handleExportCsv = () => {
    if (filteredQuotations.length === 0) return;

    const headers = ['Quotation Ref', 'Revision', 'Date', 'Client Name', 'Subject', 'Taxable Amount', 'Grand Total', 'Status'];
    const rows = filteredQuotations.map(q => [
      `"${q.quotationNumber || ''}"`,
      `"${q.revision || 'Rev 0'}"`,
      `"${q.date || ''}"`,
      `"${(q.clientName || '').replace(/"/g, '""')}"`,
      `"${(q.subject || '').replace(/"/g, '""')}"`,
      q.totalTaxable || q.subtotal || 0,
      q.grandTotal || 0,
      `"${q.status || 'Draft'}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `KITS_Original_Quotations_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      
      {/* Dashboard Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">Executive Dashboard</h1>
          <p className="text-xs text-slate-500 mt-0.5 font-medium">Live commercial overview for KITS ROBOTICS &amp; AUTOMATION PVT.LTD.</p>
        </div>

        <div className="flex items-center space-x-2.5">
          <div className="relative dashboard-time-dropdown">
            <button
              type="button"
              onClick={() => setShowTimeMenu(prev => !prev)}
              className="flex items-center space-x-2 px-3.5 py-2 bg-white border border-slate-200/90 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>{timeRange}</span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${showTimeMenu ? 'rotate-180' : ''}`} />
            </button>

            {showTimeMenu && (
              <div className="dropdown-enter absolute right-0 top-full mt-1.5 z-40 w-44 bg-white rounded-2xl border border-slate-200 shadow-xl p-1.5 text-left">
                {['All Records', 'Last 30 Days', 'Last 90 Days', 'This Year'].map(range => (
                  <button
                    key={range}
                    type="button"
                    onClick={() => {
                      setTimeRange(range);
                      setShowTimeMenu(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                      timeRange === range ? 'bg-blue-50 text-blue-700 font-bold' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{range}</span>
                    {timeRange === range && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Create Commercial Document Dropdown */}
          <div className="relative dashboard-create-dropdown">
            <button
              type="button"
              onClick={() => setShowCreateMenu(prev => !prev)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-sm shadow-blue-600/20 active:scale-95 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Document</span>
              <ChevronDown className={`w-3.5 h-3.5 text-blue-200 transition-transform duration-200 ${showCreateMenu ? 'rotate-180' : ''}`} />
            </button>

            {showCreateMenu && (
              <div className="absolute right-0 top-full mt-1.5 z-50 w-60 sm:w-64 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden p-1.5 text-left animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Create Commercial Document
                </div>

                {/* 1. Create Quotation */}
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateMenu(false);
                    if (onNewQuotation) onNewQuotation();
                  }}
                  className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-blue-50/70 transition-colors text-left group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 border border-blue-200/80 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      Create Quotation
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Commercial offer & price estimate
                    </div>
                  </div>
                </button>

                {/* 2. Create Proforma */}
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateMenu(false);
                    if (onCreateProforma) onCreateProforma();
                    else if (onNavigateTab) onNavigateTab('proforma');
                  }}
                  className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-purple-50/70 transition-colors text-left group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 border border-purple-200/80 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <FileCheck2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 group-hover:text-purple-700 transition-colors">
                      Create Proforma
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Advance milestone & PO invoice
                    </div>
                  </div>
                </button>

                {/* 3. Final Invoice (Tax removed per user request) */}
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateMenu(false);
                    if (onCreateFinalInvoice) onCreateFinalInvoice();
                    else if (onNavigateTab) onNavigateTab('invoices');
                  }}
                  className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-emerald-50/70 transition-colors text-left group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Receipt className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                      Invoice
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Sales billing & dispatch invoice
                    </div>
                  </div>
                </button>

                {/* 4. Delivery Challan */}
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateMenu(false);
                    if (onCreateChallan) onCreateChallan();
                    else if (onNavigateTab) onNavigateTab('challans');
                  }}
                  className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-amber-50/70 transition-colors text-left group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 border border-amber-200/80 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 group-hover:text-amber-700 transition-colors">
                      Delivery Challan
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Rule 55 goods transport challan
                    </div>
                  </div>
                </button>

                {/* 5. Demo Delivery Challan */}
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateMenu(false);
                    if (onCreateDemoChallan) onCreateDemoChallan();
                    else if (onNavigateTab) onNavigateTab('demo-challans');
                  }}
                  className="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl hover:bg-indigo-50/70 transition-colors text-left group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200/80 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    <PackageCheck className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 group-hover:text-indigo-700 transition-colors">
                      Demo Delivery Challan
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      Rule 55 demo & trial challan
                    </div>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4 Stat Cards calculated directly from original data */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Card 1: Total Quotations */}
        <div className="ui-card-interactive p-5">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
              <FileText className="w-4.5 h-4.5" />
            </div>
            <span className="inline-flex items-center text-[11px] font-semibold text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-full">
              Active
            </span>
          </div>
          <div className="mt-4">
            <div className="text-xs font-semibold text-slate-500">Total Quotations</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{metrics.totalCount}</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Commercial offers on record</p>
          </div>
        </div>

        {/* Card 2: Approved / Won Orders */}
        <div className="ui-card-interactive p-5">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600">
              <FileCheck2 className="w-4.5 h-4.5" />
            </div>
            <span className="inline-flex items-center text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-100 px-2.5 py-0.5 rounded-full tabular-nums">
              <ArrowUpRight className="w-3 h-3 mr-0.5" /> {metrics.winRate}%
            </span>
          </div>
          <div className="mt-4">
            <div className="text-xs font-semibold text-slate-500">Approved Orders</div>
            <div className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{formatCurrency(metrics.wonValue)}</div>
            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">{metrics.approvedCount} confirmed client POs</p>
          </div>
        </div>

        {/* Card 3: Total Pipeline Value */}
        <div className="ui-card-interactive p-5">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600">
              <Receipt className="w-4.5 h-4.5" />
            </div>
            <span className="inline-flex items-center text-[11px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full">
              Pipeline
            </span>
          </div>
          <div className="mt-4">
            <div className="text-xs font-semibold text-slate-500">Total Quotation Value</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{formatCurrency(metrics.totalValue)}</div>
            <p className="text-[11px] text-slate-400 mt-0.5">Sum of all proposals</p>
          </div>
        </div>

        {/* Card 4: Est. Margin / Outstanding */}
        <div className="ui-card-interactive p-5">
          <div className="flex items-center justify-between">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-600">
              <Clock className="w-4.5 h-4.5" />
            </div>
            <span className="inline-flex items-center text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-100 px-2.5 py-0.5 rounded-full tabular-nums">
              {metrics.avgMargin}%
            </span>
          </div>
          <div className="mt-4">
            <div className="text-xs font-semibold text-slate-500">Est. Gross Margin</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{formatCurrency(metrics.totalProfit)}</div>
            <p className="text-[11px] text-slate-400 mt-0.5 tabular-nums">{metrics.avgMargin}% average markup</p>
          </div>
        </div>

      </div>

      {/* Row 2: Revenue Overview (2/3) + Sales Funnel (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Revenue Overview Live Chart Card */}
        <div className="lg:col-span-2 ui-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Quotation &amp; Won Trend</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">6-month quoted pipeline vs approved orders</p>
            </div>
            <div className="flex items-center space-x-4 text-xs font-medium">
              <div className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                <span className="text-slate-600">Quoted</span>
              </div>
              <div className="flex items-center space-x-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                <span className="text-slate-600">Approved / Won</span>
              </div>
            </div>
          </div>

          {/* Live 6-Month SVG Trend */}
          <div className="relative w-full h-60 pt-2">
            <svg viewBox="0 0 540 195" className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="blueGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Grid Lines */}
              <line x1="44" y1="30" x2="520" y2="30" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
              <line x1="44" y1="72" x2="520" y2="72" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
              <line x1="44" y1="114" x2="520" y2="114" stroke="#f1f5f9" strokeWidth="1" strokeDasharray="4 4" />
              <line x1="44" y1="155" x2="520" y2="155" stroke="#e2e8f0" strokeWidth="1" />

              {/* Y Axis Labels */}
              <text x="36" y="34" textAnchor="end" className="text-[10px] fill-slate-400 font-mono">
                {monthlyTrend.maxVal >= 100000 ? `${(monthlyTrend.maxVal / 100000).toFixed(1)}L` : `${Math.round(monthlyTrend.maxVal / 1000)}k`}
              </text>
              <text x="36" y="76" textAnchor="end" className="text-[10px] fill-slate-400 font-mono">
                {monthlyTrend.maxVal >= 100000 ? `${((monthlyTrend.maxVal * 0.66) / 100000).toFixed(1)}L` : `${Math.round((monthlyTrend.maxVal * 0.66) / 1000)}k`}
              </text>
              <text x="36" y="118" textAnchor="end" className="text-[10px] fill-slate-400 font-mono">
                {monthlyTrend.maxVal >= 100000 ? `${((monthlyTrend.maxVal * 0.33) / 100000).toFixed(1)}L` : `${Math.round((monthlyTrend.maxVal * 0.33) / 1000)}k`}
              </text>
              <text x="36" y="159" textAnchor="end" className="text-[10px] fill-slate-400 font-mono">0</text>

              {metrics.totalCount > 0 ? (
                <>
                  {/* Area under quoted line */}
                  <polygon
                    points={`60,155 ${monthlyTrend.points.map(p => `${p.x},${p.yQuoted}`).join(' ')} 500,155`}
                    fill="url(#blueGradient)"
                  />

                  {/* Quoted Line */}
                  <polyline
                    points={monthlyTrend.points.map(p => `${p.x},${p.yQuoted}`).join(' ')}
                    fill="none"
                    stroke="#2563eb"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Won Line */}
                  <polyline
                    points={monthlyTrend.points.map(p => `${p.x},${p.yWon}`).join(' ')}
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="2.5"
                    strokeDasharray="5 4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {monthlyTrend.points.map((p) => (
                    <g key={p.key}>
                      <circle cx={p.x} cy={p.yQuoted} r="4.5" fill="#2563eb" stroke="#ffffff" strokeWidth="2">
                        <title>{`${p.label}: Quoted ${formatCurrency(p.quoted)} | Won ${formatCurrency(p.won)}`}</title>
                      </circle>
                      <circle cx={p.x} cy={p.yWon} r="3.5" fill="#10b981" stroke="#ffffff" strokeWidth="1.5" />
                    </g>
                  ))}
                </>
              ) : (
                <text x="280" y="120" textAnchor="middle" className="text-xs fill-slate-400 font-medium">
                  No quotation sales data recorded yet.
                </text>
              )}

              {/* X Axis Month Labels */}
              {monthlyTrend.points.map((p) => (
                <text key={p.key} x={p.x} y="180" textAnchor="middle" className="text-[10px] fill-slate-500 font-semibold">
                  {p.label}
                </text>
              ))}
            </svg>
          </div>
        </div>

        {/* Sales Funnel Card */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Sales Funnel</h2>
              <p className="text-[11px] text-slate-400 mt-0.5">Pipeline stage conversion velocity</p>
            </div>
            <div className="flex items-center space-x-1 px-2.5 py-1 bg-emerald-50 border border-emerald-200/80 rounded-full text-emerald-700 font-bold text-xs shadow-2xs">
              <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              <span>{metrics.winRate}% Win Rate</span>
            </div>
          </div>

          {/* Funnel Visualizer Stages */}
          <div className="space-y-2.5 my-auto py-2">
            {funnelStages.map((stage, idx) => {
              const StageIcon = stage.icon;
              return (
                <div key={stage.id} className="space-y-1">
                  {/* Stage Details */}
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center space-x-2">
                      <div className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 border ${stage.badgeBg}`}>
                        <StageIcon className="w-3 h-3" />
                      </div>
                      <span className="font-bold text-slate-800 text-[11.5px]">{stage.name}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] font-semibold text-slate-500 font-mono">
                        {stage.count} {stage.count === 1 ? 'quote' : 'quotes'}
                      </span>
                      <span className="text-xs font-bold font-mono text-slate-900">
                        {formatCurrency(stage.value)}
                      </span>
                    </div>
                  </div>

                  {/* Funnel Progress Track */}
                  <div className="relative w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${stage.gradient} transition-all duration-500`}
                      style={{ width: `${stage.barWidth}%` }}
                    />
                  </div>

                  {/* Connecting Arrow */}
                  {idx < funnelStages.length - 1 && (
                    <div className="flex items-center justify-center -my-0.5 text-slate-300">
                      <ChevronDown className="w-3 h-3" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Funnel Bottom Summary */}
          <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-2 gap-2 text-[11px]">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Total Pipeline</div>
              <div className="font-bold text-slate-900 font-mono text-xs mt-0.5">{formatCurrency(metrics.totalValue)}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
              <div className="text-emerald-700 text-[10px] uppercase font-bold tracking-wider">Won Revenue</div>
              <div className="font-bold text-emerald-800 font-mono text-xs mt-0.5">{formatCurrency(metrics.wonValue)}</div>
            </div>
          </div>
        </div>

      </div>

      {/* Row 3: Recent Activity Feed */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-900">Recent Activity</h2>
          {recentActivities.length > 0 && (
            <button 
              onClick={() => onNavigateTab && onNavigateTab('quotes')}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {recentActivities.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            No recent activity yet. As you create quotations and invoices, they will appear here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentActivities.map((act) => (
              <div key={act.id} className="py-3 flex items-center justify-between hover:bg-slate-50/60 rounded-xl px-2 transition-colors">
                <div className="flex items-center space-x-3.5">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                    act.type === 'paid' ? 'bg-emerald-50 text-emerald-600' :
                    act.type === 'client' ? 'bg-amber-50 text-amber-600' :
                    'bg-blue-50 text-blue-600'
                  }`}>
                    {act.type === 'paid' ? <CheckCircle2 className="w-4 h-4" /> :
                     act.type === 'client' ? <User className="w-4 h-4" /> :
                     <FileText className="w-4 h-4" />}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">{act.title}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{act.time}</div>
                  </div>
                </div>

                {act.rawQuote && (
                  <div className="flex items-center space-x-1">
                    <button
                      onClick={() => onViewQuotation(act.rawQuote)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg text-xs font-medium"
                      title="View Commercial Offer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onEditQuotation(act.rawQuote)}
                      className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-medium"
                      title="Edit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Row 4: ORIGINAL QUOTATIONS TABLE ON THE DASHBOARD */}
      <div className="space-y-4">
        
        {/* Table Header with Search and Actions */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="text-sm font-bold text-slate-800">
            Recent Quotations <span className="text-slate-400 font-semibold font-mono text-xs">({filteredQuotations.length})</span>
          </div>

          {/* Search Bar & Export CSV */}
          <div className="flex items-center space-x-2 w-full md:w-auto">
            <div className="relative flex-1 md:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                placeholder="Search quote ref, client, subject..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-medium"
              />
            </div>

            {filteredQuotations.length > 0 && (
              <button
                onClick={handleExportCsv}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors border border-slate-200 shrink-0"
                title="Export filtered records to CSV"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">CSV</span>
              </button>
            )}
          </div>
        </div>

        {/* Quotations List Table */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {filteredQuotations.length === 0 ? (
            <div className="text-center py-16 px-4">
              <div className="w-14 h-14 bg-blue-50 text-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-3">
                <FileSpreadsheet className="w-7 h-7" />
              </div>
              <h3 className="text-base font-bold text-slate-900">No Quotations Found</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-5">
                {searchTerm 
                  ? 'Try adjusting your search criteria.' 
                  : 'Get started by creating your very first professional quotation for KITS ROBOTICS & AUTOMATION PVT.LTD.'}
              </p>
              <button
                onClick={onNewQuotation}
                className="inline-flex items-center space-x-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-md shadow-blue-500/20"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Quotation</span>
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="ui-table-header">
                  <tr>
                    <th className="py-3 px-4">Quotation Ref</th>
                    <th className="py-3 px-4">Customer &amp; Subject</th>
                    <th className="py-3 px-4">Date / Validity</th>
                    <th className="py-3 px-4 text-right">Amount (Incl. GST)</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQuotations.map((quote) => {
                    const statusStyle = STATUS_CONFIG[quote.status] || STATUS_CONFIG.Draft;

                    return (
                      <tr key={quote.id} className="hover:bg-blue-50/30 transition-colors">
                        
                        {/* Quotation Ref & Rev */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex items-center space-x-2">
                            <button
                              type="button"
                              onClick={() => onViewQuotation(quote)}
                              className="font-bold text-slate-900 hover:text-blue-600 font-mono text-xs tabular-nums cursor-pointer"
                            >
                              {quote.quotationNumber}
                            </button>
                            <span className="bg-slate-100 text-slate-600 text-[10px] px-1.5 py-0.5 rounded font-bold border border-slate-200">
                              {quote.revision || 'Rev 0'}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 mt-1 flex items-center space-x-1.5">
                            <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold border ${
                              quote.category === 'Software' ? 'bg-purple-50 text-purple-700 border-purple-200' :
                              quote.category === 'Product' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                              quote.category === 'BioMedical Solutions' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                              'bg-blue-50 text-blue-700 border-blue-200'
                            }`}>
                              {quote.category || 'Automation Work'}
                            </span>
                            <span>•</span>
                            <span>{quote.items?.length || 0} line item{quote.items?.length === 1 ? '' : 's'}</span>
                          </div>
                        </td>

                        {/* Client & Subject */}
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="font-bold text-slate-900 truncate">
                            {quote.clientName || 'Unnamed Client'}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate mt-0.5" title={quote.subject}>
                            {quote.subject || '-'}
                          </div>
                          {quote.contactPerson && (
                            <div className="text-[10px] text-slate-400 truncate">
                              Attn: {quote.contactPerson}
                            </div>
                          )}
                        </td>

                        {/* Date / Validity */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="text-slate-900 font-medium">{formatDate(quote.date)}</div>
                          <div className="text-[10px] text-slate-400 flex items-center space-x-1 mt-0.5">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>Valid: {quote.validityDays || 30} days</span>
                          </div>
                        </td>

                        {/* Amount */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="font-bold text-slate-900 text-xs tabular-nums">
                            {formatCurrency(quote.grandTotal)}
                          </div>
                          <div className="text-[10px] text-slate-400 tabular-nums">
                            Taxable: {formatCurrency(quote.totalTaxable || quote.subtotal)}
                          </div>
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span className={`inline-flex items-center space-x-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${statusStyle.bg}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`}></span>
                            <span>{quote.status}</span>
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center space-x-1">
                            
                            {/* View Offer / Preview */}
                            <button
                              onClick={() => onViewQuotation(quote)}
                              className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                              title="View / Print Commercial Offer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {/* Edit */}
                            <button
                              onClick={() => onEditQuotation(quote)}
                              className="p-1.5 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
                              title="Edit Quotation"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>

                            {/* Convert to Further Document */}
                            {(onConvertDocument || onConvertToProforma) && (
                              <DocumentConvertMenu
                                document={quote}
                                onConvert={(doc, type) => {
                                  if (onConvertDocument) {
                                    onConvertDocument(doc, type);
                                  } else if (onConvertToProforma) {
                                    onConvertToProforma(doc);
                                  }
                                }}
                                variant="icon"
                              />
                            )}

                            {/* Share via WhatsApp/Email */}
                            <button
                              onClick={() => onShareQuotation(quote)}
                              className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                              title="Share via WhatsApp or Email"
                            >
                              <Share2 className="w-4 h-4" />
                            </button>

                            {/* Delete */}
                            <button
                              onClick={() => onDeleteQuotation(quote.id)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Delete Quotation"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>

                          </div>
                        </td>

                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}

export default React.memo(Dashboard);
