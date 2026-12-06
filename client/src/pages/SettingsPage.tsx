import {
  AlertCircle,
  Bell,
  Database,
  Loader2,
  Palette,
  Pencil,
  RefreshCw,
  RotateCcw,
  Sliders,
  User,
  Workflow,
  X,
} from 'lucide-react'
import { type FormEvent, useState } from 'react'
import { Modal } from '@/components/common/Modal'
import { PageHeader } from '@/components/common/PageHeader'
import { Skeleton } from '@/components/common/Skeleton'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { WIDGET_REGISTRY } from '@/modules/adaptive-ui/adaptive.registry'
import type { WidgetId } from '@/modules/adaptive-ui/adaptive.types'
import { WORKFLOW_REGISTRY } from '@/modules/workflow/workflow.registry'
import type { WorkflowTemplateId } from '@/modules/workflow/workflow.types'
import { useToastStore } from '@/store/toastStore'
import { useWorkspaceStore } from '@/store/workspaceStore'
import type {
  PreferredCustomerSort,
  PreferredDateRange,
  PreferredEmployeeDepartment,
  PreferredTransactionStatus,
  UiPreferences,
  WorkflowDisplayMode,
} from '@/types'

type ToggleRowProps = {
  id: string
  label: string
  description: string
  checked: boolean
  disabled?: boolean
  onChange: (checked: boolean) => void
}

