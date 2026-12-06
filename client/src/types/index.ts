import type { LucideIcon } from 'lucide-react'

export type NavItemId =
  | 'overview'
  | 'workspaces'
  | 'analytics'
  | 'customers'
  | 'transactions'
  | 'employees'
  | 'reports'
  | 'history'
  | 'settings'

export interface NavItem {
  id: NavItemId
  label: string
  path: string
  icon: LucideIcon
  description: string
}

export type SortOrder = 'asc' | 'desc'

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface ApiResponse<T> {
  success: boolean
  data: T
  pagination?: PaginationMeta
  message?: string
}

export interface KpiMetric {
  id: string
  label: string
  value: string
  change: string
  trend: 'up' | 'down' | 'neutral'
  periodLabel: string
  icon: LucideIcon
}

export interface MonthlyRevenuePoint {
  month: string
  revenue: number
  target: number
  transactionCount: number
}

export interface TransactionActivityPoint {
  label: string
  completed: number
  pending: number
  failed: number
  refunded: number
  volume: number
}

export interface CustomerDistributionPoint {
  segment: 'Enterprise' | 'Business' | 'Individual'
  count: number
  percentage: number
  revenue: number
}

export interface ActivityItem {
  id: string
  type: 'customer' | 'transaction' | 'employee' | 'report'
  title: string
  description: string
  timestamp: string
}

export interface DashboardSummary {
  totalRevenue: number
  totalCustomers: number
  totalTransactions: number
  activeEmployees: number
  revenueGrowth: number
  customerGrowth: number
  transactionGrowth: number
  employeeGrowth: number
  recentActivity: ActivityItem[]
}

export interface QuickActionItem {
  id: string
  title: string
  description: string
  path: string
  icon: LucideIcon
}

export interface WorkspaceItem {
  id: string
  name: string
  category: string
  description: string
  status: 'Active' | 'Draft' | 'Archived'
  membersCount: number
  lastUpdated: string
  accentColor: string
}

export type CustomerSegment = 'Enterprise' | 'Business' | 'Individual'
export type CustomerStatus = 'Active' | 'Inactive'

export interface CustomerRecord {
  id: string
  name: string
  email: string
  phone: string
  company: string
  location: string
  customerSegment: CustomerSegment
  status: CustomerStatus
  totalSpent: number
  createdAt: string
}

export interface CustomerPayload {
  name: string
  email: string
  phone: string
  company: string
  location: string
  customerSegment: CustomerSegment
  status?: CustomerStatus
}

export interface CustomerQueryParams {
  page?: number
  limit?: number
  search?: string
  status?: CustomerStatus | ''
  customerSegment?: CustomerSegment | ''
  sortBy?: 'name' | 'company' | 'totalSpent' | 'createdAt'
  sortOrder?: SortOrder
}

export type PaymentMethod = 'UPI' | 'Card' | 'Bank Transfer' | 'NetBanking'
export type TransactionStatus = 'Completed' | 'Pending' | 'Failed' | 'Refunded'

export interface TransactionRecord {
  id: string
  transactionNumber: string
  customerId: string
  customerName: string
  amount: number
  paymentMethod: PaymentMethod
  category: string
  status: TransactionStatus
  transactionDate: string
  description: string
}

export interface CreateTransactionPayload {
  customerId: string
  amount: number
  paymentMethod: PaymentMethod
  category: string
  status?: 'Completed' | 'Pending'
  transactionDate?: string
  description: string
}

export interface UpdateTransactionPayload {
  status?: TransactionStatus
  description?: string
}

export interface TransactionQueryParams {
  page?: number
  limit?: number
  search?: string
  status?: TransactionStatus | ''
  paymentMethod?: PaymentMethod | ''
  category?: string
  startDate?: string
  endDate?: string
  sortBy?: 'transactionDate' | 'amount' | 'transactionNumber' | 'customerName'
  sortOrder?: SortOrder
}

export type EmployeeDepartment =
  | 'Engineering'
  | 'Sales'
  | 'Operations'
  | 'Finance'
  | 'Customer Success'
  | 'Human Resources'

export type EmployeeStatus = 'Active' | 'On Leave' | 'Inactive'

export interface EmployeeRecord {
  id: string
  employeeCode: string
  name: string
  email: string
  department: EmployeeDepartment
  designation: string
  salary: number
  joiningDate: string
  status: EmployeeStatus
  performanceRating: number
}

export interface EmployeePayload {
  employeeCode?: string
  name: string
  email: string
  department: EmployeeDepartment
  designation: string
  salary: number
  joiningDate: string
  status?: EmployeeStatus
  performanceRating: number
}

export interface EmployeeQueryParams {
  page?: number
  limit?: number
  search?: string
  department?: EmployeeDepartment | ''
  status?: EmployeeStatus | ''
  sortBy?: 'name' | 'employeeCode' | 'salary' | 'joiningDate' | 'performanceRating'
  sortOrder?: SortOrder
}

export type ReportCategory = 'Financial' | 'Customer' | 'Operations' | 'Workforce'
export type ReportStatus = 'Ready' | 'Archived'
export type ReportFormat = 'PDF' | 'CSV' | 'XLSX'

export interface ReportItem {
  id: string
  title: string
  description: string
  category: ReportCategory
  generatedAt: string
  generatedBy: string
  status: ReportStatus
  format: ReportFormat
  metricsSnapshot?: {
    totalRevenue: number
    totalCustomers: number
    totalTransactions: number
    activeEmployees: number
  }
}

export interface CreateReportPayload {
  title?: string
  description?: string
  category: ReportCategory
  generatedBy?: string
  format: ReportFormat
}

