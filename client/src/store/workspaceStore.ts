import { create } from 'zustand'
import { extractApiErrorMessage } from '@/lib/formatters'
import {
  createDefaultLayout,
  generateAdaptiveLayout,
} from '@/modules/adaptive-ui/adaptive.engine'
import {
  applyPersonalizationToLayout,
  type LayoutSource,
} from '@/modules/adaptive-ui/adaptive.personalization'
import type {
  AdaptiveLayoutConfig,
  WidgetId,
} from '@/modules/adaptive-ui/adaptive.types'
import {
  cancelWorkflow,
  generateWorkflowForIntent,
  restartWorkflow,
  skipStep,
  startWorkflow,
} from '@/modules/workflow/workflow.engine'
import type { WorkflowInstance } from '@/modules/workflow/workflow.types'
import { preferenceService } from '@/services/preferenceService'
import type {
  AdaptationFeedbackRecord,
  IntentProcessingStatus,
  PreferredLayoutPattern,
  StructuredIntent,
  SubmitFeedbackPayload,
  UiPreferences,
  UpdatePreferencesPayload,
  WorkspacePreferences,
} from '@/types'

type WorkspaceState = {
  currentIntent: string
  setCurrentIntent: (intent: string) => void
  structuredIntent: StructuredIntent | null
  intentStatus: IntentProcessingStatus
  originalIntentMessage: string | null
  intentError: string | null
  adaptiveLayout: AdaptiveLayoutConfig
  isAdaptiveMode: boolean
  adaptationExplanation: string | null
  layoutSource: LayoutSource
  personalizationNotes: string[]
  preferences: WorkspacePreferences | null
  preferencesLoading: boolean
  preferencesSaving: boolean
  preferencesError: string | null
  preferencesLoaded: boolean
  activeWorkflow: WorkflowInstance | null
  workflowHistory: WorkflowInstance[]
  workflowDrawerOpen: boolean
  workflowExecuting: boolean
  workflowError: string | null
  pendingConfirmationStepId: string | null
  setIntentLoading: (status?: 'loading' | 'clarifying') => void
  setStructuredIntentResult: (
    originalMessage: string,
    result: StructuredIntent,
  ) => void
  setIntentError: (message: string) => void
  resetIntentState: () => void
  resetWorkspace: () => void
  initializePreferences: (force?: boolean) => Promise<void>
  updateSavedPreferences: (
    payload: UpdatePreferencesPayload,
  ) => Promise<WorkspacePreferences | null>
  togglePinWidget: (widgetId: WidgetId) => Promise<void>
  toggleHideWidget: (widgetId: WidgetId) => Promise<void>
  reorderWidgets: (sourceId: WidgetId, targetId: WidgetId) => Promise<void>
  saveCurrentDashboardLayout: (name?: string) => Promise<void>
  resetAllPersonalization: () => Promise<void>
  submitAdaptationFeedback: (
    payload: SubmitFeedbackPayload,
  ) => Promise<AdaptationFeedbackRecord>
  setWorkflowDrawerOpen: (open: boolean) => void
  setWorkflowExecuting: (executing: boolean) => void
  setWorkflowError: (error: string | null) => void
  setPendingConfirmationStepId: (stepId: string | null) => void
  startActiveWorkflow: () => void
  updateActiveWorkflow: (workflow: WorkflowInstance) => void
  skipActiveWorkflowStep: (stepId: string) => void
  cancelActiveWorkflow: () => void
  restartActiveWorkflow: () => void
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  mobileNavOpen: boolean
  setMobileNavOpen: (open: boolean) => void
  searchQuery: string
  setSearchQuery: (query: string) => void
  theme: 'light' | 'dark'
  setTheme: (theme: 'light' | 'dark') => void
  toggleTheme: () => void
  uiPreferences: UiPreferences
  updateUiPreferences: (partial: Partial<UiPreferences>) => void
  userProfile: {
    fullName: string
    role: string
    email: string
  }
  updateUserProfile: (profile: {
    fullName: string
    role: string
    email: string
  }) => void
}

