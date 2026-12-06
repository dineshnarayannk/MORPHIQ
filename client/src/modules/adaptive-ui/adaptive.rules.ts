import { WIDGET_REGISTRY, getRegisteredWidgets } from './adaptive.registry'
import type {
  AdaptiveLayoutPattern,
  AdaptiveWidgetConfig,
  NormalizedStructuredIntent,
  WidgetId,
  WidgetPriority,
  WidgetQueryHints,
  WidgetSpan,
} from './adaptive.types'

interface RuleScoreResult {
  score: number
  visible: boolean
  priority: WidgetPriority
  span: WidgetSpan
  reason: string
}

const DEFAULT_WIDGET_ORDER: WidgetId[] = [
  'kpi_summary',
  'revenue_chart',
  'transaction_chart',
  'customer_chart',
  'recent_activity',
  'quick_actions',
  'customer_table',
  'transaction_table',
  'employee_table',
  'report_summary',
]

export function buildDefaultWidgetConfigs(): AdaptiveWidgetConfig[] {
  return DEFAULT_WIDGET_ORDER.map((id, index) => {
    const def = WIDGET_REGISTRY[id]
    return {
      id,
      title: def.title,
      visible: def.defaultVisible,
      order: index + 1,
      priority: index === 0 ? 'primary' : index < 4 ? 'secondary' : 'supporting',
      score: def.basePriority,
      span: def.defaultSpan,
      reason: 'Standard overview layout',
      queryHints: {
        metric: null,
        filters: {},
        groupBy: [],
        sortField: null,
        sortDirection: null,
        limit: null,
        visualization: null,
      },
    }
  })
}

export function resolveLayoutPattern(
  intent: NormalizedStructuredIntent,
): AdaptiveLayoutPattern {
  if (
    intent.intent === 'unsupported_request' ||
    intent.intent === 'general_question'
  ) {
    return 'fallback'
  }
  if (intent.intent === 'data_comparison' || intent.action === 'compare') {
    return 'comparison'
  }
  if (
    intent.action === 'rank' ||
    intent.action === 'list' ||
    intent.action === 'filter' ||
    intent.action === 'search' ||
    intent.visualization === 'table'
  ) {
    return 'entity_explorer'
  }
  if (intent.intent === 'business_overview') {
    return 'standard'
  }
  return 'analytical_focus'
}

function buildQueryHints(
  widgetId: WidgetId,
  intent: NormalizedStructuredIntent,
): WidgetQueryHints {
  const baseHints: WidgetQueryHints = {
    metric: intent.metric,
    filters: { ...intent.filters },
    groupBy: [...intent.groupBy],
    sortField: intent.sort.field,
    sortDirection: intent.sort.direction,
    limit: intent.limit,
    visualization: intent.visualization,
  }

  if (widgetId === 'customer_table' && !baseHints.sortField && intent.action === 'rank') {
    baseHints.sortField = 'totalSpent'
    baseHints.sortDirection = 'desc'
  }

  if (widgetId === 'transaction_table' && !baseHints.sortField) {
    baseHints.sortField =
      intent.metric === 'amount' || intent.metric === 'revenue'
        ? 'amount'
        : 'transactionDate'
    baseHints.sortDirection = intent.sort.direction ?? 'desc'
  }

  if (widgetId === 'employee_table' && !baseHints.sortField) {
    baseHints.sortField =
      intent.metric === 'salary' ? 'salary' : 'performanceRating'
    baseHints.sortDirection = intent.sort.direction ?? 'desc'
  }

  return baseHints
}