export interface ReportQueryParams {
  page?: number
  limit?: number
  category?: ReportCategory | ''
  status?: ReportStatus | ''
  search?: string
  sortOrder?: SortOrder
}

export interface HistoryEvent {
  id: string
  category: 'Intent' | 'Workspace' | 'Report' | 'System'
  action: string
  detail: string
  timestamp: string
  actor: string
}

export interface NotificationItem {
  id: string
  title: string
  description: string
  time: string
  unread: boolean
}

export interface UiPreferences {
  compactMode: boolean
  showQuickActions: boolean
  defaultLandingPage: '/' | '/workspaces' | '/analytics'
  emailNotifications: boolean
  activityAlerts: boolean
  weeklyDigest: boolean
}

export type IntentType =
  | 'business_overview'
  | 'customer_analysis'
  | 'transaction_analysis'
  | 'revenue_analysis'
  | 'employee_analysis'
  | 'report_generation'
  | 'data_comparison'
  | 'trend_analysis'
  | 'general_question'
  | 'unsupported_request'

export type IntentAction =
  | 'summarize'
  | 'list'
  | 'filter'
  | 'search'
  | 'rank'
  | 'compare'
  | 'analyze'
  | 'generate'
  | 'visualize'

export type IntentEntity =
  | 'customers'
  | 'transactions'
  | 'employees'
  | 'reports'
  | 'business'
  | 'none'

export type IntentVisualization =
  | 'kpi'
  | 'table'
  | 'bar_chart'
  | 'line_chart'
  | 'pie_chart'
  | 'area_chart'
  | 'mixed'
  | 'none'

export type IntentDataSource =
  | 'customers'
  | 'transactions'
  | 'employees'
  | 'reports'

export type IntentFilterValue = string | number | boolean | null

export interface IntentSort {
  field: string | null
  direction: 'asc' | 'desc' | null
}

export interface StructuredIntent {
  intent: IntentType
  action: IntentAction
  entity: IntentEntity
  metric: string | null
  filters: Record<string, IntentFilterValue>
  groupBy: string[]
  sort: IntentSort
  limit: number | null
  requiredData: IntentDataSource[]
  visualization: IntentVisualization | null
  confidence: number
  needsClarification: boolean
  clarificationQuestion: string | null
  reasoning: string
}

export interface IntentHealthStatus {
  configured: boolean
  available: boolean
  model: string
}

export type IntentProcessingStatus =
  | 'idle'
  | 'loading'
  | 'success'
  | 'clarifying'
  | 'error'

export interface ClarifyIntentPayload {
  originalMessage: string
  previousIntent: StructuredIntent
  clarification: string
}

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
  widgetOrder: string[]
  pinnedWidgets: string[]
  hiddenWidgets: string[]
  updatedAt: string
}

export interface WorkspacePreferences {
  workspaceId: string
  preferredLayout: PreferredLayoutPattern
  preferredWidgets: string[]
  pinnedWidgets: string[]
  hiddenWidgets: string[]
  preferredDateRange: PreferredDateRange
  preferredCustomerSort: PreferredCustomerSort
  preferredTransactionStatus: PreferredTransactionStatus
  preferredEmployeeDepartment: PreferredEmployeeDepartment
  compactMode: boolean
  showQuickActions: boolean
  defaultLandingPage: '/' | '/workspaces' | '/analytics'
  theme: 'light' | 'dark'
  workflowDisplayMode: WorkflowDisplayMode
  favoriteWorkflowTemplates: string[]
  autoOpenWorkflowOnIntent: boolean
  savedDashboard: SavedDashboardConfig | null
  recentFeedbackCount: number
  updatedAt: string
}

export interface UpdatePreferencesPayload {
  preferredLayout?: PreferredLayoutPattern
  preferredWidgets?: string[]
  pinnedWidgets?: string[]
  hiddenWidgets?: string[]
  preferredDateRange?: PreferredDateRange
  preferredCustomerSort?: PreferredCustomerSort
  preferredTransactionStatus?: PreferredTransactionStatus
  preferredEmployeeDepartment?: PreferredEmployeeDepartment
  compactMode?: boolean
  showQuickActions?: boolean
  defaultLandingPage?: '/' | '/workspaces' | '/analytics'
  theme?: 'light' | 'dark'
  workflowDisplayMode?: WorkflowDisplayMode
  favoriteWorkflowTemplates?: string[]
  autoOpenWorkflowOnIntent?: boolean
}

export interface SaveDashboardConfigPayload {
  name?: string
  layoutPattern: PreferredLayoutPattern
  widgetOrder: string[]
  pinnedWidgets: string[]
  hiddenWidgets: string[]
}

export interface SaveWorkflowPreferencePayload {
  workflowDisplayMode?: WorkflowDisplayMode
  favoriteWorkflowTemplates?: string[]
  autoOpenWorkflowOnIntent?: boolean
  preferredWorkflowTemplate?: string
}

export interface SubmitFeedbackPayload {
  targetType: 'adaptive_layout' | 'workflow'
  intentType: string
  rating: 'helpful' | 'not_helpful'
  layoutPattern?: PreferredLayoutPattern
  workflowTemplateId?: string
  affectedWidgetId?: string
  comment?: string
}

export interface AdaptationFeedbackRecord {
  id: string
  workspaceId: string
  targetType: 'adaptive_layout' | 'workflow'
  intentType: string
  rating: 'helpful' | 'not_helpful'
  layoutPattern?: PreferredLayoutPattern | null
  workflowTemplateId?: string | null
  affectedWidgetId?: string | null
  comment?: string | null
  createdAt: string
}


