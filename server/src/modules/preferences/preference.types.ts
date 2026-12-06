export const REGISTERED_WIDGET_IDS = [
  'kpi_summary',
  'revenue_chart',
  'transaction_chart',
  'customer_chart',
  'customer_table',
  'transaction_table',
  'employee_table',
  'report_summary',
  'recent_activity',
  'quick_actions',
] as const

export type RegisteredWidgetId = (typeof REGISTERED_WIDGET_IDS)[number]

export const REGISTERED_WORKFLOW_TEMPLATES = [
  'customer_ranked_review',
  'pending_transaction_review',
  'revenue_analysis_walkthrough',
  'employee_department_review',
  'report_generation_flow',
  'business_overview_tour',
  'fallback_guidance',
] as const

export type RegisteredWorkflowTemplateId =
  (typeof REGISTERED_WORKFLOW_TEMPLATES)[number]

export type PreferredLayoutPattern =
  | 'standard'
  | 'analytical_focus'
  | 'entity_explorer'
  | 'comparison'

export type PreferredDateRange = 'Last 6 Months' | 'Q4 Focus' | 'current_month'
export type PreferredCustomerSort = 'createdAt' | 'totalSpent' | 'name' | 'company'
export type PreferredTransactionStatus =
  | 'All'
  | 'Completed'
  | 'Pending'
  | 'Failed'
  | 'Refunded'
export type PreferredEmployeeDepartment =
  | 'All'
  | 'Engineering'
  | 'Sales'
  | 'Operations'
  | 'Finance'
  | 'Customer Success'
  | 'Human Resources'
export type WorkflowDisplayMode = 'drawer' | 'compact'

export interface SavedDashboardConfig {
  id: string
  workspaceId: string
  name: string
  layoutPattern: PreferredLayoutPattern
  widgetOrder: RegisteredWidgetId[]
  pinnedWidgets: RegisteredWidgetId[]
  hiddenWidgets: RegisteredWidgetId[]
  updatedAt: string
}

export interface AdaptationFeedbackRecord {
  id: string
  workspaceId: string
  targetType: 'adaptive_layout' | 'workflow'
  intentType: string
  rating: 'helpful' | 'not_helpful'
  layoutPattern?: PreferredLayoutPattern | null
  workflowTemplateId?: RegisteredWorkflowTemplateId | null
  affectedWidgetId?: RegisteredWidgetId | null
  comment?: string | null
  createdAt: string
}

export interface WorkspacePreferences {
  workspaceId: string
  preferredLayout: PreferredLayoutPattern
  preferredWidgets: RegisteredWidgetId[]
  pinnedWidgets: RegisteredWidgetId[]
  hiddenWidgets: RegisteredWidgetId[]
  preferredDateRange: PreferredDateRange
  preferredCustomerSort: PreferredCustomerSort
  preferredTransactionStatus: PreferredTransactionStatus
  preferredEmployeeDepartment: PreferredEmployeeDepartment
  compactMode: boolean
  showQuickActions: boolean
  defaultLandingPage: '/' | '/workspaces' | '/analytics'
  theme: 'light' | 'dark'
  workflowDisplayMode: WorkflowDisplayMode
  favoriteWorkflowTemplates: RegisteredWorkflowTemplateId[]
  autoOpenWorkflowOnIntent: boolean
  savedDashboard: SavedDashboardConfig | null
  recentFeedbackCount: number
  updatedAt: string
}

export interface UpdatePreferencesInput {
  preferredLayout?: PreferredLayoutPattern
  preferredWidgets?: RegisteredWidgetId[]
  pinnedWidgets?: RegisteredWidgetId[]
  hiddenWidgets?: RegisteredWidgetId[]
  preferredDateRange?: PreferredDateRange
  preferredCustomerSort?: PreferredCustomerSort
  preferredTransactionStatus?: PreferredTransactionStatus
  preferredEmployeeDepartment?: PreferredEmployeeDepartment
  compactMode?: boolean
  showQuickActions?: boolean
  defaultLandingPage?: '/' | '/workspaces' | '/analytics'
  theme?: 'light' | 'dark'
  workflowDisplayMode?: WorkflowDisplayMode
  favoriteWorkflowTemplates?: RegisteredWorkflowTemplateId[]
  autoOpenWorkflowOnIntent?: boolean
}

export interface SaveDashboardConfigInput {
  name?: string
  layoutPattern: PreferredLayoutPattern
  widgetOrder: RegisteredWidgetId[]
  pinnedWidgets: RegisteredWidgetId[]
  hiddenWidgets: RegisteredWidgetId[]
}

export interface SaveWorkflowPreferenceInput {
  workflowDisplayMode?: WorkflowDisplayMode
  favoriteWorkflowTemplates?: RegisteredWorkflowTemplateId[]
  autoOpenWorkflowOnIntent?: boolean
  preferredWorkflowTemplate?: RegisteredWorkflowTemplateId
}

export interface SubmitFeedbackInput {
  targetType: 'adaptive_layout' | 'workflow'
  intentType: string
  rating: 'helpful' | 'not_helpful'
  layoutPattern?: PreferredLayoutPattern
  workflowTemplateId?: RegisteredWorkflowTemplateId
  affectedWidgetId?: RegisteredWidgetId
  comment?: string
}

export const DEFAULT_WORKSPACE_ID = 'default-workspace'

export const DEFAULT_PREFERRED_WIDGETS: RegisteredWidgetId[] = [
  'kpi_summary',
  'revenue_chart',
  'transaction_chart',
  'customer_chart',
  'recent_activity',
  'quick_actions',
]

export function buildDefaultWorkspacePreferences(
  workspaceId: string = DEFAULT_WORKSPACE_ID,
): WorkspacePreferences {
  return {
    workspaceId,
    preferredLayout: 'standard',
    preferredWidgets: [...DEFAULT_PREFERRED_WIDGETS],
    pinnedWidgets: [],
    hiddenWidgets: [],
    preferredDateRange: 'Last 6 Months',
    preferredCustomerSort: 'createdAt',
    preferredTransactionStatus: 'All',
    preferredEmployeeDepartment: 'All',
    compactMode: false,
    showQuickActions: true,
    defaultLandingPage: '/',
    theme: 'light',
    workflowDisplayMode: 'drawer',
    favoriteWorkflowTemplates: [],
    autoOpenWorkflowOnIntent: false,
    savedDashboard: null,
    recentFeedbackCount: 0,
    updatedAt: new Date().toISOString(),
  }
}
