import type {
  IntentFilterValue,
  ReportCategory,
  StructuredIntent,
} from '../../types'
import { normalizeIntentInput } from '../adaptive-ui/adaptive.utils'
import { WORKFLOW_REGISTRY } from './workflow.registry'
import type { WorkflowInstance, WorkflowStep } from './workflow.types'
import {
  buildDeterministicWorkflowId,
  calculateWorkflowProgress,
  validateWorkflowInstance,
} from './workflow.utils'

function asCleanString(value: IntentFilterValue | undefined): string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim()
  }
  return undefined
}

function mapReportCategoryFromIntent(
  entity: string,
  filters: Record<string, IntentFilterValue>,
): ReportCategory {
  const explicit = asCleanString(filters.category)
  if (
    explicit === 'Financial' ||
    explicit === 'Customer' ||
    explicit === 'Operations' ||
    explicit === 'Workforce'
  ) {
    return explicit
  }
  if (entity === 'customers') return 'Customer'
  if (entity === 'transactions') return 'Operations'
  if (entity === 'employees') return 'Workforce'
  return 'Financial'
}

export function buildWorkflowFromIntent(
  rawIntent: Partial<StructuredIntent> | null | undefined,
  rawOriginalRequest = '',
): WorkflowInstance | null {
  if (!rawIntent || typeof rawIntent !== 'object') {
    return null
  }

  const intent = normalizeIntentInput(rawIntent)
  const originalRequest = rawOriginalRequest.trim() || intent.reasoning

  // General greetings / conversational questions should not generate meaningless workflows
  if (intent.intent === 'general_question') {
    return null
  }

  // Unsupported or ambiguous requests without a clear actionable entity use safe guidance fallback
  if (
    intent.intent === 'unsupported_request' ||
    (intent.needsClarification && intent.entity === 'none')
  ) {
    const template = WORKFLOW_REGISTRY.fallback_guidance
    const steps: WorkflowStep[] = [
      {
        id: 'step-overview-fallback',
        title: 'Review Overview Workspace',
        description:
          'Stay on Overview to refine your instruction or explore core business KPIs.',
        type: 'navigate',
        targetRoute: '/',
        supportedAction: {
          id: 'navigate_route',
          params: { route: '/' },
        },
        status: 'pending',
        requiresConfirmation: false,
      },
      {
        id: 'step-complete-fallback',
        title: 'Finish Guidance',
        description: 'Acknowledge guidance and return to workspace input.',
        type: 'complete',
        targetRoute: '/',
        supportedAction: {
          id: 'complete_workflow',
          params: {},
        },
        status: 'pending',
        requiresConfirmation: false,
      },
    ]

    return validateWorkflowInstance({
      id: buildDeterministicWorkflowId(template.id, originalRequest),
      templateId: template.id,
      title: template.title,
      description: template.description,
      originalRequest,
      intent: intent.intent,
      entity: intent.entity,
      steps,
      currentStepIndex: 0,
      status: 'ready',
      progressPercent: calculateWorkflowProgress(steps),
      requiresConfirmation: false,
      isFallback: true,
      limitationNote:
        intent.clarificationQuestion ??
        'This request could not be mapped to a specific automated workflow. Try asking about customers, pending transactions, revenue, employees, or reports.',
    })
  }

  // A. Customer Analysis Workflow
  if (
    intent.intent !== 'report_generation' &&
    (intent.intent === 'customer_analysis' || intent.entity === 'customers')
  ) {
    const template = WORKFLOW_REGISTRY.customer_ranked_review
    const limit = String(intent.limit ?? 5)
    const sortBy =
      intent.sort.field === 'name' ||
      intent.sort.field === 'company' ||
      intent.sort.field === 'createdAt'
        ? intent.sort.field
        : 'totalSpent'
    const sortOrder = intent.sort.direction ?? 'desc'
    const segment = asCleanString(
      intent.filters.customerSegment ?? intent.filters.segment,
    )
    const status = asCleanString(intent.filters.status)

    const navParams: Record<string, string> = {
      sortBy,
      sortOrder,
      limit,
    }
    if (segment === 'Enterprise' || segment === 'Business' || segment === 'Individual') {
      navParams.customerSegment = segment
    }
    if (status === 'Active' || status === 'Inactive') {
      navParams.status = status
    }

    const steps: WorkflowStep[] = [
      {
        id: 'step-cust-nav',
        title: 'Open Customers Directory',
        description: 'Navigate to the Customers workspace.',
        type: 'navigate',
        targetRoute: '/customers',
        supportedAction: {
          id: 'navigate_route',
          params: { route: '/customers' },
        },
        status: 'pending',
        requiresConfirmation: false,
      },
      {
        id: 'step-cust-filter',
        title: `Rank Top ${limit} Customers by ${sortBy === 'totalSpent' ? 'Total Spending' : sortBy}`,
        description: `Apply sorting (${sortBy} ${sortOrder}) and limit results to ${limit}.`,
        type: 'filter',
        targetRoute: '/customers',
        navigationParams: navParams,
        supportedAction: {
          id: 'apply_customer_filters',
          params: navParams,
        },
        status: 'pending',
        requiresConfirmation: false,
      },
      {
        id: 'step-cust-review',
        title: 'Review Ranked Customer Accounts',
        description: 'Inspect customer spend, segment, and account status.',
        type: 'review',
        targetRoute: '/customers',
        navigationParams: navParams,
        supportedAction: {
          id: 'mark_review_complete',
          params: {},
        },
        status: 'pending',
        requiresConfirmation: false,
        optional: true,
      },
      {
        id: 'step-cust-complete',
        title: 'Complete Customer Review',
        description: 'Mark the customer analysis workflow complete.',
        type: 'complete',
        targetRoute: '/customers',
        navigationParams: navParams,
        supportedAction: {
          id: 'complete_workflow',
          params: {},
        },
        status: 'pending',
        requiresConfirmation: false,
      },
    ]

    return validateWorkflowInstance({
      id: buildDeterministicWorkflowId(template.id, originalRequest),
      templateId: template.id,
      title: template.title,
      description: template.description,
      originalRequest,
      intent: intent.intent,
      entity: 'customers',
      steps,
      currentStepIndex: 0,
      status: 'ready',
      progressPercent: 0,
      requiresConfirmation: false,
      isFallback: false,
      limitationNote: null,
    })
  }

  // B. Pending / Filtered Transaction Review Workflow
  if (
    intent.intent !== 'report_generation' &&
    (intent.intent === 'transaction_analysis' || intent.entity === 'transactions')
  ) {
    // Distinguish revenue analysis on transactions vs transaction review
    if (intent.intent !== 'revenue_analysis') {
      const template = WORKFLOW_REGISTRY.pending_transaction_review
      const rawStatus = asCleanString(intent.filters.status)
      const inferredPending =
        rawStatus ??
        (originalRequest.toLowerCase().includes('pending') ? 'Pending' : undefined)
      const paymentMethod = asCleanString(intent.filters.paymentMethod)
      const search = asCleanString(intent.filters.search)

      const navParams: Record<string, string> = {}
      if (
        inferredPending === 'Completed' ||
        inferredPending === 'Pending' ||
        inferredPending === 'Failed' ||
        inferredPending === 'Refunded'
      ) {
        navParams.status = inferredPending
      }
      if (
        paymentMethod === 'UPI' ||
        paymentMethod === 'Card' ||
        paymentMethod === 'Bank Transfer' ||
        paymentMethod === 'NetBanking'
      ) {
        navParams.paymentMethod = paymentMethod
      }
      if (search) {
        navParams.search = search
      }

      const filterLabel = navParams.status
        ? `${navParams.status}-status filter`
        : 'transaction filters'

      const steps: WorkflowStep[] = [
        {
          id: 'step-txn-nav',
          title: 'Open Transactions Ledger',
          description: 'Navigate to the Transactions page.',
          type: 'navigate',
          targetRoute: '/transactions',
          supportedAction: {
            id: 'navigate_route',
            params: { route: '/transactions' },
          },
          status: 'pending',
          requiresConfirmation: false,
        },
        {
          id: 'step-txn-filter',
          title: `Apply ${filterLabel}`,
          description: `Filter transactions${navParams.status ? ` to status "${navParams.status}"` : ''} and display matching records.`,
          type: 'filter',
          targetRoute: '/transactions',
          navigationParams: navParams,
          supportedAction: {
            id: 'apply_transaction_filters',
            params: navParams,
          },
          status: 'pending',
          requiresConfirmation: false,
        },
        {
          id: 'step-txn-review',
          title: 'Inspect Matching Transactions',
          description:
            'Click "View" on any transaction row to inspect details or confirm a status transition.',
          type: 'review',
          targetRoute: '/transactions',
          navigationParams: navParams,
          supportedAction: {
            id: 'mark_review_complete',
            params: {},
          },
          status: 'pending',
          requiresConfirmation: false,
          optional: true,
        },
        {
          id: 'step-txn-complete',
          title: 'Finish Transaction Review',
          description: 'Complete the transaction review workflow.',
          type: 'complete',
          targetRoute: '/transactions',
          navigationParams: navParams,
          supportedAction: {
            id: 'complete_workflow',
            params: {},
          },
          status: 'pending',
          requiresConfirmation: false,
        },
      ]

      return validateWorkflowInstance({
        id: buildDeterministicWorkflowId(template.id, originalRequest),
        templateId: template.id,
        title: template.title,
        description: template.description,
        originalRequest,
        intent: intent.intent,
        entity: 'transactions',
        steps,
        currentStepIndex: 0,
        status: 'ready',
        progressPercent: 0,
        requiresConfirmation: false,
        isFallback: false,
        limitationNote: null,
      })
    }
  }

  // C. Revenue / Trend / Data Comparison Analysis Workflow
  if (
    intent.intent === 'revenue_analysis' ||
    intent.intent === 'trend_analysis' ||
    intent.intent === 'data_comparison'
  ) {
    const template = WORKFLOW_REGISTRY.revenue_analysis_walkthrough
    const period = asCleanString(intent.filters.period)
    const analyticsPeriod =
      period === 'current_month' || period === 'q4' ? 'Q4 Focus' : 'Last 6 Months'
    const navParams: Record<string, string> = { period: analyticsPeriod }

    const steps: WorkflowStep[] = [
      {
        id: 'step-rev-nav',
        title: 'Open Analytics Workspace',
        description: 'Navigate to Analytics for expanded financial charts.',
        type: 'navigate',
        targetRoute: '/analytics',
        supportedAction: {
          id: 'navigate_route',
          params: { route: '/analytics' },
        },
        status: 'pending',
        requiresConfirmation: false,
      },
      {
        id: 'step-rev-analyze',
        title: `Focus Revenue Analytics (${analyticsPeriod})`,
        description:
          'Apply the supported analytics timeframe and inspect revenue & transaction charts.',
        type: 'analyze',
        targetRoute: '/analytics',
        navigationParams: navParams,
        supportedAction: {
          id: 'apply_analytics_focus',
          params: navParams,
        },
        status: 'pending',
        requiresConfirmation: false,
      },
      {
        id: 'step-rev-review',
        title: 'Review Revenue KPIs & Trajectory',
        description:
          'Verify completed revenue, average ticket value, and target attainment.',
        type: 'review',
        targetRoute: '/analytics',
        navigationParams: navParams,
        supportedAction: {
          id: 'mark_review_complete',
          params: {},
        },
        status: 'pending',
        requiresConfirmation: false,
        optional: true,
      },
      {
        id: 'step-rev-complete',
        title: 'Complete Revenue Analysis',
        description: 'Finalize the revenue analysis workflow.',
        type: 'complete',
        targetRoute: '/analytics',
        navigationParams: navParams,
        supportedAction: {
          id: 'complete_workflow',
          params: {},
        },
        status: 'pending',
        requiresConfirmation: false,
      },
    ]

    return validateWorkflowInstance({
      id: buildDeterministicWorkflowId(template.id, originalRequest),
      templateId: template.id,
      title: template.title,
      description: template.description,
      originalRequest,
      intent: intent.intent,
      entity: intent.entity,
      steps,
      currentStepIndex: 0,
      status: 'ready',
      progressPercent: 0,
      requiresConfirmation: false,
      isFallback: false,
      limitationNote:
        period === 'current_month'
          ? 'Analytics supports Last 6 Months and Q4 Focus views; Q4 Focus has been selected.'
          : null,
    })
  }

  // D. Employee Analysis Workflow
  if (
    intent.intent !== 'report_generation' &&
    (intent.intent === 'employee_analysis' || intent.entity === 'employees')
  ) {
    const template = WORKFLOW_REGISTRY.employee_department_review
    const department = asCleanString(intent.filters.department)
    const status = asCleanString(intent.filters.status)
    const groupByDepartment = intent.groupBy.some(
      (g) => g.toLowerCase() === 'department',
    )

    const navParams: Record<string, string> = {
      sortBy: 'performanceRating',
      sortOrder: 'desc',
    }
    if (department) navParams.department = department
    if (status) navParams.status = status
    if (groupByDepartment || originalRequest.toLowerCase().includes('department')) {
      navParams.groupBy = 'department'
    }

    const steps: WorkflowStep[] = [
      {
        id: 'step-emp-nav',
        title: 'Open Employees Roster',
        description: 'Navigate to the Employees directory.',
        type: 'navigate',
        targetRoute: '/employees',
        supportedAction: {
          id: 'navigate_route',
          params: { route: '/employees' },
        },
        status: 'pending',
        requiresConfirmation: false,
      },
      {
        id: 'step-emp-analyze',
        title: navParams.groupBy
          ? 'Apply Department Grouping & Ratings View'
          : 'Apply Employee Filters & Sort',
        description:
          'Display employee records sorted by performance rating with department metrics.',
        type: 'analyze',
        targetRoute: '/employees',
        navigationParams: navParams,
        supportedAction: {
          id: 'apply_employee_filters',
          params: navParams,
        },
        status: 'pending',
        requiresConfirmation: false,
      },
      {
        id: 'step-emp-review',
        title: 'Review Team Performance',
        description: 'Inspect departmental averages, compensation, and active status.',
        type: 'review',
        targetRoute: '/employees',
        navigationParams: navParams,
        supportedAction: {
          id: 'mark_review_complete',
          params: {},
        },
        status: 'pending',
        requiresConfirmation: false,
        optional: true,
      },
      {
        id: 'step-emp-complete',
        title: 'Complete Employee Review',
        description: 'Finish the employee analysis workflow.',
        type: 'complete',
        targetRoute: '/employees',
        navigationParams: navParams,
        supportedAction: {
          id: 'complete_workflow',
          params: {},
        },
        status: 'pending',
        requiresConfirmation: false,
      },
    ]

    return validateWorkflowInstance({
      id: buildDeterministicWorkflowId(template.id, originalRequest),
      templateId: template.id,
      title: template.title,
      description: template.description,
      originalRequest,
      intent: intent.intent,
      entity: 'employees',
      steps,
      currentStepIndex: 0,
      status: 'ready',
      progressPercent: 0,
      requiresConfirmation: false,
      isFallback: false,
      limitationNote: null,
    })
  }

  // E. Report Generation Workflow (with explicit confirmation before POST /api/reports)
  if (intent.intent === 'report_generation' || intent.entity === 'reports') {
    const template = WORKFLOW_REGISTRY.report_generation_flow
    const category = mapReportCategoryFromIntent(intent.entity, intent.filters)
    const format = 'PDF'
    const reportTitle = `${category} Business Report`
    const navParams: Record<string, string> = { category }

    const steps: WorkflowStep[] = [
      {
        id: 'step-rep-nav',
        title: 'Open Reports Center',
        description: 'Navigate to the Reports page.',
        type: 'navigate',
        targetRoute: '/reports',
        supportedAction: {
          id: 'navigate_route',
          params: { route: '/reports' },
        },
        status: 'pending',
        requiresConfirmation: false,
      },
      {
        id: 'step-rep-review',
        title: `Prepare ${category} Report (${format})`,
        description: `Filter existing ${category} reports and review configuration before generating a new record.`,
        type: 'review',
        targetRoute: '/reports',
        navigationParams: navParams,
        supportedAction: {
          id: 'apply_report_filters',
          params: navParams,
        },
        status: 'pending',
        requiresConfirmation: false,
      },
      {
        id: 'step-rep-create',
        title: `Generate & Save ${category} Report`,
        description: `Create a structured ${category} report (${format}) using live business data.`,
        type: 'create',
        targetRoute: '/reports',
        navigationParams: navParams,
        supportedAction: {
          id: 'create_report',
          params: {
            category,
            format,
            title: reportTitle,
          },
        },
        status: 'pending',
        requiresConfirmation: true,
        confirmationPrompt: `Confirm creating a new "${reportTitle}" (${format}) record from live business data?`,
      },
      {
        id: 'step-rep-complete',
        title: 'Complete Report Workflow',
        description: 'Verify the new report appears in the Reports list.',
        type: 'complete',
        targetRoute: '/reports',
        navigationParams: navParams,
        supportedAction: {
          id: 'complete_workflow',
          params: {},
        },
        status: 'pending',
        requiresConfirmation: false,
      },
    ]

    return validateWorkflowInstance({
      id: buildDeterministicWorkflowId(template.id, originalRequest),
      templateId: template.id,
      title: template.title,
      description: template.description,
      originalRequest,
      intent: intent.intent,
      entity: 'reports',
      steps,
      currentStepIndex: 0,
      status: 'ready',
      progressPercent: 0,
      requiresConfirmation: true,
      isFallback: false,
      limitationNote: null,
    })
  }

  // Business Overview Tour
  const template = WORKFLOW_REGISTRY.business_overview_tour
  const steps: WorkflowStep[] = [
    {
      id: 'step-ovw-nav',
      title: 'Inspect Overview Dashboard',
      description: 'Review live KPIs, charts, and recent business activity.',
      type: 'analyze',
      targetRoute: '/',
      supportedAction: {
        id: 'navigate_route',
        params: { route: '/' },
      },
      status: 'pending',
      requiresConfirmation: false,
    },
    {
      id: 'step-ovw-complete',
      title: 'Complete Overview Review',
      description: 'Finish the executive overview workflow.',
      type: 'complete',
      targetRoute: '/',
      supportedAction: {
        id: 'complete_workflow',
        params: {},
      },
      status: 'pending',
      requiresConfirmation: false,
    },
  ]

  return validateWorkflowInstance({
    id: buildDeterministicWorkflowId(template.id, originalRequest),
    templateId: template.id,
    title: template.title,
    description: template.description,
    originalRequest,
    intent: intent.intent,
    entity: intent.entity,
    steps,
    currentStepIndex: 0,
    status: 'ready',
    progressPercent: 0,
    requiresConfirmation: false,
    isFallback: false,
    limitationNote: null,
  })
}