function ToggleRow({
  id,
  label,
  description,
  checked,
  disabled = false,
  onChange,
}: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-[#111827]">
          {label}
        </label>
        <p className="text-xs text-[#64748B]">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        disabled={disabled}
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#635BFF]/40 disabled:cursor-not-allowed disabled:opacity-50 ${
          checked ? 'bg-[#635BFF]' : 'bg-[#E5E7EB]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  )
}

export function SettingsPage() {
  const addToast = useToastStore((state) => state.addToast)
  const {
    uiPreferences,
    updateUiPreferences,
    preferences,
    preferencesLoading,
    preferencesSaving,
    preferencesError,
    initializePreferences,
    updateSavedPreferences,
    togglePinWidget,
    toggleHideWidget,
    resetAllPersonalization,
    userProfile,
    updateUserProfile,
  } = useWorkspaceStore()

  const [profileModalOpen, setProfileModalOpen] = useState(false)
  const [draftName, setDraftName] = useState(userProfile.fullName)
  const [draftRole, setDraftRole] = useState(userProfile.role)
  const [draftEmail, setDraftEmail] = useState(userProfile.email)
  const [profileError, setProfileError] = useState<string | null>(null)

  const openProfileModal = () => {
    setDraftName(userProfile.fullName)
    setDraftRole(userProfile.role)
    setDraftEmail(userProfile.email)
    setProfileError(null)
    setProfileModalOpen(true)
  }

  const handleProfileSave = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!draftName.trim() || !draftRole.trim() || !draftEmail.trim()) {
      setProfileError('Full name, role, and email address are required.')
      return
    }
    updateUserProfile({
      fullName: draftName,
      role: draftRole,
      email: draftEmail,
    })
    setProfileModalOpen(false)
    setProfileError(null)
    addToast({
      title: 'Profile updated',
      description: 'Your workspace profile details have been updated.',
      tone: 'success',
    })
  }

  const handlePersistedUpdate = async (
    payload: Parameters<typeof updateSavedPreferences>[0],
    successLabel: string,
  ) => {
    const updated = await updateSavedPreferences(payload)
    if (updated) {
      addToast({
        title: 'Preference saved',
        description: successLabel,
        tone: 'success',
      })
    } else {
      addToast({
        title: 'Save failed',
        description: 'Could not persist preference to TiDB Cloud.',
        tone: 'error',
      })
    }
  }

  const handleResetPersonalization = async () => {
    try {
      await resetAllPersonalization()
      addToast({
        title: 'Personalization reset',
        description: 'Dashboard, filter, and workflow preferences restored to defaults.',
        tone: 'success',
      })
    } catch {
      addToast({
        title: 'Reset failed',
        description: 'Unable to reset workspace preferences.',
        tone: 'error',
      })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your workspace profile, interface density, and TiDB-backed personalization preferences."
      />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile Section */}
        <section className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs sm:p-6 lg:col-span-7">
          <div>
            <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
                <User className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-semibold text-[#111827]">
                  Profile Details
                </h2>
                <p className="text-xs text-[#64748B]">
                  Scoped single-workspace identity ({preferences?.workspaceId ?? 'default-workspace'})
                </p>
              </div>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Full Name
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {userProfile.fullName}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Role
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {userProfile.role}
                </dd>
              </div>

              <div className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2.5 sm:col-span-2">
                <dt className="text-[11px] font-medium text-[#64748B] uppercase">
                  Email Address
                </dt>
                <dd className="mt-1 text-sm font-medium text-[#111827]">
                  {userProfile.email}
                </dd>
              </div>
            </dl>

            <div className="pt-4">
              <Button
                type="button"
                size="sm"
                onClick={openProfileModal}
                className="gap-1.5"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Update Profile</span>
              </Button>
            </div>
          </div>

          <Modal
            open={profileModalOpen}
            onClose={() => setProfileModalOpen(false)}
            title="Update Profile"
            description="Edit your display name, workspace role, and contact email."
          >
            <form onSubmit={handleProfileSave} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="profile-name"
                    className="block text-xs font-medium text-[#111827]"
                  >
                    Full Name
                  </label>
                  <input
                    id="profile-name"
                    type="text"
                    value={draftName}
                    onChange={(event) => setDraftName(event.target.value)}
                    className="mt-1.5 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-role"
                    className="block text-xs font-medium text-[#111827]"
                  >
                    Role
                  </label>
                  <input
                    id="profile-role"
                    type="text"
                    value={draftRole}
                    onChange={(event) => setDraftRole(event.target.value)}
                    className="mt-1.5 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="block text-xs font-medium text-[#111827]"
                >
                  Email Address
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={draftEmail}
                  onChange={(event) => setDraftEmail(event.target.value)}
                  className="mt-1.5 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
                />
              </div>

              {profileError && (
                <p className="text-xs font-medium text-rose-600">{profileError}</p>
              )}

              <div className="flex items-center justify-end gap-2 border-t border-[#E5E7EB] pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setProfileModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" size="sm">
                  Save Changes
                </Button>
              </div>
            </form>
          </Modal>
        </section>

        {/* Appearance Section */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
              <Palette className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#111827]">
                Appearance
              </h2>
              <p className="text-xs text-[#64748B]">
                Persisted layout & table density options
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-[#E5E7EB]">
            <ToggleRow
              id="pref-compact"
              label="Compact table rows"
              description="Reduce vertical padding in Customers, Transactions, and Employees tables."
              checked={uiPreferences.compactMode}
              disabled={preferencesSaving}
              onChange={(checked) => {
                updateUiPreferences({ compactMode: checked })
                void handlePersistedUpdate(
                  { compactMode: checked },
                  'Table density preference saved.',
                )
              }}
            />
            <ToggleRow
              id="pref-quick-actions"
              label="Show Quick Actions on Overview"
              description="Display shortcut navigation cards alongside Recent Activity."
              checked={uiPreferences.showQuickActions}
              disabled={preferencesSaving}
              onChange={(checked) => {
                updateUiPreferences({ showQuickActions: checked })
                void handlePersistedUpdate(
                  { showQuickActions: checked },
                  'Quick Actions visibility saved.',
                )
              }}
            />
            <div className="pt-3">
              <label
                htmlFor="pref-landing"
                className="block text-sm font-medium text-[#111827]"
              >
                Preferred starting view
              </label>
              <select
                id="pref-landing"
                value={uiPreferences.defaultLandingPage}
                disabled={preferencesSaving}
                onChange={(event) => {
                  const value = event.target
                    .value as UiPreferences['defaultLandingPage']
                  updateUiPreferences({ defaultLandingPage: value })
                  void handlePersistedUpdate(
                    { defaultLandingPage: value },
                    'Preferred starting view saved.',
                  )
                }}
                className="mt-1.5 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
              >
                <option value="/">Overview Dashboard</option>
                <option value="/workspaces">Workspaces</option>
                <option value="/analytics">Analytics</option>
              </select>
            </div>
          </div>
        </section>

        {/* Personalization & TiDB Persistence Section */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs sm:p-6 lg:col-span-12">
          <div className="flex flex-col gap-3 border-b border-[#E5E7EB] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
                <Sliders className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-[#111827]">
                    Workspace Personalization
                  </h2>
                  <StatusBadge
                    label="TiDB Cloud Persisted"
                    tone={preferencesError ? 'warning' : 'success'}
                    showDot={false}
                  />
                </div>
                <p className="text-xs text-[#64748B]">
                  Saved dashboard widgets, pinned/hidden cards, default filters, and workflow preferences. Explicit intents always override saved defaults.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {preferencesSaving && (
                <span className="inline-flex items-center gap-1.5 text-xs text-[#635BFF]">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Saving...</span>
                </span>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={preferencesSaving || preferencesLoading}
                onClick={() => void handleResetPersonalization()}
                className="gap-1.5"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Reset Personalization</span>
              </Button>
            </div>
          </div>

          {preferencesError ? (
            <div
              role="alert"
              className="mt-4 flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{preferencesError}</span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void initializePreferences(true)}
                className="gap-1.5 border-rose-200 bg-white text-rose-700"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry</span>
              </Button>
            </div>
          ) : preferencesLoading || !preferences ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
          ) : (
            <div className="mt-5 space-y-6">
              {/* Saved Filters & Date Range */}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="pref-date-range"
                    className="block text-xs font-medium text-[#111827]"
                  >
                    Preferred Analytics Range
                  </label>
                  <select
                    id="pref-date-range"
                    value={preferences.preferredDateRange}
                    disabled={preferencesSaving}
                    onChange={(e) =>
                      void handlePersistedUpdate(
                        {
                          preferredDateRange: e.target
                            .value as PreferredDateRange,
                        },
                        'Preferred analytics date range updated.',
                      )
                    }
                    className="mt-1.5 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
                  >
                    <option value="Last 6 Months">Last 6 Months</option>
                    <option value="Q4 Focus">Q4 Focus</option>
                    <option value="current_month">Current Month</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pref-cust-sort"
                    className="block text-xs font-medium text-[#111827]"
                  >
                    Preferred Customer Sort
                  </label>
                  <select
                    id="pref-cust-sort"
                    value={preferences.preferredCustomerSort}
                    disabled={preferencesSaving}
                    onChange={(e) =>
                      void handlePersistedUpdate(
                        {
                          preferredCustomerSort: e.target
                            .value as PreferredCustomerSort,
                        },
                        'Preferred customer sorting updated.',
                      )
                    }
                    className="mt-1.5 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
                  >
                    <option value="createdAt">Newest First (Joined)</option>
                    <option value="totalSpent">Total Spending</option>
                    <option value="name">Customer Name</option>
                    <option value="company">Company Name</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pref-tx-status"
                    className="block text-xs font-medium text-[#111827]"
                  >
                    Preferred Transaction Filter
                  </label>
                  <select
                    id="pref-tx-status"
                    value={preferences.preferredTransactionStatus}
                    disabled={preferencesSaving}
                    onChange={(e) =>
                      void handlePersistedUpdate(
                        {
                          preferredTransactionStatus: e.target
                            .value as PreferredTransactionStatus,
                        },
                        'Preferred transaction filter updated.',
                      )
                    }
                    className="mt-1.5 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                    <option value="Failed">Failed</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pref-emp-dept"
                    className="block text-xs font-medium text-[#111827]"
                  >
                    Preferred Employee Department
                  </label>
                  <select
                    id="pref-emp-dept"
                    value={preferences.preferredEmployeeDepartment}
                    disabled={preferencesSaving}
                    onChange={(e) =>
                      void handlePersistedUpdate(
                        {
                          preferredEmployeeDepartment: e.target
                            .value as PreferredEmployeeDepartment,
                        },
                        'Preferred department filter updated.',
                      )
                    }
                    className="mt-1.5 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
                  >
                    <option value="All">All Departments</option>
                    <option value="Engineering">Engineering</option>
                    <option value="Sales">Sales</option>
                    <option value="Customer Success">Customer Success</option>
                    <option value="Finance">Finance</option>
                    <option value="Operations">Operations</option>
                    <option value="Human Resources">Human Resources</option>
                  </select>
                </div>
              </div>

              {/* Pinned & Hidden Widgets + Saved Dashboard */}
              <div className="grid gap-4 rounded-xl border border-[#E5E7EB] bg-[#F8FAFC]/70 p-4 md:grid-cols-3">
                <div>
                  <p className="text-xs font-semibold text-[#111827]">
                    Pinned Widgets ({preferences.pinnedWidgets.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {preferences.pinnedWidgets.length === 0 ? (
                      <span className="text-xs text-[#64748B]">
                        None pinned. Use the pin icon on any Overview widget.
                      </span>
                    ) : (
                      preferences.pinnedWidgets.map((id) => {
                        const widget = WIDGET_REGISTRY[id as WidgetId]
                        return (
                          <span
                            key={id}
                            className="inline-flex items-center gap-1 rounded-full border border-[#635BFF]/30 bg-white px-2.5 py-1 text-xs font-medium text-[#635BFF]"
                          >
                            <span>{widget?.title ?? id}</span>
                            <button
                              type="button"
                              onClick={() => void togglePinWidget(id as WidgetId)}
                              aria-label={`Unpin ${widget?.title ?? id}`}
                              className="cursor-pointer hover:text-rose-600"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </span>
                        )
                      })
                    )}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold text-[#111827]">
                    Hidden Widgets ({preferences.hiddenWidgets.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {preferences.hiddenWidgets.length === 0 ? (
                      <span className="text-xs text-[#64748B]">
                        No widgets hidden.
                      </span>
                    ) : (
                      preferences.hiddenWidgets.map((id) => {
                        const widget = WIDGET_REGISTRY[id as WidgetId]
                        return (
                          <span
                            key={id}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1 text-xs font-medium text-[#64748B]"
                          >
                            <span>{widget?.title ?? id}</span>
                            <button
                              type="button"
                              onClick={() => void toggleHideWidget(id as WidgetId)}
                              aria-label={`Restore ${widget?.title ?? id}`}
                              className="cursor-pointer hover:text-[#635BFF]"
                            >
                              <X className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </span>
                        )
                      })
                    )}
                  </div>
                </div>

                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#111827]">
                    <Database className="h-3.5 w-3.5 text-[#635BFF]" aria-hidden="true" />
                    Saved Dashboard Snapshot
                  </p>
                  {preferences.savedDashboard ? (
                    <div className="mt-1.5 text-xs text-[#64748B]">
                      <p className="font-medium text-[#111827]">
                        {preferences.savedDashboard.name}
                      </p>
                      <p>
                        Pattern: {preferences.savedDashboard.layoutPattern} •{' '}
                        {preferences.savedDashboard.widgetOrder.length} widgets
                      </p>
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-[#64748B]">
                      Use &ldquo;Save Layout&rdquo; on Overview to store a custom layout.
                    </p>
                  )}
                </div>
              </div>

              {/* Saved Workflow Preferences */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-4">
                <div className="flex items-center gap-2">
                  <Workflow className="h-4 w-4 text-[#635BFF]" aria-hidden="true" />
                  <h3 className="text-sm font-semibold text-[#111827]">
                    Workflow Preferences
                  </h3>
                </div>

                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="pref-wf-mode"
                      className="block text-xs font-medium text-[#111827]"
                    >
                      Workflow Display Mode
                    </label>
                    <select
                      id="pref-wf-mode"
                      value={preferences.workflowDisplayMode}
                      disabled={preferencesSaving}
                      onChange={(e) =>
                        void handlePersistedUpdate(
                          {
                            workflowDisplayMode: e.target
                              .value as WorkflowDisplayMode,
                          },
                          'Workflow display mode updated.',
                        )
                      }
                      className="mt-1.5 h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3 text-sm text-[#111827] focus:border-[#635BFF] focus:bg-white focus:outline-none"
                    >
                      <option value="drawer">Slide-Over Guide Drawer</option>
                      <option value="compact">Compact Mode</option>
                    </select>
                  </div>

                  <div className="flex items-center">
                    <ToggleRow
                      id="pref-wf-auto-open"
                      label="Auto-open workflow drawer on intent"
                      description="Open the step guide automatically when an instruction creates a workflow."
                      checked={preferences.autoOpenWorkflowOnIntent}
                      disabled={preferencesSaving}
                      onChange={(checked) =>
                        void handlePersistedUpdate(
                          { autoOpenWorkflowOnIntent: checked },
                          'Workflow auto-open preference saved.',
                        )
                      }
                    />
                  </div>
                </div>

                {preferences.favoriteWorkflowTemplates.length > 0 && (
                  <div className="mt-3 border-t border-[#E5E7EB] pt-3">
                    <p className="text-xs font-medium text-[#64748B]">
                      Preferred Workflow Templates:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {preferences.favoriteWorkflowTemplates.map((tplId) => (
                        <StatusBadge
                          key={tplId}
                          label={
                            WORKFLOW_REGISTRY[tplId as WorkflowTemplateId]?.title ??
                            tplId
                          }
                          tone="info"
                          showDot={false}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Notifications Section */}
        <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 shadow-xs sm:p-6 lg:col-span-12">
          <div className="flex items-center gap-2.5 border-b border-[#E5E7EB] pb-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#635BFF]/10 text-[#635BFF]">
              <Bell className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-semibold text-[#111827]">
                Notification Preferences
              </h2>
              <p className="text-xs text-[#64748B]">
                Control which workspace alerts are surfaced in this browser session
              </p>
            </div>
          </div>

          <div className="mt-4 divide-y divide-[#E5E7EB]">
            <ToggleRow
              id="notif-email"
              label="Revenue & settlement emails"
              description="Receive summaries when high-value transactions settle or fail."
              checked={uiPreferences.emailNotifications}
              onChange={(checked) =>
                updateUiPreferences({ emailNotifications: checked })
              }
            />
            <ToggleRow
              id="notif-activity"
              label="Real-time workspace activity alerts"
              description="Highlight new customer signups and team onboarding updates in the header."
              checked={uiPreferences.activityAlerts}
              onChange={(checked) =>
                updateUiPreferences({ activityAlerts: checked })
              }
            />
            <ToggleRow
              id="notif-digest"
              label="Weekly executive digest"
              description="Compile a Monday summary across KPIs, top accounts, and team metrics."
              checked={uiPreferences.weeklyDigest}
              onChange={(checked) =>
                updateUiPreferences({ weeklyDigest: checked })
              }
            />
          </div>
        </section>
      </div>
    </div>
  )
}
