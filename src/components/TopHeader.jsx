import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Search, 
  Bell, 
  Settings, 
  ExternalLink, 
  ChevronDown, 
  Menu, 
  ArrowLeft, 
  Laptop,
  RefreshCw,
  X,
  FileText,
  Clock
} from 'lucide-react';

const TAB_TITLES = {
  dashboard: 'Executive Dashboard',
  quotes: 'Quotations',
  editor: 'Quotation Editor',
  preview: 'Document Preview',
  proforma: 'Proforma Invoices',
  invoices: 'Invoices',
  challans: 'Delivery Challans',
  'demo-challans': 'Demo Delivery Challans',
  clients: 'Customers',
  products: 'Item Catalog',
  reports: 'Reports & Analytics'
};

function TopHeader({
  activeTab = 'dashboard',
  searchQuery,
  setSearchQuery,
  onOpenSettings,
  onOpenSync,
  companySettings,
  quotations = [],
  onQuickAction: _onQuickAction,
  onNavigateTab,
  onToggleSidebar,
  onBack,
  onRefresh,
  isRefreshing = false
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const searchInputRef = useRef(null);

  // Close menus on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.top-header-menu-container')) {
        setShowNotifications(false);
        setShowUserMenu(false);
      }
    };

    if (showNotifications || showUserMenu) {
      document.addEventListener('mousedown', handleOutsideClick);
      return () => document.removeEventListener('mousedown', handleOutsideClick);
    }
  }, [showNotifications, showUserMenu]);

  // Ctrl+K / Cmd+K quick focus on global search
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const notifications = useMemo(() => {
    const list = Array.isArray(quotations) ? quotations : [];
    const items = [];
    const drafts = list.filter(q => q && q.status === 'Draft').length;
    const review = list.filter(q => q && q.status === 'Under Review').length;
    if (review > 0) {
      items.push({
        id: 'review',
        title: `${review} quotation${review === 1 ? '' : 's'} under client review`,
        time: 'Follow up for PO conversion',
        tab: 'quotes',
        tone: 'amber'
      });
    }
    if (drafts > 0) {
      items.push({
        id: 'drafts',
        title: `${drafts} draft quotation${drafts === 1 ? '' : 's'} ready to finalize`,
        time: 'Open Quotations to review',
        tab: 'quotes',
        tone: 'blue'
      });
    }
    return items;
  }, [quotations]);

  const currentTitle = TAB_TITLES[activeTab] || 'KITS Studio';

  return (
    <header className="no-print h-14 shrink-0 bg-white/95 backdrop-blur-sm border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
      
      {/* Left: Hamburger Toggle, Back, Breadcrumb & Global Search */}
      <div className="flex items-center flex-1 max-w-2xl space-x-2.5 sm:space-x-3 min-w-0">
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer"
            title="Toggle Sidebar"
            aria-label="Toggle Navigation"
          >
            <Menu className="w-4.5 h-4.5" />
          </button>
        )}

        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 text-xs font-semibold transition-all active:scale-95 shrink-0 cursor-pointer border border-slate-200/70"
            title="Go Back"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-600" />
            <span className="hidden sm:inline">Back</span>
          </button>
        )}

        <div className="hidden md:flex items-center space-x-2 pr-2 border-r border-slate-200 shrink-0">
          <span className="text-xs font-bold text-slate-800 whitespace-nowrap">{currentTitle}</span>
        </div>

        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery || ''}
            onChange={(e) => setSearchQuery && setSearchQuery(e.target.value)}
            placeholder="Search documents, clients..."
            className="w-full pl-8 pr-14 py-1.5 bg-slate-50/90 hover:bg-slate-100/80 focus:bg-white text-xs font-medium text-slate-800 placeholder-slate-400 rounded-xl border border-slate-200/90 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 outline-none transition-all"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery && setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
              title="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 rounded-md absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
              Ctrl K
            </kbd>
          )}
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center space-x-2 sm:space-x-3 ml-3">

        {/* Quick Data Refresh Button */}
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs font-semibold transition-all active:scale-95 shrink-0 cursor-pointer border border-slate-200/90 shadow-2xs disabled:opacity-60"
            title="Refresh and sync all data"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span className="hidden sm:inline">{isRefreshing ? 'Syncing...' : 'Sync'}</span>
          </button>
        )}

        {/* Notifications */}
        <div className="relative top-header-menu-container">
          <button
            type="button"
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowUserMenu(false);
            }}
            className="relative p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Activity Alerts"
          >
            <Bell className="w-4 h-4" />
            {notifications.length > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-600 rounded-full ring-2 ring-white" />
            )}
          </button>

          {showNotifications && (
            <div className="dropdown-enter absolute right-0 mt-2 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
              <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between font-bold text-slate-800">
                <span>Pipeline Alerts</span>
                {notifications.length > 0 && (
                  <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-bold tabular-nums">
                    {notifications.length} Active
                  </span>
                )}
              </div>
              <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
                {notifications.length > 0 ? (
                  notifications.map(n => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setShowNotifications(false);
                        if (onNavigateTab && n.tab) onNavigateTab(n.tab);
                      }}
                      className="w-full text-left p-3 hover:bg-slate-50 transition-colors flex items-start space-x-2.5 cursor-pointer"
                    >
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        n.tone === 'amber' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                      }`}>
                        {n.tone === 'amber' ? <Clock className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 leading-snug">{n.title}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{n.time}</p>
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="p-6 text-center text-slate-400 space-y-1">
                    <p className="font-semibold text-slate-600">All caught up</p>
                    <p className="text-[11px]">No pending drafts or review reminders</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="h-5 w-px bg-slate-200" />

        {/* User Profile Pill */}
        <div className="relative top-header-menu-container">
          <button
            type="button"
            onClick={() => {
              setShowUserMenu(!showUserMenu);
              setShowNotifications(false);
            }}
            className="flex items-center space-x-2 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100 transition-colors group cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-[11px] flex items-center justify-center shadow-2xs">
              KR
            </div>
            <div className="text-left hidden md:block">
              <div className="text-xs font-semibold text-slate-800 group-hover:text-blue-600 transition-colors leading-tight">
                {companySettings?.signatoryName && companySettings.signatoryName !== 'Authorized Signatory'
                  ? companySettings.signatoryName
                  : 'KITS Admin'}
              </div>
              <div className="text-[10px] text-slate-400 font-medium leading-tight">
                {companySettings?.city || 'Akola'} Workspace
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-600" />
          </button>

          {showUserMenu && (
            <div className="dropdown-enter absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <div className="font-bold text-slate-800 truncate">
                  {companySettings?.name || 'KITS ROBOTICS & AUTOMATION PVT.LTD.'}
                </div>
                <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                  GSTIN: {companySettings?.gstin || '27AAMCK1536C1ZP'}
                </div>
              </div>
              <div className="py-1">
                {onOpenSync && (
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserMenu(false);
                      onOpenSync();
                    }}
                    className="w-full flex items-center space-x-2.5 px-4 py-2 hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
                  >
                    <Laptop className="w-4 h-4 text-blue-600" />
                    <span>Sync Between Laptops</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setShowUserMenu(false);
                    onOpenSettings();
                  }}
                  className="w-full flex items-center space-x-2.5 px-4 py-2 hover:bg-slate-50 text-slate-700 font-medium cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-400" />
                  <span>Company Settings</span>
                </button>
                <a
                  href="https://kitsautomation.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center space-x-2.5 px-4 py-2 hover:bg-slate-50 text-slate-700 font-medium"
                >
                  <ExternalLink className="w-4 h-4 text-slate-400" />
                  <span>Visit Website</span>
                </a>
              </div>
            </div>
          )}
        </div>

      </div>

    </header>
  );
}

export default React.memo(TopHeader);
