import { PanelLeft, Sparkles, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from '@/data/mockData'
import { cn } from '@/lib/utils'
import { useWorkspaceStore } from '@/store/workspaceStore'

export function AppSidebar() {
  const {
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
  } = useWorkspaceStore()

  const closeMobileNav = () => setMobileNavOpen(false)

  const renderNavContent = (isMobile: boolean) => {
    const collapsed = !isMobile && sidebarCollapsed

    return (
      <div className="flex h-full flex-col bg-white">
        {/* Brand header */}
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-[#E5E7EB]',
            collapsed ? 'justify-center px-2' : 'justify-between px-4',
          )}
        >
          {collapsed ? (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
              className="group/toggle relative flex h-9 w-9 cursor-ew-resize items-center justify-center rounded-lg transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF] text-white shadow-xs transition-opacity duration-150 group-hover/toggle:hidden group-focus-visible/toggle:hidden">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <span className="hidden h-8 w-8 items-center justify-center rounded-lg text-[#111827] group-hover/toggle:flex group-focus-visible/toggle:flex">
                <PanelLeft className="h-4 w-4" aria-hidden="true" />
              </span>
              <span
                role="tooltip"
                className="pointer-events-none fixed left-[76px] z-50 hidden rounded-md border border-[#E5E7EB] bg-[#111827] px-2.5 py-1 text-xs font-medium text-white shadow-md whitespace-nowrap group-hover/toggle:block group-focus-visible/toggle:block"
              >
                Toggle sidebar
              </span>
            </button>
          ) : (
            <>
              <NavLink
                to="/"
                onClick={closeMobileNav}
                className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#635BFF] text-white shadow-xs">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-bold tracking-tight text-[#111827]">
                    MORPHIQ
                  </span>
                  <span className="text-[10px] font-medium tracking-wide text-[#64748B]">
                    Intelligent Workspace
                  </span>
                </div>
              </NavLink>

              {!isMobile ? (
                <button
                  type="button"
                  onClick={toggleSidebar}
                  aria-label="Toggle sidebar"
                  title="Toggle sidebar"
                  className="flex h-8 w-8 shrink-0 cursor-ew-resize items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40"
                >
                  <PanelLeft className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={closeMobileNav}
                  aria-label="Close navigation menu"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#111827]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </>
          )}
        </div>

        {/* Navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.id}
                to={item.path}
                end={item.path === '/'}
                onClick={closeMobileNav}
                aria-label={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  cn(
                    'group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40',
                    collapsed && 'justify-center px-2',
                    isActive
                      ? 'bg-[#635BFF]/10 text-[#635BFF]'
                      : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827]',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors',
                        isActive
                          ? 'text-[#635BFF]'
                          : 'text-[#64748B] group-hover:text-[#111827]',
                      )}
                      aria-hidden="true"
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}

                    {collapsed && (
                      <span
                        role="tooltip"
                        className="pointer-events-none fixed left-[76px] z-50 hidden rounded-md border border-[#E5E7EB] bg-[#111827] px-2.5 py-1 text-xs font-medium text-white shadow-md whitespace-nowrap group-hover:block group-focus-visible:block"
                      >
                        {item.label}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>
      </div>
    )
  }

  return (
    <>
      {/* Desktop persistent collapsible sidebar */}
      <aside
        className={cn(
          'hidden shrink-0 border-r border-[#E5E7EB] bg-white transition-all duration-200 lg:block',
          sidebarCollapsed ? 'w-[72px]' : 'w-64',
        )}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(false)}</div>
      </aside>

      {/* Mobile slide-over drawer */}
      <div
        className={cn(
          'fixed inset-0 z-50 lg:hidden',
          mobileNavOpen ? 'pointer-events-auto' : 'pointer-events-none',
        )}
        aria-hidden={!mobileNavOpen}
      >
        <div
          onClick={closeMobileNav}
          className={cn(
            'fixed inset-0 bg-[#111827]/30 backdrop-blur-[1px] transition-opacity duration-200',
            mobileNavOpen ? 'opacity-100' : 'opacity-0',
          )}
        />
        <aside
          className={cn(
            'fixed inset-y-0 left-0 z-10 w-64 border-r border-[#E5E7EB] bg-white shadow-xl transition-transform duration-200',
            mobileNavOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          {renderNavContent(true)}
        </aside>
      </div>
    </>
  )
}
