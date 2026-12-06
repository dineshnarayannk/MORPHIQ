import {
  ALLOWED_TARGET_ROUTES,
  SUPPORTED_WORKFLOW_ACTIONS,
  WORKFLOW_TEMPLATE_IDS,
  type SupportedWorkflowActionId,
  type TargetAppRoute,
  type WorkflowTemplateDefinition,
  type WorkflowTemplateId,
} from './workflow.types'

export const WORKFLOW_REGISTRY: Record<
  WorkflowTemplateId,
  WorkflowTemplateDefinition
> = {
  customer_ranked_review: {
    id: 'customer_ranked_review',
    title: 'Customer Insights & Ranking Workflow',
    description:
      'Navigate to Customers, apply spending sort and limit filters, and review top accounts.',
    supportedIntents: ['customer_analysis', 'data_comparison'],
    defaultRoute: '/customers',
  },
  pending_transaction_review: {
    id: 'pending_transaction_review',
    title: 'Transaction Review Workflow',
    description:
      'Open Transactions with matching status/method filters and review settlements safely.',
    supportedIntents: ['transaction_analysis'],
    defaultRoute: '/transactions',
  },
  revenue_analysis_walkthrough: {
    id: 'revenue_analysis_walkthrough',
    title: 'Revenue & Trend Analysis Workflow',
    description:
      'Open Analytics, apply the relevant timeframe, and review revenue KPIs and charts.',
    supportedIntents: ['revenue_analysis', 'trend_analysis', 'data_comparison'],
    defaultRoute: '/analytics',
  },
  employee_department_review: {
    id: 'employee_department_review',
    title: 'Employee & Department Review Workflow',
    description:
      'Open Employees, apply department grouping or status filters, and review team ratings.',
    supportedIntents: ['employee_analysis'],
    defaultRoute: '/employees',
  },
  report_generation_flow: {
    id: 'report_generation_flow',
    title: 'Structured Report Generation Workflow',
    description:
      'Navigate to Reports, review structured parameters, confirm creation, and generate the report.',
    supportedIntents: ['report_generation'],
    defaultRoute: '/reports',
  },
  business_overview_tour: {
    id: 'business_overview_tour',
    title: 'Executive Overview Workflow',
    description:
      'Review core business KPIs, analytics charts, and recent activity from the Overview workspace.',
    supportedIntents: ['business_overview'],
    defaultRoute: '/',
  },
  fallback_guidance: {
    id: 'fallback_guidance',
    title: 'Guided Workspace Assistance',
    description:
      'Explore supported business sections or refine your request to generate a targeted workflow.',
    supportedIntents: ['unsupported_request'],
    defaultRoute: '/',
  },
}

const TEMPLATE_ID_SET = new Set<string>(WORKFLOW_TEMPLATE_IDS)
const ACTION_ID_SET = new Set<string>(SUPPORTED_WORKFLOW_ACTIONS)
const ROUTE_SET = new Set<string>(ALLOWED_TARGET_ROUTES)

export function isRegisteredWorkflowId(id: string): id is WorkflowTemplateId {
  return TEMPLATE_ID_SET.has(id)
}

export function isSupportedActionId(
  id: string,
): id is SupportedWorkflowActionId {
  return ACTION_ID_SET.has(id)
}

export function isAllowedRoute(route: string): route is TargetAppRoute {
  return ROUTE_SET.has(route)
}
