import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Inbox, Brain, BookOpen, Bot,
  BarChart3, Settings, Search, Bell, ChevronRight,
  Calendar, Menu, X, LogOut,
} from "lucide-react";
import { useState } from "react";
import { clearSession, getInitials, getSession } from "../lib/auth";

const MAIN_NAV = [
  { to: "/overview", icon: LayoutDashboard, label: "Overview" },
  { to: "/inbox", icon: Inbox, label: "Inbox" },
  { to: "/ai-insights", icon: Brain, label: "AI Insights" },
  { to: "/knowledge-base", icon: BookOpen, label: "Knowledge Base" },
  { to: "/agent-runs", icon: Bot, label: "Agent Runs" },
];

const ANALYTICS_NAV = [
  { to: "/analytics", icon: BarChart3, label: "Analytics" },
];

const SUPPORT_NAV = [
  { to: "/settings", icon: Settings, label: "Settings" },
];

const ROUTE_TITLES: Record<string, string> = {
  "/overview": "Dashboard",
  "/inbox": "Inbox",
  "/ai-insights": "AI Insights",
  "/knowledge-base": "Knowledge Base",
  "/agent-runs": "Agent Runs",
  "/analytics": "Analytics",
  "/settings": "Settings",
};

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState("");
  const [dateRange, setDateRange] = useState("all");
  const [showNotifs, setShowNotifs] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  const session = getSession();
  const operatorName = session?.name || "Demo Admin";
  const operatorEmail = session?.email || "admin@resolveai.demo";
  const operatorInitials = getInitials(operatorName);

  const handleSignOut = () => {
    clearSession();
    navigate("/login", { replace: true });
  };

  const baseRoute = "/" + (location.pathname.split("/")[1] || "overview");
  const pageTitle = ROUTE_TITLES[baseRoute] || "Ticket Detail";

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (globalSearch.trim()) {
      navigate(`/inbox?search=${encodeURIComponent(globalSearch.trim())}`);
    }
  };

  const renderNavLink = (item: { to: string; icon: any; label: string }) => (
    <NavLink
      key={item.to}
      to={item.to}
      onClick={() => setMobileMenuOpen(false)}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2 rounded-md text-[13.5px] font-medium transition-colors ${
          isActive
            ? "bg-white text-[#0f172a] shadow-xs border border-[#e2e8f0]"
            : "text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a]"
        }`
      }
    >
      <item.icon size={17} strokeWidth={1.8} className="flex-shrink-0" />
      {sidebarOpen && <span className="truncate">{item.label}</span>}
    </NavLink>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#ffffff]">
      {/* Mobile backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 ${
          sidebarOpen ? "w-[232px]" : "w-[64px]"
        } ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        } flex-shrink-0 border-r border-[#e2e8f0] bg-[#f8fafc] flex flex-col transition-all duration-200`}
      >
        {/* Brand Header */}
        <div className="h-14 flex items-center justify-between px-4 border-b border-[#e2e8f0]">
          <div
            onClick={() => navigate("/")}
            className="flex items-center gap-2.5 cursor-pointer"
            title="View Landing Page"
          >
            <div className="w-7 h-7 rounded-md bg-[#0f172a] flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-xs tracking-tight">R</span>
            </div>
            {sidebarOpen && (
              <span className="font-semibold text-[15px] text-[#0f172a] tracking-tight">
                ResolveAI
              </span>
            )}
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="hidden lg:flex text-[#64748b] hover:text-[#0f172a] p-1 rounded"
            title="Toggle sidebar"
          >
            <ChevronRight size={15} className={sidebarOpen ? "rotate-180" : ""} />
          </button>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden text-[#64748b] hover:text-[#0f172a]"
          >
            <X size={18} />
          </button>
        </div>

        {/* Sidebar Quick Search */}
        {sidebarOpen && (
          <div className="px-3 pt-3 pb-1">
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search anything"
                className="w-full h-8 pl-8 pr-10 rounded-md border border-[#e2e8f0] bg-white text-[12px] placeholder:text-[#94a3b8] focus:outline-none focus:border-[#2563eb]"
              />
              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#94a3b8] border border-[#e2e8f0] rounded px-1 py-0.2 bg-[#f8fafc]">
                ⌘K
              </span>
            </form>
          </div>
        )}

        {/* Navigation Groups */}
        <nav className="flex-1 py-3 px-2.5 space-y-5 overflow-y-auto">
          <div>
            {sidebarOpen && (
              <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                Main Navigation
              </div>
            )}
            <div className="space-y-0.5">{MAIN_NAV.map(renderNavLink)}</div>
          </div>

          <div>
            {sidebarOpen && (
              <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                Analytics & Insights
              </div>
            )}
            <div className="space-y-0.5">{ANALYTICS_NAV.map(renderNavLink)}</div>
          </div>

          <div>
            {sidebarOpen && (
              <div className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#94a3b8]">
                Support
              </div>
            )}
            <div className="space-y-0.5">{SUPPORT_NAV.map(renderNavLink)}</div>
          </div>
        </nav>

        {/* User Footer */}
        <div className="border-t border-[#e2e8f0] p-3">
          <div className="flex items-center gap-2">
            <div
              onClick={() => navigate("/settings")}
              className="flex items-center gap-2.5 cursor-pointer hover:bg-[#f1f5f9] p-1.5 rounded-md transition-colors flex-1 min-w-0"
            >
              <div className="relative flex-shrink-0">
                <div className="w-8 h-8 rounded-full bg-[#2563eb] flex items-center justify-center">
                  <span className="text-white text-xs font-semibold">{operatorInitials}</span>
                </div>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#16a34a] border-2 border-[#f8fafc]" />
              </div>
              {sidebarOpen && (
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-medium text-[#0f172a] truncate">
                    {operatorName}
                  </div>
                  <div className="text-[11px] text-[#64748b] truncate">
                    {operatorEmail}
                  </div>
                </div>
              )}
            </div>
            {sidebarOpen && (
              <button
                onClick={handleSignOut}
                className="text-[#64748b] hover:text-red-600 p-1.5 rounded-md hover:bg-[#f1f5f9]"
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={15} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-[#ffffff]">
        {/* Top Navigation Bar */}
        <header className="h-14 border-b border-[#e2e8f0] bg-white flex items-center justify-between px-4 lg:px-6 gap-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="text-[#64748b] hover:text-[#0f172a] lg:hidden"
            >
              <Menu size={20} />
            </button>

            {/* Breadcrumb */}
            <div className="flex items-center text-[13px] text-[#64748b] gap-1.5">
              <span className="hover:text-[#0f172a] cursor-pointer" onClick={() => navigate("/overview")}>
                Overview
              </span>
              <ChevronRight size={13} className="text-[#cbd5e1]" />
              <span className="text-[#0f172a] font-medium">{pageTitle}</span>
            </div>
          </div>

          {/* Global Search */}
          <form onSubmit={handleSearchSubmit} className="hidden md:block flex-1 max-w-md relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search tickets, policy documents..."
              className="w-full h-9 pl-9 pr-3 rounded-md border border-[#e2e8f0] bg-[#f8fafc] text-[13px] placeholder:text-[#94a3b8] focus:outline-none focus:bg-white focus:border-[#2563eb]"
            />
          </form>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5">
            {/* Date Range Selector */}
            <div className="hidden sm:flex items-center gap-1.5 h-8 px-2.5 rounded-md border border-[#e2e8f0] bg-white text-[12px] text-[#334155]">
              <Calendar size={13} className="text-[#64748b]" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="bg-transparent focus:outline-none cursor-pointer font-medium"
                aria-label="Date range"
              >
                <option value="7d">Last week</option>
                <option value="30d">Last 30 days</option>
                <option value="all">All time</option>
              </select>
            </div>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifs(!showNotifs)}
                className="relative text-[#64748b] hover:text-[#0f172a] p-1.5 rounded-md hover:bg-[#f8fafc]"
                aria-label="Notifications"
              >
                <Bell size={17} />
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#2563eb]" />
              </button>
              {showNotifs && (
                <div className="absolute right-0 mt-2 w-72 bg-white border border-[#e2e8f0] rounded-lg shadow-lg p-3 z-50">
                  <div className="text-[12px] font-semibold text-[#0f172a] mb-2">Notifications</div>
                  <div className="text-[12px] text-[#64748b] py-2">
                    Check Agent Runs for any pending human approval requests.
                  </div>
                </div>
              )}
            </div>

            {/* User Avatar Menu */}
            <div className="relative">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="w-8 h-8 rounded-full bg-[#0f172a] flex items-center justify-center text-white text-xs font-semibold hover:opacity-90"
                title="Operator menu"
                aria-label="Operator menu"
              >
                {operatorInitials}
              </button>
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-[#e2e8f0] rounded-lg shadow-lg p-2 z-50">
                  <div className="px-2.5 py-2 border-b border-[#f1f5f9] mb-1">
                    <div className="text-[12.5px] font-semibold text-[#0f172a] truncate">{operatorName}</div>
                    <div className="text-[11px] text-[#64748b] truncate">{operatorEmail}</div>
                  </div>
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      navigate("/settings");
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded text-[12.5px] text-[#334155] hover:bg-[#f8fafc] flex items-center gap-2"
                  >
                    <Settings size={14} /> Workspace Settings
                  </button>
                  <button
                    onClick={handleSignOut}
                    className="w-full text-left px-2.5 py-1.5 rounded text-[12.5px] text-red-600 hover:bg-red-50 flex items-center gap-2"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-[#ffffff] p-5 lg:p-6">
          <Outlet context={{ dateRange }} />
        </main>
      </div>
    </div>
  );
}
