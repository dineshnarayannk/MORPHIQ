import type { WorkspacePreferences } from '../../types'
import { isRegisteredWidgetId, WIDGET_REGISTRY } from './adaptive.registry'
import type { AdaptiveLayoutConfig, AdaptiveWidgetConfig } from './adaptive.types'
import { validateAdaptiveLayout } from './adaptive.utils'

export type LayoutSource = 'default' | 'intent' | 'personalized'

export interface PersonalizedLayoutResult {
  layout: AdaptiveLayoutConfig
  layoutSource: LayoutSource
  appliedNotes: string[]
}

export function applyPersonalizationToLayout(
  baseLayout: AdaptiveLayoutConfig,
  preferences: WorkspacePreferences | null | undefined,
): PersonalizedLayoutResult {
  const validatedBase = validateAdaptiveLayout(baseLayout)
  if (!preferences) {
    return {
      layout: validatedBase,
      layoutSource: validatedBase.mode === 'adaptive' ? 'intent' : 'default',
      appliedNotes: [],
    }
  }

  const pinnedSet = new Set(
    preferences.pinnedWidgets.filter((id) => isRegisteredWidgetId(id)),
  )
  const hiddenSet = new Set(
    preferences.hiddenWidgets.filter(
      (id) => isRegisteredWidgetId(id) && !pinnedSet.has(id),
    ),
  )

  const preferredOrderMap = new Map<string, number>()
  preferences.preferredWidgets.forEach((id, idx) => {
    if (isRegisteredWidgetId(id)) {
      preferredOrderMap.set(id, idx)
    }
  })

  const hasSavedDashboardOrder =
    Boolean(preferences.savedDashboard) &&
    preferences.savedDashboard!.widgetOrder.length > 0

  const defaultVisibleOrder = validatedBase.widgets
    .filter((widget) => widget.visible)
    .map((widget) => widget.id)
  const preferredVisibleIds = preferences.preferredWidgets.filter((id) =>
    isRegisteredWidgetId(id),
  )
  const hasCustomWidgetOrder =
    preferredVisibleIds.length > 0 &&
    preferredVisibleIds.some((id, idx) => defaultVisibleOrder[idx] !== id)

  const appliedNotes: string[] = []

  // Default dashboard mode: apply saved widget order, pinned, and hidden widgets
  if (validatedBase.mode === 'default') {
    const adjusted: AdaptiveWidgetConfig[] = validatedBase.widgets.map(
      (widget) => {
        const isPinned = pinnedSet.has(widget.id)
        const isHidden = hiddenSet.has(widget.id)

        if (isPinned) {
          return {
            ...widget,
            visible: true,
            priority: 'primary',
            reason: 'Pinned by workspace preference',
          }
        }
        if (isHidden) {
          return {
            ...widget,
            visible: false,
            reason: 'Hidden by workspace preference',
          }
        }
        if (
          hasSavedDashboardOrder &&
          preferredOrderMap.has(widget.id) &&
          !widget.visible
        ) {
          return {
            ...widget,
            visible: true,
            priority: 'secondary',
            reason: 'Restored from saved dashboard layout',
          }
        }
        return widget
      },
    )

    if (hasSavedDashboardOrder || hasCustomWidgetOrder || pinnedSet.size > 0) {
      adjusted.sort((a, b) => {
        const aPinned = pinnedSet.has(a.id)
        const bPinned = pinnedSet.has(b.id)
        if (aPinned !== bPinned) return aPinned ? -1 : 1

        if (hasSavedDashboardOrder || hasCustomWidgetOrder) {
          const aPref = preferredOrderMap.get(a.id) ?? 999
          const bPref = preferredOrderMap.get(b.id) ?? 999
          if (aPref !== bPref) return aPref - bPref
        }
        return a.order - b.order
      })
    }

    if (pinnedSet.size > 0) {
      appliedNotes.push(`${pinnedSet.size} pinned widget(s) prioritized`)
    }
    if (hiddenSet.size > 0) {
      appliedNotes.push(`${hiddenSet.size} hidden widget(s) suppressed`)
    }
    if (hasSavedDashboardOrder) {
      appliedNotes.push('Saved dashboard arrangement restored')
    } else if (hasCustomWidgetOrder) {
      appliedNotes.push('Custom widget order applied')
    }

    const personalized = validateAdaptiveLayout({
      ...validatedBase,
      widgets: adjusted.map((w, idx) => ({ ...w, order: idx + 1 })),
    })

    return {
      layout: personalized,
      layoutSource: appliedNotes.length > 0 ? 'personalized' : 'default',
      appliedNotes,
    }
  }

  // Adaptive intent mode: explicit intent ALWAYS wins over saved preferences
  const activeEntity = validatedBase.activeIntent?.entity
  const adjustedAdaptive: AdaptiveWidgetConfig[] = validatedBase.widgets.map(
    (widget) => {
      const def = WIDGET_REGISTRY[widget.id]
      const isPrimaryIntentWidget =
        widget.priority === 'primary' ||
        (activeEntity && activeEntity !== 'none' && def.entity === activeEntity)

      if (isPrimaryIntentWidget) {
        // Never allow saved preferences to hide or demote primary intent widgets
        return widget
      }

      if (pinnedSet.has(widget.id)) {
        appliedNotes.push(`Kept pinned widget "${widget.title}" visible`)
        return {
          ...widget,
          visible: true,
          priority: widget.visible ? widget.priority : 'secondary',
          reason: widget.visible
            ? `${widget.reason} • Pinned`
            : 'Pinned by workspace preference',
        }
      }

      if (hiddenSet.has(widget.id) && widget.visible) {
        appliedNotes.push(`Hid "${widget.title}" per saved preference`)
        return {
          ...widget,
          visible: false,
        }
      }

      return widget
    },
  )

  // Keep primary intent widgets first; pinned secondary widgets stay below primary intent widgets
  adjustedAdaptive.sort((a, b) => {
    const prioRank = { primary: 0, secondary: 1, supporting: 2 }
    if (a.visible !== b.visible) return a.visible ? -1 : 1
    if (prioRank[a.priority] !== prioRank[b.priority]) {
      return prioRank[a.priority] - prioRank[b.priority]
    }
    return a.order - b.order
  })

  const finalLayout = validateAdaptiveLayout({
    ...validatedBase,
    widgets: adjustedAdaptive.map((w, idx) => ({ ...w, order: idx + 1 })),
  })

  const uniqueNotes = Array.from(new Set(appliedNotes))
  return {
    layout: finalLayout,
    layoutSource: uniqueNotes.length > 0 ? 'personalized' : 'intent',
    appliedNotes: uniqueNotes,
  }
}
