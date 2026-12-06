CREATE TABLE IF NOT EXISTS `adaptation_feedback` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`target_type` varchar(24) NOT NULL,
	`intent_type` varchar(48) NOT NULL,
	`rating` varchar(24) NOT NULL,
	`layout_pattern` varchar(32),
	`workflow_template_id` varchar(64),
	`affected_widget_id` varchar(48),
	`comment` varchar(240),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `adaptation_feedback_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `customers` (
	`id` varchar(64) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(160) NOT NULL,
	`phone` varchar(32) NOT NULL,
	`company` varchar(160) NOT NULL,
	`location` varchar(100) NOT NULL,
	`customer_segment` varchar(32) NOT NULL,
	`status` varchar(32) NOT NULL,
	`total_spent` decimal(14,2) NOT NULL DEFAULT '0.00',
	`created_at` varchar(32) NOT NULL,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `customers_id` PRIMARY KEY(`id`),
	CONSTRAINT `customers_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `employees` (
	`id` varchar(64) NOT NULL,
	`employee_code` varchar(32) NOT NULL,
	`name` varchar(120) NOT NULL,
	`email` varchar(160) NOT NULL,
	`department` varchar(64) NOT NULL,
	`designation` varchar(120) NOT NULL,
	`salary` decimal(14,2) NOT NULL,
	`joining_date` varchar(32) NOT NULL,
	`status` varchar(32) NOT NULL,
	`performance_rating` decimal(3,1) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `employees_id` PRIMARY KEY(`id`),
	CONSTRAINT `employees_employee_code_unique` UNIQUE(`employee_code`),
	CONSTRAINT `employees_email_unique` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `reports` (
	`id` varchar(64) NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` text NOT NULL,
	`category` varchar(32) NOT NULL,
	`generated_at` varchar(48) NOT NULL,
	`generated_by` varchar(120) NOT NULL,
	`status` varchar(32) NOT NULL,
	`format` varchar(16) NOT NULL,
	`metrics_snapshot` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `reports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `saved_dashboards` (
	`id` varchar(64) NOT NULL,
	`workspace_id` varchar(64) NOT NULL,
	`name` varchar(80) NOT NULL,
	`layout_pattern` varchar(32) NOT NULL,
	`widget_order` json NOT NULL,
	`pinned_widgets` json NOT NULL,
	`hidden_widgets` json NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `saved_dashboards_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `transactions` (
	`id` varchar(64) NOT NULL,
	`transaction_number` varchar(32) NOT NULL,
	`customer_id` varchar(64) NOT NULL,
	`customer_name` varchar(120) NOT NULL,
	`amount` decimal(14,2) NOT NULL,
	`payment_method` varchar(32) NOT NULL,
	`category` varchar(100) NOT NULL,
	`status` varchar(32) NOT NULL,
	`transaction_date` varchar(32) NOT NULL,
	`description` varchar(300) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `transactions_id` PRIMARY KEY(`id`),
	CONSTRAINT `transactions_transaction_number_unique` UNIQUE(`transaction_number`)
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS `workspace_preferences` (
	`workspace_id` varchar(64) NOT NULL,
	`preferred_layout` varchar(32) NOT NULL DEFAULT 'standard',
	`preferred_widgets` json NOT NULL,
	`pinned_widgets` json NOT NULL,
	`hidden_widgets` json NOT NULL,
	`preferred_date_range` varchar(32) NOT NULL DEFAULT 'Last 6 Months',
	`preferred_customer_sort` varchar(32) NOT NULL DEFAULT 'createdAt',
	`preferred_transaction_status` varchar(32) NOT NULL DEFAULT 'All',
	`preferred_employee_department` varchar(64) NOT NULL DEFAULT 'All',
	`compact_mode` boolean NOT NULL DEFAULT false,
	`show_quick_actions` boolean NOT NULL DEFAULT true,
	`default_landing_page` varchar(32) NOT NULL DEFAULT '/',
	`theme` varchar(16) NOT NULL DEFAULT 'light',
	`workflow_display_mode` varchar(32) NOT NULL DEFAULT 'drawer',
	`favorite_workflow_templates` json NOT NULL,
	`auto_open_workflow_on_intent` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `workspace_preferences_workspace_id` PRIMARY KEY(`workspace_id`)
);
--> statement-breakpoint
ALTER TABLE `adaptation_feedback` ADD CONSTRAINT `fk_adaptation_feedback_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspace_preferences`(`workspace_id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `saved_dashboards` ADD CONSTRAINT `fk_saved_dashboards_workspace` FOREIGN KEY (`workspace_id`) REFERENCES `workspace_preferences`(`workspace_id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `transactions` ADD CONSTRAINT `transactions_customer_id_customers_id_fk` FOREIGN KEY (`customer_id`) REFERENCES `customers`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `idx_adaptation_feedback_workspace` ON `adaptation_feedback` (`workspace_id`);--> statement-breakpoint
CREATE INDEX `idx_adaptation_feedback_intent` ON `adaptation_feedback` (`intent_type`);--> statement-breakpoint
CREATE INDEX `idx_customers_status` ON `customers` (`status`);--> statement-breakpoint
CREATE INDEX `idx_customers_segment` ON `customers` (`customer_segment`);--> statement-breakpoint
CREATE INDEX `idx_customers_created_at` ON `customers` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_employees_department` ON `employees` (`department`);--> statement-breakpoint
CREATE INDEX `idx_employees_status` ON `employees` (`status`);--> statement-breakpoint
CREATE INDEX `idx_reports_category` ON `reports` (`category`);--> statement-breakpoint
CREATE INDEX `idx_reports_status` ON `reports` (`status`);--> statement-breakpoint
CREATE INDEX `idx_saved_dashboards_workspace` ON `saved_dashboards` (`workspace_id`);--> statement-breakpoint
CREATE INDEX `idx_transactions_customer_id` ON `transactions` (`customer_id`);--> statement-breakpoint
CREATE INDEX `idx_transactions_status` ON `transactions` (`status`);--> statement-breakpoint
CREATE INDEX `idx_transactions_method` ON `transactions` (`payment_method`);--> statement-breakpoint
CREATE INDEX `idx_transactions_date` ON `transactions` (`transaction_date`);