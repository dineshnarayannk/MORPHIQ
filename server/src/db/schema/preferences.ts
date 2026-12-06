import {
  boolean,
  foreignKey,
  index,
  json,
  mysqlTable,
  timestamp,
  varchar,
} from 'drizzle-orm/mysql-core'

export const workspacePreferencesTable = mysqlTable('workspace_preferences', {
  workspaceId: varchar('workspace_id', { length: 64 }).primaryKey(),
  preferredLayout: varchar('preferred_layout', { length: 32 })
    .notNull()
    .default('standard'),
  preferredWidgets: json('preferred_widgets').$type<string[]>().notNull(),
  pinnedWidgets: json('pinned_widgets').$type<string[]>().notNull(),
  hiddenWidgets: json('hidden_widgets').$type<string[]>().notNull(),
  preferredDateRange: varchar('preferred_date_range', { length: 32 })
    .notNull()
    .default('Last 6 Months'),
  preferredCustomerSort: varchar('preferred_customer_sort', { length: 32 })
    .notNull()
    .default('createdAt'),
  preferredTransactionStatus: varchar('preferred_transaction_status', {
    length: 32,
  })
    .notNull()
    .default('All'),
  preferredEmployeeDepartment: varchar('preferred_employee_department', {
    length: 64,
  })
    .notNull()
    .default('All'),
  compactMode: boolean('compact_mode').notNull().default(false),
  showQuickActions: boolean('show_quick_actions').notNull().default(true),
  defaultLandingPage: varchar('default_landing_page', { length: 32 })
    .notNull()
    .default('/'),
  theme: varchar('theme', { length: 16 }).notNull().default('light'),
  workflowDisplayMode: varchar('workflow_display_mode', { length: 32 })
    .notNull()
    .default('drawer'),
  favoriteWorkflowTemplates: json('favorite_workflow_templates')
    .$type<string[]>()
    .notNull(),
  autoOpenWorkflowOnIntent: boolean('auto_open_workflow_on_intent')
    .notNull()
    .default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
})

export const savedDashboardsTable = mysqlTable(
  'saved_dashboards',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 64 }).notNull(),
    name: varchar('name', { length: 80 }).notNull(),
    layoutPattern: varchar('layout_pattern', { length: 32 }).notNull(),
    widgetOrder: json('widget_order').$type<string[]>().notNull(),
    pinnedWidgets: json('pinned_widgets').$type<string[]>().notNull(),
    hiddenWidgets: json('hidden_widgets').$type<string[]>().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().onUpdateNow().notNull(),
  },
  (table) => [
    index('idx_saved_dashboards_workspace').on(table.workspaceId),
    foreignKey({
      columns: [table.workspaceId],
      foreignColumns: [workspacePreferencesTable.workspaceId],
      name: 'fk_saved_dashboards_workspace',
    })
      .onDelete('cascade')
      .onUpdate('no action'),
  ],
)

export const adaptationFeedbackTable = mysqlTable(
  'adaptation_feedback',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    workspaceId: varchar('workspace_id', { length: 64 }).notNull(),
    targetType: varchar('target_type', { length: 24 }).notNull(),
    intentType: varchar('intent_type', { length: 48 }).notNull(),
    rating: varchar('rating', { length: 24 }).notNull(),
    layoutPattern: varchar('layout_pattern', { length: 32 }),
    workflowTemplateId: varchar('workflow_template_id', { length: 64 }),
    affectedWidgetId: varchar('affected_widget_id', { length: 48 }),
    comment: varchar('comment', { length: 240 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('idx_adaptation_feedback_workspace').on(table.workspaceId),
    index('idx_adaptation_feedback_intent').on(table.intentType),
    foreignKey({
      columns: [table.workspaceId],
      foreignColumns: [workspacePreferencesTable.workspaceId],
      name: 'fk_adaptation_feedback_workspace',
    })
      .onDelete('cascade')
      .onUpdate('no action'),
  ],
)
