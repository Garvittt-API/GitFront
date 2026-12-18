import {
  boolean,
  check,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { users } from './auth';

/** Webhook-maintained Stripe entitlements and one-time export credits. */
export const billingAccounts = pgTable(
  'billing_accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
    stripeCustomerId: text('stripe_customer_id'),
    stripeSubscriptionId: text('stripe_subscription_id'),
    plan: text('plan').notNull().$type<'free' | 'pro'>().default('free'),
    subscriptionStatus: text('subscription_status').notNull().$type<'free' | 'active' | 'past_due' | 'canceled' | 'incomplete'>().default('free'),
    billingInterval: text('billing_interval').$type<'monthly' | 'annual'>(),
    currentPeriodEnd: timestamp('current_period_end', { mode: 'date' }),
    cancelAtPeriodEnd: boolean('cancel_at_period_end').notNull().default(false),
    oneTimeReadmeCredits: integer('one_time_readme_credits').notNull().default(0),
    monthlyReadmeExports: integer('monthly_readme_exports').notNull().default(0),
    readmeExportMonth: varchar('readme_export_month', { length: 7 }),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    stripeCustomerUnique: uniqueIndex('billing_accounts_stripe_customer_key').on(table.stripeCustomerId),
    stripeSubscriptionUnique: uniqueIndex('billing_accounts_stripe_subscription_key').on(table.stripeSubscriptionId),
    validPlan: check('billing_accounts_plan_check', sql`${table.plan} in ('free', 'pro')`),
    validStatus: check('billing_accounts_status_check', sql`${table.subscriptionStatus} in ('free', 'active', 'past_due', 'canceled', 'incomplete')`),
    nonnegativeCredits: check('billing_accounts_credits_check', sql`${table.oneTimeReadmeCredits} >= 0`),
    nonnegativeExports: check('billing_accounts_monthly_exports_check', sql`${table.monthlyReadmeExports} >= 0`),
  }),
);
