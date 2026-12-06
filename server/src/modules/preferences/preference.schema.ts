import { z } from 'zod'
import {
  REGISTERED_WIDGET_IDS,
  REGISTERED_WORKFLOW_TEMPLATES,
} from './preference.types'

export const widgetIdSchema = z.enum(REGISTERED_WIDGET_IDS)
export const workflowTemplateIdSchema = z.enum(REGISTERED_WORKFLOW_TEMPLATES)

export const preferredLayoutSchema = z.enum([
  'standard',
  'analytical_focus',
  'entity_explorer',
  'comparison',
])

export const preferredDateRangeSchema = z.enum([
  'Last 6 Months',
  'Q4 Focus',
  'current_month',
])

export const preferredCustomerSortSchema = z.enum([
  'createdAt',
  'totalSpent',
  'name',
  'company',
])

export const preferredTransactionStatusSchema = z.enum([
  'All',
  'Completed',
  'Pending',
  'Failed',
  'Refunded',
])

export const preferredEmployeeDepartmentSchema = z.enum([
  'All',
  'Engineering',
  'Sales',
  'Operations',
  'Finance',
  'Customer Success',
  'Human Resources',
])

export const defaultLandingPageSchema = z.enum([
  '/',
  '/workspaces',
  '/analytics',
])

export const workflowDisplayModeSchema = z.enum(['drawer', 'compact'])
export const themeSchema = z.enum(['light', 'dark'])

export const updatePreferencesSchema = z
  .object({
    preferredLayout: preferredLayoutSchema.optional(),
    preferredWidgets: z.array(widgetIdSchema).min(1).max(10).optional(),
    pinnedWidgets: z.array(widgetIdSchema).max(10).optional(),
    hiddenWidgets: z.array(widgetIdSchema).max(9).optional(),
    preferredDateRange: preferredDateRangeSchema.optional(),
    preferredCustomerSort: preferredCustomerSortSchema.optional(),
    preferredTransactionStatus: preferredTransactionStatusSchema.optional(),
    preferredEmployeeDepartment: preferredEmployeeDepartmentSchema.optional(),
    compactMode: z.boolean().optional(),
    showQuickActions: z.boolean().optional(),
    defaultLandingPage: defaultLandingPageSchema.optional(),
    theme: themeSchema.optional(),
    workflowDisplayMode: workflowDisplayModeSchema.optional(),
    favoriteWorkflowTemplates: z
      .array(workflowTemplateIdSchema)
      .max(7)
      .optional(),
    autoOpenWorkflowOnIntent: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one preference field must be provided',
  })

export const saveDashboardConfigSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  layoutPattern: preferredLayoutSchema,
  widgetOrder: z.array(widgetIdSchema).min(1).max(10),
  pinnedWidgets: z.array(widgetIdSchema).max(10),
  hiddenWidgets: z.array(widgetIdSchema).max(9),
})

export const saveWorkflowPreferenceSchema = z
  .object({
    workflowDisplayMode: workflowDisplayModeSchema.optional(),
    favoriteWorkflowTemplates: z
      .array(workflowTemplateIdSchema)
      .max(7)
      .optional(),
    autoOpenWorkflowOnIntent: z.boolean().optional(),
    preferredWorkflowTemplate: workflowTemplateIdSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one workflow preference field is required',
  })

export const submitFeedbackSchema = z.object({
  targetType: z.enum(['adaptive_layout', 'workflow']),
  intentType: z.string().trim().min(2).max(48),
  rating: z.enum(['helpful', 'not_helpful']),
  layoutPattern: preferredLayoutSchema.optional(),
  workflowTemplateId: workflowTemplateIdSchema.optional(),
  affectedWidgetId: widgetIdSchema.optional(),
  comment: z.string().trim().min(1).max(240).optional(),
})

export const workspaceIdHeaderSchema = z
  .string()
  .trim()
  .regex(
    /^[a-zA-Z0-9_-]{3,48}$/,
    'Workspace identifier must be 3-48 alphanumeric, underscore, or hyphen characters',
  )
