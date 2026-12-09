import React, { useMemo } from 'react';
import { 
  LayoutDashboard, 
  FileText, 
  FileCheck2, 
  Receipt, 
  Truck,
  PackageCheck,
  Users,
  BarChart3, 
  Settings,
  X,
  ShieldCheck
} from 'lucide-react';
import kitsLogoSrc from '../assets/kits-logo.jpg';

function Sidebar({
  activeTab,
  setActiveTab,
  onOpenSettings,
  companySettings = null,
  quotationsCount = 0,
  proformaCount = 0,
  invoicesCount = 0,
  challansCount = 0,
  demoChallansCount = 0,
  customersCount = 0,
  isOpen = true,
  onClose
}) {
  const navSections = useMemo(() => [
    {
      title: 'Workspace',
      items: [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: 'quotes', label: 'Quotations', icon: FileText, badge: quotationsCount },
        { id: 'proforma', label: 'Proforma Invoices', icon: FileCheck2, badge: proformaCount },
        { id: 'invoices', label: 'Invoices', icon: Receipt, badge: invoicesCount },
        { id: 'challans', label: 'Delivery Challans', icon: Truck, badge: challansCount },
        { id: 'demo-challans', label: 'Demo Delivery Challan', icon: PackageCheck, badge: demoChallansCount },
      ]
    },
    {
      title: 'Directory & Insights',
      items: [
        { id: 'clients', label: 'Customers', icon: Users, badge: customersCount },
        { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
      ]
    },
    {
      title: 'System',
      items: [
        { id: 'settings', label: 'Settings & Company', icon: Settings, action: onOpenSettings },
      ]
    }
  ], [quotationsCount, proformaCount, invoicesCount, challansCount, demoChallansCount, customersCount, onOpenSettings]);

  const handleNavClick = (item) => {
    if (item.action) {
      item.action();
    } else {
      setActiveTab(item.id);
    }
    if (onClose && typeof window !== 'undefined' && window.innerWidth < 1024) {
      onClose();
    }
  };

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {isOpen && (
        <div 
          onClick={onClose}
          className="lg:hidden fixed inset-0 bg-slate-950/65 backdrop-blur-xs z-40 transition-opacity animate-in fade-in duration-200"
          aria-hidden="true"
        />
      )}

      {/* Main Sidebar Shell: Full drawer on mobile, expandable/icon-rail on desktop */}
      <aside 
        className={`no-print fixed lg:static inset-y-0 left-0 z-50 bg-[#0b1220] text-slate-300 flex flex-col shrink-0 h-full border-r border-slate-800/90 select-none transition-all duration-250 ease-in-out ${
          isOpen 
            ? 'w-[260px] translate-x-0 shadow-2xl lg:shadow-none' 
            : '-translate-x-full lg:translate-x-0 lg:w-[74px]'
        }`}
      >
        {/* Subtle Brand Top Line */}
        <div className="h-[3px] w-full bg-gradient-to-r from-blue-500 via-cyan-400 to-indigo-500 shrink-0" />

        {/* Brand Header */}
        <div className={`py-3.5 border-b border-slate-800/80 shrink-0 bg-slate-900/40 ${isOpen ? 'px-4' : 'px-2.5'}`}>
          <div className={`flex items-center ${isOpen ? 'justify-between' : 'justify-center'}`}>
            <div className={`flex items-center min-w-0 ${isOpen ? 'space-x-3' : 'justify-center'}`}>
              <div className="w-9 h-9 rounded-xl bg-white p-1 shadow-sm shrink-0 overflow-hidden border border-slate-700/70 flex items-center justify-center">
                <img 
                  src={companySettings?.logoUrl || kitsLogoSrc} 
                  alt="KITS Logo" 
                  className="w-full h-full object-contain" 
                />
              </div>

              {isOpen && (
                <div className="min-w-0">
                  <div className="font-bold text-[12px] tracking-wide text-white uppercase leading-tight truncate">
                    KITS ROBOTICS &amp;
                  </div>
                  <div className="text-[10px] text-blue-400 font-semibold tracking-wide leading-tight mt-0.5 truncate">
                    AUTOMATION PVT.LTD.
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Close Button */}
            {isOpen && (
              <button
                type="button"
                onClick={onClose}
                className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
                title="Close sidebar"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Navigation Sections Area */}
        <div className={`flex-1 py-3.5 space-y-5 overflow-y-auto custom-scrollbar ${isOpen ? 'px-3' : 'px-2'}`}>
          {navSections.map((section, sIdx) => (
            <div key={sIdx} className="space-y-1">
              {isOpen ? (
                <div className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase px-2.5 pb-1">
                  {section.title}
                </div>
              ) : (
                sIdx > 0 && <div className="mx-2 my-2 border-t border-slate-800/80" />
              )}

              {section.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id || 
                  (item.id === 'quotes' && (activeTab === 'editor' || activeTab === 'preview'));

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item)}
                    title={!isOpen ? item.label : undefined}
                    className={`w-full group relative flex items-center ${
                      isOpen ? 'justify-between px-2.5 py-2' : 'justify-center py-2.5 px-2'
                    } rounded-xl text-[12.5px] font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-950/50 font-semibold'
                        : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60'
                    }`}
                  >
                    <div className={`flex items-center min-w-0 ${isOpen ? 'space-x-2.5' : 'justify-center'}`}>
                      <Icon className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'
                      }`} />
                      {isOpen && <span className="truncate">{item.label}</span>}
                    </div>

                    {isOpen && item.badge !== undefined && item.badge > 0 && (
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold tabular-nums transition-colors ${
                        isActive 
                          ? 'bg-white/20 text-white' 
                          : 'bg-slate-800/90 text-slate-400 border border-slate-700/70 group-hover:text-slate-200'
                      }`}>
                        {item.badge}
                      </span>
                    )}

                    {!isOpen && item.badge !== undefined && item.badge > 0 && (
                      <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-blue-400" />
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer Workspace Status */}
        <div className={`border-t border-slate-800/80 p-3 shrink-0 bg-slate-900/30 ${!isOpen ? 'flex justify-center' : ''}`}>
          {isOpen ? (
            <div className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-slate-900/70 border border-slate-800/90">
              <div className="flex items-center space-x-2 min-w-0">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-slate-200 truncate">KITS Studio</div>
                  <div className="text-[10px] text-slate-500 font-mono truncate">
                    {companySettings?.gstin || '27AAMCK1536C1ZP'}
                  </div>
                </div>
              </div>
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" title="System Online" />
            </div>
          ) : (
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" title="KITS Studio Online" />
          )}
        </div>
      </aside>
    </>
  );
}

export default React.memo(Sidebar);
