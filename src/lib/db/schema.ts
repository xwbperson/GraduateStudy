import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

// 计划表
export const plans = sqliteTable('plans', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  type: text('type', { enum: ['three_year', 'year', 'semester', 'month', 'week'] }).notNull(),
  description: text('description'),
  startDate: text('start_date'),
  endDate: text('end_date'),
  progress: integer('progress').default(0),
  status: text('status', { enum: ['planned', 'active', 'completed', 'paused', 'archived'] }).default('planned'),
  priority: integer('priority').default(0),
  parentPlanId: text('parent_plan_id'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 任务表
export const tasks = sqliteTable('tasks', {
  id: text('id').primaryKey(),
  planId: text('plan_id'),
  title: text('title').notNull(),
  description: text('description'),
  priority: text('priority', { enum: ['low', 'medium', 'high', 'urgent'] }).default('medium'),
  status: text('status', { enum: ['todo', 'doing', 'done', 'blocked', 'cancelled'] }).default('todo'),
  deadline: text('deadline'),
  estimateMinutes: integer('estimate_minutes'),
  completedAt: text('completed_at'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 倒计时表
export const countdowns = sqliteTable('countdowns', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  description: text('description'),
  targetAt: text('target_at').notNull(),
  status: text('status', { enum: ['active', 'paused', 'done', 'archived'] }).default('active'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 研究问题表
export const questions = sqliteTable('questions', {
  id: text('id').primaryKey(),
  question: text('question').notNull(),
  source: text('source'),
  relatedPaperId: text('related_paper_id'),
  relatedProjectId: text('related_project_id'),
  status: text('status', { enum: ['pending', 'validated', 'rejected'] }).default('pending'),
  value: text('value', { enum: ['high', 'medium', 'low'] }).default('medium'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

// 灵感表
export const inspirations = sqliteTable('inspirations', {
  id: text('id').primaryKey(),
  content: text('content').notNull(),
  source: text('source'),
  tags: text('tags'), // JSON 数组字符串
  relatedPaperId: text('related_paper_id'),
  relatedProjectId: text('related_project_id'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
