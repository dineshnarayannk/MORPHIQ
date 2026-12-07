import {
  Bell,
  ChevronDown,
  Clock,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Settings,
  Sun,
  User,
  Workflow,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { NAV_ITEMS, NOTIFICATIONS_DATA } from '@/data/mockData'
import { extractApiErrorMessage } from '@/lib/formatters'
import { cn } from '@/lib/utils'
import { useToastStore } from '@/store/toastStore'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type { NotificationItem } from '@/types'

export function AppHeader() {
  const navigate = useNavigate()
  const addToast = useToastStore((state) => state.addToast)
  const {
    setMobileNavOpen,
    searchQuery,
    setSearchQuery,
    activeWorkflow,
    setWorkflowDrawerOpen,
    isAdaptiveMode,
    layoutSource,
    preferencesSaving,
    resetWorkspace,
    resetAllPersonalization,
    theme,
    toggleTheme,
    userProfile,
  } = useWorkspaceStore()

  const canResetWorkspace = isAdaptiveMode || layoutSource === 'personalized'

  const handleResetWorkspace = () => {
    if (isAdaptiveMode) {
      resetWorkspace()
      addToast({
        title: 'Workspace reset',
        description: 'Returned from adapted intent view.',
        tone: 'info',
      })
      return
    }
    void resetAllPersonalization()
      .then(() => {
        addToast({
          title: 'Workspace reset',
          description: 'Widgets restored to default order and visibility.',
          tone: 'success',
        })
      })
      .catch((err) => {
        addToast({
          title: 'Reset failed',
          description: extractApiErrorMessage(err),
          tone: 'error',
        })
      })
  }

  const profileInitials = useMemo(() => {
    const parts = userProfile.fullName.trim().split(/\s+/).filter(Boolean)
    if (parts.length === 0) return 'MQ'
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
  }, [userProfile.fullName])

  const [notifications, setNotifications] =
    useState<NotificationItem[]>(NOTIFICATIONS_DATA)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [searchFocused, setSearchFocused] = useState(false)

  const notificationsRef = useRef<HTMLDivElement>(null)
  const profileRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLDivElement>(null)

  const unreadCount = useMemo(
    () => notifications.filter((item) => item.unread).length,
    [notifications],
  )

  const matchingNavItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return []
    return NAV_ITEMS.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.description.toLowerCase().includes(query),
    )
  }, [searchQuery])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(target)
      ) {
        setNotificationsOpen(false)
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false)
      }
      if (searchRef.current && !searchRef.current.contains(target)) {
        setSearchFocused(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setNotificationsOpen(false)
        setProfileOpen(false)
        setSearchFocused(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  const markAllRead = () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, unread: false })))
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white/95 px-4 backdrop-blur-sm sm:px-6 lg:px-8">
      {/* Left: Mobile navigation trigger */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:bg-[#F8FAFC] lg:hidden"
        >
          <Menu className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Right: Search + Workflow + Notifications + Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={() => setWorkflowDrawerOpen(true)}
          aria-label="Open smart workflow guide"
          className={cn(
            'inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40',
            activeWorkflow &&
              activeWorkflow.status !== 'cancelled' &&
              activeWorkflow.status !== 'completed'
              ? 'border-[#635BFF]/30 bg-[#635BFF]/10 text-[#635BFF] hover:bg-[#635BFF]/15'
              : 'border-[#E5E7EB] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#111827]',
          )}
        >
          <Workflow className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden sm:inline">Workflow</span>
          {activeWorkflow && (
            <span className="rounded-full bg-white px-1.5 py-0.2 text-[10px] font-semibold text-[#111827] shadow-2xs">
              {activeWorkflow.progressPercent}%
            </span>
          )}
        </button>
        {canResetWorkspace && (
          <button
            type="button"
            disabled={preferencesSaving}
            onClick={handleResetWorkspace}
            aria-label="Reset Workspace"
            title="Reset Workspace"
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Reset Workspace</span>
          </button>
        )}
        {/* Global search input */}
        <div ref={searchRef} className="relative hidden md:block md:w-64 lg:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(event) => {
              setSearchQuery(event.target.value)
              setSearchFocused(true)
            }}
            placeholder="Jump to page or search..."
            aria-label="Search workspace"
            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] pr-8 pl-9 text-sm text-[#111827] placeholder:text-[#64748B] transition-colors focus:border-[#635BFF] focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer text-[#64748B] hover:text-[#111827]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}

          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute top-11 right-0 left-0 z-40 rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-lg">
              {matchingNavItems.length > 0 ? (
                <ul className="space-y-0.5">
                  {matchingNavItems.map((item) => {
                    const Icon = item.icon
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            navigate(item.path)
                            setSearchFocused(false)
                            setSearchQuery('')
                          }}
                          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors hover:bg-[#F8FAFC]"
                        >
                          <Icon
                            className="h-4 w-4 shrink-0 text-[#635BFF]"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-[#111827]">
                              {item.label}
                            </p>
                            <p className="truncate text-xs text-[#64748B]">
                              {item.description}
                            </p>
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="px-3 py-2 text-xs text-[#64748B]">
                  No workspace sections match "{searchQuery}".
                </p>
              )}
            </div>
          )}
        </div>

        {/* Theme toggle (left of notifications) */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={
            theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
          }
          title={
            theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
          }
          className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
        </button>

        {/* Notifications dropdown */}
        <div ref={notificationsRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((prev) => !prev)
              setProfileOpen(false)
            }}
            aria-label="Notifications"
            aria-expanded={notificationsOpen}
            className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            {unreadCount > 0 && (
              <span
                aria-label={`${unreadCount} unread notifications`}
                className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#635BFF] ring-2 ring-white"
              />
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[#E5E7EB] bg-white shadow-lg">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3">
                <span className="text-sm font-semibold text-[#111827]">
                  Notifications
                </span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="cursor-pointer text-xs font-medium text-[#635BFF] hover:underline"
                  >
                    Mark all read
                  </button>
                ) : (
                  <span className="text-xs text-[#64748B]">All caught up</span>
                )}
              </div>
              <ul className="divide-y divide-[#E5E7EB]">
                {notifications.map((item) => (
                  <li
                    key={item.id}
                    className={cn(
                      'px-4 py-3 transition-colors hover:bg-[#F8FAFC]',
                      item.unread && 'bg-[#635BFF]/[0.03]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-[#111827]">
                        {item.title}
                      </p>
                      <span className="shrink-0 text-[11px] text-[#64748B]">
                        {item.time}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#64748B]">
                      {item.description}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* User profile dropdown */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev)
              setNotificationsOpen(false)
            }}
            aria-label="User profile menu"
            aria-expanded={profileOpen}
            className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E5E7EB] bg-white py-1 pr-2.5 pl-1.5 transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#635BFF]/10 text-xs font-semibold text-[#635BFF]">
              {profileInitials}
            </span>
            <span className="hidden text-left sm:block">
              <span className="block text-xs font-semibold text-[#111827]">
                {userProfile.fullName}
              </span>
            </span>
            <ChevronDown
              className="h-3.5 w-3.5 text-[#64748B]"
              aria-hidden="true"
            />
          </button>

          {profileOpen && (
            <div className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-[#E5E7EB] bg-white p-1.5 shadow-lg">
              <div className="border-b border-[#E5E7EB] px-3 py-2.5">
                <p className="text-sm font-semibold text-[#111827]">
                  {userProfile.fullName}
                </p>
                <p className="text-xs text-[#64748B]">{userProfile.role}</p>
              </div>
              <div className="py-1">
                <button
                  type="button"
                  onClick={() => {
                    navigate('/settings')
                    setProfileOpen(false)
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#111827] transition-colors hover:bg-[#F8FAFC]"
                >
                  <User className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  Profile & Preferences
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/history')
                    setProfileOpen(false)
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#111827] transition-colors hover:bg-[#F8FAFC]"
                >
                  <Clock className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  Activity History
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigate('/settings')
                    setProfileOpen(false)
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[#111827] transition-colors hover:bg-[#F8FAFC]"
                >
                  <Settings
                    className="h-3.5 w-3.5 text-[#64748B]"
                    aria-hidden="true"
                  />
                  Workspace Settings
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