const PROFILE_STORAGE_KEY = 'morphiq_profile'
const DEFAULT_USER_PROFILE = {
  fullName: 'Dinesh Narayan',
  role: 'Workspace Owner',
  email: 'dinesh@morphiq.app',
}

function getInitialProfile() {
  if (typeof window === 'undefined') return DEFAULT_USER_PROFILE
  try {
    const raw = window.localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return DEFAULT_USER_PROFILE
    const parsed = JSON.parse(raw) as Partial<typeof DEFAULT_USER_PROFILE>
    if (
      typeof parsed.fullName === 'string' &&
      parsed.fullName.trim() &&
      typeof parsed.role === 'string' &&
      parsed.role.trim() &&
      typeof parsed.email === 'string' &&
      parsed.email.trim()
    ) {
      return {
        fullName: parsed.fullName.trim(),
        role: parsed.role.trim(),
        email: parsed.email.trim(),
      }
    }
  } catch {
    // Ignore storage read/parse errors
  }
  return DEFAULT_USER_PROFILE
}

const THEME_STORAGE_KEY = 'morphiq_theme'

function getInitialTheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light'
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'dark' || stored === 'light') {
      return stored
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }
  return 'light'
}

function applyThemeToDocument(theme: 'light' | 'dark') {
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.style.colorScheme = theme
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignore storage write errors
    }
  }
}

const initialTheme = getInitialTheme()
applyThemeToDocument(initialTheme)

const defaultPreferences: UiPreferences = {
  compactMode: false,
  showQuickActions: true,
  defaultLandingPage: '/',
  emailNotifications: true,
  activityAlerts: true,
  weeklyDigest: false,
}

function upsertWorkflowHistory(
  history: WorkflowInstance[],
  workflow: WorkflowInstance,
): WorkflowInstance[] {
  const filtered = history.filter((item) => item.id !== workflow.id)
  return [workflow, ...filtered].slice(0, 10)
}