function scoreWidgetForIntent(
  widgetId: WidgetId,
  intent: NormalizedStructuredIntent,
): RuleScoreResult {
  const def = WIDGET_REGISTRY[widgetId]
  let score = 0
  let span: WidgetSpan = def.defaultSpan
  const reasons: string[] = []

  // Intent support match
  if (def.supportedIntents.includes(intent.intent)) {
    score += 40
    reasons.push(`Matches ${intent.intent.replace('_', ' ')}`)
  }

  // Entity match
  if (def.entity === intent.entity && intent.entity !== 'none') {
    score += 35
    reasons.push(`Targets ${intent.entity}`)
  } else if (def.entity === 'all') {
    score += 18
  }

  // RequiredData boost
  if (
    def.dataSource !== 'dashboard' &&
    def.dataSource !== 'none' &&
    intent.requiredData.includes(def.dataSource)
  ) {
    score += 20
    reasons.push(`Uses ${def.dataSource} data`)
  }

  // Visualization match
  if (
    intent.visualization &&
    intent.visualization !== 'none' &&
    def.supportedVisualizations.includes(intent.visualization)
  ) {
    score += 22
    reasons.push(`Supports ${intent.visualization.replace('_', ' ')}`)
  }

  // Intent-specific rules and responsive span adjustments
  if (intent.intent === 'customer_analysis' || intent.entity === 'customers') {
    if (widgetId === 'customer_table') {
      score += 45
      span = intent.visualization === 'pie_chart' ? 'two_thirds' : 'full'
    }
    if (widgetId === 'customer_chart') {
      score += 30
      span = 'half'
    }
    if (widgetId === 'kpi_summary') {
      score += 25
      span = 'full'
    }
    if (widgetId === 'transaction_chart' || widgetId === 'revenue_chart') {
      score -= 10
    }
  }

  if (intent.intent === 'revenue_analysis') {
    if (widgetId === 'revenue_chart') {
      score += 50
      span = 'two_thirds'
    }
    if (widgetId === 'kpi_summary') {
      score += 45
      span = 'full'
    }
    if (widgetId === 'transaction_chart') {
      score += 25
      span = 'third'
    }
    if (widgetId === 'transaction_table') {
      score += intent.requiredData.includes('transactions') ? 22 : 10
      span = 'full'
    }
  }

  if (intent.intent === 'transaction_analysis' || intent.entity === 'transactions') {
    if (intent.intent !== 'revenue_analysis') {
      if (widgetId === 'transaction_table') {
        score += 50
        span = 'full'
      }
      if (widgetId === 'transaction_chart') {
        score += 38
        span = 'half'
      }
      if (widgetId === 'revenue_chart') {
        score += 18
        span = 'half'
      }
      if (widgetId === 'kpi_summary') {
        score += 25
        span = 'full'
      }
    }
  }

  if (intent.intent === 'employee_analysis' || intent.entity === 'employees') {
    if (widgetId === 'employee_table') {
      score += 65
      span = 'full'
    }
    if (widgetId === 'kpi_summary') {
      score += 35
      span = 'full'
    }
  }

  if (intent.intent === 'report_generation' || intent.entity === 'reports') {
    if (widgetId === 'report_summary') {
      score += 65
      span = 'two_thirds'
    }
    if (widgetId === 'recent_activity') {
      score += 25
      span = 'third'
    }
    if (widgetId === 'kpi_summary') {
      score += 22
      span = 'full'
    }
  }

  if (intent.intent === 'trend_analysis') {
    if (widgetId === 'revenue_chart') {
      score += 50
      span = 'two_thirds'
    }
    if (widgetId === 'transaction_chart') {
      score += 38
      span = 'third'
    }
    if (widgetId === 'kpi_summary') {
      score += 25
      span = 'full'
    }
  }

  if (intent.intent === 'data_comparison' || intent.action === 'compare') {
    if (
      widgetId === 'revenue_chart' ||
      widgetId === 'transaction_chart' ||
      widgetId === 'customer_chart'
    ) {
      score += 32
      span = 'half'
    }
    if (
      (intent.entity === 'customers' || intent.requiredData.includes('customers')) &&
      widgetId === 'customer_table'
    ) {
      score += 30
      span = 'full'
    }
    if (
      (intent.entity === 'employees' || intent.requiredData.includes('employees')) &&
      widgetId === 'employee_table'
    ) {
      score += 30
      span = 'full'
    }
    if (widgetId === 'kpi_summary') {
      score += 28
      span = 'full'
    }
  }

  // Action modifiers (rank / list / filter / search boost tabular widgets)
  if (
    (intent.action === 'rank' ||
      intent.action === 'list' ||
      intent.action === 'filter' ||
      intent.action === 'search') &&
    (widgetId === 'customer_table' ||
      widgetId === 'transaction_table' ||
      widgetId === 'employee_table') &&
    def.entity === intent.entity
  ) {
    score += 25
    span = 'full'
  }

  // Grouping by department boosts employee_table
  if (
    intent.groupBy.some((g) => g.toLowerCase() === 'department') &&
    widgetId === 'employee_table'
  ) {
    score += 20
    reasons.push('Supports department grouping')
  }

  // Grouping by month boosts revenue_chart
  if (
    intent.groupBy.some((g) => g.toLowerCase() === 'month') &&
    widgetId === 'revenue_chart'
  ) {
    score += 20
    reasons.push('Supports monthly trend grouping')
  }

  // Determine visibility and priority
  const visible = score >= 55
  let priority: WidgetPriority = 'supporting'
  if (score >= 95) {
    priority = 'primary'
  } else if (score >= 70) {
    priority = 'secondary'
  }

  return {
    score,
    visible,
    priority,
    span,
    reason: reasons[0] ?? def.description,
  }
}

export function applyIntentRules(
  intent: NormalizedStructuredIntent,
): AdaptiveWidgetConfig[] {
  if (intent.intent === 'business_overview') {
    return buildDefaultWidgetConfigs().map((widget) => ({
      ...widget,
      reason: 'Executive business overview layout',
      queryHints: buildQueryHints(widget.id, intent),
    }))
  }

  const widgets = getRegisteredWidgets()
  const scored: AdaptiveWidgetConfig[] = widgets.map((def) => {
    const result = scoreWidgetForIntent(def.id, intent)
    return {
      id: def.id,
      title: def.title,
      visible: result.visible,
      order: 0,
      priority: result.priority,
      score: result.score,
      span: result.span,
      reason: result.reason,
      queryHints: buildQueryHints(def.id, intent),
    }
  })

  // Sort deterministically: visible first, highest score, then basePriority, then ID
  scored.sort((a, b) => {
    if (a.visible !== b.visible) return a.visible ? -1 : 1
    if (b.score !== a.score) return b.score - a.score
    const prioDiff =
      WIDGET_REGISTRY[b.id].basePriority - WIDGET_REGISTRY[a.id].basePriority
    if (prioDiff !== 0) return prioDiff
    return a.id.localeCompare(b.id)
  })

  // Ensure KPI summary or top primary widget is promoted cleanly, and limit visible adaptive widgets to focused set (<= 5)
  let visibleCount = 0
  return scored.map((widget, index) => {
    let visible = widget.visible
    if (visible) {
      visibleCount += 1
      if (visibleCount > 5) {
        visible = false
      }
    }
    return {
      ...widget,
      visible,
      order: index + 1,
    }
  })
}