function computeEffectiveLayout(
  structuredIntent: StructuredIntent | null,
  preferences: WorkspacePreferences | null,
) {
  const base = structuredIntent
    ? generateAdaptiveLayout(structuredIntent)
    : createDefaultLayout()
  return applyPersonalizationToLayout(base, preferences)
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  currentIntent: '',
  setCurrentIntent: (intent) => set({ currentIntent: intent }),
  structuredIntent: null,
  intentStatus: 'idle',
  originalIntentMessage: null,
  intentError: null,
  adaptiveLayout: createDefaultLayout(),
  isAdaptiveMode: false,
  adaptationExplanation: null,
  layoutSource: 'default',
  personalizationNotes: [],
  preferences: null,
  preferencesLoading: false,
  preferencesSaving: false,
  preferencesError: null,
  preferencesLoaded: false,
  activeWorkflow: null,
  workflowHistory: [],
  workflowDrawerOpen: false,
  workflowExecuting: false,
  workflowError: null,
  pendingConfirmationStepId: null,
  setIntentLoading: (status = 'loading') =>
    set({
      intentStatus: status,
      intentError: null,
    }),
  setStructuredIntentResult: (originalMessage, result) => {
    const state = get()
    const baseLayout = generateAdaptiveLayout(result)
    const personalized = applyPersonalizationToLayout(
      baseLayout,
      state.preferences,
    )
    const workflow = generateWorkflowForIntent(result, originalMessage)
    const shouldAutoOpen =
      Boolean(workflow) &&
      Boolean(state.preferences?.autoOpenWorkflowOnIntent)

    set({
      originalIntentMessage: originalMessage,
      structuredIntent: result,
      intentStatus: 'success',
      intentError: null,
      adaptiveLayout: personalized.layout,
      isAdaptiveMode: true,
      adaptationExplanation: personalized.layout.explanation,
      layoutSource: personalized.layoutSource,
      personalizationNotes: personalized.appliedNotes,
      activeWorkflow: workflow,
      workflowHistory: workflow
        ? upsertWorkflowHistory(state.workflowHistory, workflow)
        : state.workflowHistory,
      workflowDrawerOpen: shouldAutoOpen ? true : state.workflowDrawerOpen,
      workflowError: null,
      pendingConfirmationStepId: null,
    })
  },
  setIntentError: (message) =>
    set({
      intentStatus: 'error',
      intentError: message,
    }),
  resetIntentState: () => {
    const state = get()
    const effective = computeEffectiveLayout(null, state.preferences)
    set({
      structuredIntent: null,
      intentStatus: 'idle',
      originalIntentMessage: null,
      intentError: null,
      adaptiveLayout: effective.layout,
      isAdaptiveMode: false,
      adaptationExplanation: null,
      layoutSource: effective.layoutSource,
      personalizationNotes: effective.appliedNotes,
    })
  },
  resetWorkspace: () => {
    const state = get()
    const effective = computeEffectiveLayout(null, state.preferences)
    set({
      currentIntent: '',
      structuredIntent: null,
      intentStatus: 'idle',
      originalIntentMessage: null,
      intentError: null,
      adaptiveLayout: effective.layout,
      isAdaptiveMode: false,
      adaptationExplanation: null,
      layoutSource: effective.layoutSource,
      personalizationNotes: effective.appliedNotes,
    })
  },
  initializePreferences: async (force = false) => {
    const state = get()
    if (!force && (state.preferencesLoaded || state.preferencesLoading)) {
      return
    }
    set({ preferencesLoading: true, preferencesError: null })
    try {
      const prefs = await preferenceService.getPreferences()
      const current = get()
      const effective = computeEffectiveLayout(current.structuredIntent, prefs)
      applyThemeToDocument(prefs.theme)
      set({
        preferences: prefs,
        theme: prefs.theme,
        preferencesLoaded: true,
        preferencesLoading: false,
        preferencesError: null,
        adaptiveLayout: effective.layout,
        layoutSource: effective.layoutSource,
        personalizationNotes: effective.appliedNotes,
        uiPreferences: {
          ...current.uiPreferences,
          compactMode: prefs.compactMode,
          showQuickActions: prefs.showQuickActions,
          defaultLandingPage: prefs.defaultLandingPage,
        },
      })
    } catch (error) {
      set({
        preferencesLoading: false,
        preferencesError: extractApiErrorMessage(
          error,
          'Unable to load saved workspace preferences.',
        ),
      })
    }
  },
  updateSavedPreferences: async (payload) => {
    set({ preferencesSaving: true, preferencesError: null })
    try {
      const updated = await preferenceService.updatePreferences(payload)
      const current = get()
      const effective = computeEffectiveLayout(current.structuredIntent, updated)
      applyThemeToDocument(updated.theme)
      set({
        preferences: updated,
        theme: updated.theme,
        preferencesLoaded: true,
        preferencesSaving: false,
        preferencesError: null,
        adaptiveLayout: effective.layout,
        layoutSource: effective.layoutSource,
        personalizationNotes: effective.appliedNotes,
        uiPreferences: {
          ...current.uiPreferences,
          compactMode: updated.compactMode,
          showQuickActions: updated.showQuickActions,
          defaultLandingPage: updated.defaultLandingPage,
        },
      })
      return updated
    } catch (error) {
      set({
        preferencesSaving: false,
        preferencesError: extractApiErrorMessage(
          error,
          'Failed to save workspace preferences.',
        ),
      })
      return null
    }
  },
  togglePinWidget: async (widgetId) => {
    const state = get()
    const currentPinned = new Set(state.preferences?.pinnedWidgets ?? [])
    const currentHidden = new Set(state.preferences?.hiddenWidgets ?? [])
    if (currentPinned.has(widgetId)) {
      currentPinned.delete(widgetId)
    } else {
      currentPinned.add(widgetId)
      currentHidden.delete(widgetId)
    }
    await get().updateSavedPreferences({
      pinnedWidgets: Array.from(currentPinned),
      hiddenWidgets: Array.from(currentHidden),
    })
  },
  toggleHideWidget: async (widgetId) => {
    const state = get()
    const currentPinned = new Set(state.preferences?.pinnedWidgets ?? [])
    const currentHidden = new Set(state.preferences?.hiddenWidgets ?? [])
    if (currentHidden.has(widgetId)) {
      currentHidden.delete(widgetId)
    } else {
      currentHidden.add(widgetId)
      currentPinned.delete(widgetId)
    }
    await get().updateSavedPreferences({
      pinnedWidgets: Array.from(currentPinned),
      hiddenWidgets: Array.from(currentHidden),
    })
  },
  reorderWidgets: async (sourceId, targetId) => {
    if (sourceId === targetId) return
    const state = get()
    const currentOrder = state.adaptiveLayout.widgets
      .filter((w) => w.visible || (state.preferences?.hiddenWidgets ?? []).includes(w.id))
      .map((w) => w.id)

    const fallbackOrder: WidgetId[] = [
      'kpi_summary',
      'revenue_chart',
      'transaction_chart',
      'customer_chart',
      'recent_activity',
      'quick_actions',
    ]
    const baseList = currentOrder.length > 0 ? [...currentOrder] : [...fallbackOrder]
    if (!baseList.includes(sourceId)) baseList.push(sourceId)
    if (!baseList.includes(targetId)) baseList.push(targetId)

    const fromIndex = baseList.indexOf(sourceId)
    const toIndex = baseList.indexOf(targetId)
    if (fromIndex === -1 || toIndex === -1) return

    const [moved] = baseList.splice(fromIndex, 1)
    baseList.splice(toIndex, 0, moved)

    if (state.preferences) {
      const optimisticPrefs = {
        ...state.preferences,
        preferredWidgets: baseList,
      }
      const effective = computeEffectiveLayout(
        state.structuredIntent,
        optimisticPrefs,
      )
      set({
        preferences: optimisticPrefs,
        adaptiveLayout: effective.layout,
        layoutSource: effective.layoutSource,
        personalizationNotes: effective.appliedNotes,
      })
    }

    await get().updateSavedPreferences({
      preferredWidgets: baseList,
    })
  },
  saveCurrentDashboardLayout: async (name) => {
    const state = get()
    set({ preferencesSaving: true, preferencesError: null })
    try {
      const visibleOrder = state.adaptiveLayout.widgets
        .filter((w) => w.visible)
        .map((w) => w.id)
      const allOrder =
        visibleOrder.length > 0 ? visibleOrder : ['kpi_summary']
      const pattern: PreferredLayoutPattern =
        state.adaptiveLayout.layoutPattern === 'fallback'
          ? 'standard'
          : state.adaptiveLayout.layoutPattern

      const updated = await preferenceService.saveDashboardConfig({
        name: name ?? 'Saved MORPHIQ Layout',
        layoutPattern: pattern,
        widgetOrder: allOrder,
        pinnedWidgets: state.preferences?.pinnedWidgets ?? [],
        hiddenWidgets: state.preferences?.hiddenWidgets ?? [],
      })
      const effective = computeEffectiveLayout(state.structuredIntent, updated)
      set({
        preferences: updated,
        preferencesSaving: false,
        adaptiveLayout: effective.layout,
        layoutSource: effective.layoutSource,
        personalizationNotes: effective.appliedNotes,
      })
    } catch (error) {
      set({
        preferencesSaving: false,
        preferencesError: extractApiErrorMessage(
          error,
          'Unable to save dashboard layout.',
        ),
      })
      throw error
    }
  },
  resetAllPersonalization: async () => {
    set({ preferencesSaving: true, preferencesError: null })
    try {
      const reset = await preferenceService.resetPreferences()
      const current = get()
      const effective = computeEffectiveLayout(current.structuredIntent, reset)
      applyThemeToDocument(reset.theme)
      set({
        preferences: reset,
        theme: reset.theme,
        preferencesLoaded: true,
        preferencesSaving: false,
        preferencesError: null,
        adaptiveLayout: effective.layout,
        layoutSource: effective.layoutSource,
        personalizationNotes: effective.appliedNotes,
        uiPreferences: {
          ...current.uiPreferences,
          compactMode: reset.compactMode,
          showQuickActions: reset.showQuickActions,
          defaultLandingPage: reset.defaultLandingPage,
        },
      })
    } catch (error) {
      set({
        preferencesSaving: false,
        preferencesError: extractApiErrorMessage(
          error,
          'Unable to reset personalization.',
        ),
      })
      throw error
    }
  },
  submitAdaptationFeedback: async (payload) => {
    const record = await preferenceService.submitFeedback(payload)
    set((state) => ({
      preferences: state.preferences
        ? {
            ...state.preferences,
            recentFeedbackCount: state.preferences.recentFeedbackCount + 1,
          }
        : null,
    }))
    return record
  },
  setWorkflowDrawerOpen: (open) => set({ workflowDrawerOpen: open }),
  setWorkflowExecuting: (executing) => set({ workflowExecuting: executing }),
  setWorkflowError: (error) => set({ workflowError: error }),
  setPendingConfirmationStepId: (stepId) =>
    set({ pendingConfirmationStepId: stepId }),
  startActiveWorkflow: () =>
    set((state) => {
      if (!state.activeWorkflow) return state
      const started = startWorkflow(state.activeWorkflow)
      return {
        activeWorkflow: started,
        workflowHistory: upsertWorkflowHistory(state.workflowHistory, started),
        workflowError: null,
        pendingConfirmationStepId: null,
      }
    }),
  updateActiveWorkflow: (workflow) =>
    set((state) => ({
      activeWorkflow: workflow,
      workflowHistory: upsertWorkflowHistory(state.workflowHistory, workflow),
    })),
  skipActiveWorkflowStep: (stepId) =>
    set((state) => {
      if (!state.activeWorkflow) return state
      const updated = skipStep(state.activeWorkflow, stepId)
      return {
        activeWorkflow: updated,
        workflowHistory: upsertWorkflowHistory(state.workflowHistory, updated),
        workflowError: null,
        pendingConfirmationStepId: null,
      }
    }),
  cancelActiveWorkflow: () =>
    set((state) => {
      if (!state.activeWorkflow) return state
      const cancelled = cancelWorkflow(state.activeWorkflow)
      return {
        activeWorkflow: cancelled,
        workflowHistory: upsertWorkflowHistory(state.workflowHistory, cancelled),
        workflowExecuting: false,
        pendingConfirmationStepId: null,
      }
    }),
  restartActiveWorkflow: () =>
    set((state) => {
      if (!state.activeWorkflow) return state
      const restarted = restartWorkflow(state.activeWorkflow)
      return {
        activeWorkflow: restarted,
        workflowHistory: upsertWorkflowHistory(state.workflowHistory, restarted),
        workflowError: null,
        workflowExecuting: false,
        pendingConfirmationStepId: null,
      }
    }),
  sidebarCollapsed: false,
  toggleSidebar: () =>
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  mobileNavOpen: false,
  setMobileNavOpen: (open) => set({ mobileNavOpen: open }),
  searchQuery: '',
  setSearchQuery: (query) => set({ searchQuery: query }),
  theme: initialTheme,
  setTheme: (theme) => {
    applyThemeToDocument(theme)
    set({ theme })
    void get().updateSavedPreferences({ theme })
  },
  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark'
    applyThemeToDocument(nextTheme)
    set({ theme: nextTheme })
    void get().updateSavedPreferences({ theme: nextTheme })
  },
  uiPreferences: defaultPreferences,
  updateUiPreferences: (partial) =>
    set((state) => ({
      uiPreferences: { ...state.uiPreferences, ...partial },
    })),
  userProfile: getInitialProfile(),
  updateUserProfile: (profile) => {
    const cleaned = {
      fullName: profile.fullName.trim() || DEFAULT_USER_PROFILE.fullName,
      role: profile.role.trim() || DEFAULT_USER_PROFILE.role,
      email: profile.email.trim() || DEFAULT_USER_PROFILE.email,
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(cleaned))
      } catch {
        // Ignore storage write errors
      }
    }
    set({ userProfile: cleaned })
  },
}))
