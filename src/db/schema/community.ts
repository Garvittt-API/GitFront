import { sql } from 'drizzle-orm';
import {
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './auth';

/** Public README gallery submissions with an explicit review lifecycle. */
export const communityTemplates = pgTable(
  'community_templates',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authorUserId: uuid('author_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 120 }).notNull(),
    slug: varchar('slug', { length: 160 }).notNull().unique(),
    description: varchar('description', { length: 500 }).notNull().default(''),
    markdown: text('markdown').notNull(),
    status: text('status').notNull().$type<'pending' | 'published' | 'rejected'>().default('pending'),
    useCount: integer('use_count').notNull().default(0),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
    publishedAt: timestamp('published_at', { mode: 'date' }),
  },
  (table) => ({
    statusCreatedIdx: index('community_templates_status_created_idx').on(table.status, table.createdAt),
    authorIdx: index('community_templates_author_idx').on(table.authorUserId),
    validStatus: check('community_templates_status_check', sql`${table.status} in ('pending', 'published', 'rejected')`),
  }),
);

/** One durable like per signed-in member/template pair. */
export const communityTemplateLikes = pgTable(
  'community_template_likes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    templateId: uuid('template_id').notNull().references(() => communityTemplates.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
  },
  (table) => ({
    uniqueLike: uniqueIndex('community_template_likes_template_user_key').on(table.templateId, table.userId),
    userIdx: index('community_template_likes_user_idx').on(table.userId),
  }),
);

/** Marketplace portfolio system listing; configs reference only built-in renderers. */
export const marketplaceListings = pgTable(
  'marketplace_listings',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authorUserId: uuid('author_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 120 }).notNull(),
    slug: varchar('slug', { length: 160 }).notNull().unique(),
    description: varchar('description', { length: 1000 }).notNull(),
    templateConfig: jsonb('template_config').notNull(),
    priceCents: integer('price_cents').notNull().default(0),
    currency: varchar('currency', { length: 3 }).notNull().default('USD'),
    status: text('status').notNull().$type<'draft' | 'published' | 'archived'>().default('draft'),
    stripePriceId: text('stripe_price_id'),
    salesCount: integer('sales_count').notNull().default(0),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { mode: 'date' }).notNull().defaultNow(),
    publishedAt: timestamp('published_at', { mode: 'date' }),
  },
  (table) => ({
    statusCreatedIdx: index('marketplace_listings_status_created_idx').on(table.status, table.createdAt),
    authorIdx: index('marketplace_listings_author_idx').on(table.authorUserId),
    validPrice: check('marketplace_listings_price_nonnegative_check', sql`${table.priceCents} >= 0`),
    validStatus: check('marketplace_listings_status_check', sql`${table.status} in ('draft', 'published', 'archived')`),
  }),
);

/** Stripe order record; webhook delivery is the source of truth for fulfillment. */
export const marketplacePurchases = pgTable(
  'marketplace_purchases',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    listingId: uuid('listing_id').notNull().references(() => marketplaceListings.id, { onDelete: 'restrict' }),
    buyerUserId: uuid('buyer_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    sellerUserId: uuid('seller_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
    stripeSessionId: text('stripe_session_id').unique(),
    paymentIntentId: text('payment_intent_id'),
    amountCents: integer('amount_cents').notNull(),
    platformFeeCents: integer('platform_fee_cents').notNull().default(0),
    currency: varchar('currency', { length: 3 }).notNull().default('USD'),
    status: text('status').notNull().$type<'pending' | 'paid' | 'refunded' | 'failed'>().default('pending'),
    createdAt: timestamp('created_at', { mode: 'date' }).notNull().defaultNow(),
    paidAt: timestamp('paid_at', { mode: 'date' }),
  },
  (table) => ({
    buyerIdx: index('marketplace_purchases_buyer_idx').on(table.buyerUserId, table.createdAt),
    listingIdx: index('marketplace_purchases_listing_idx').on(table.listingId),
    validAmount: check('marketplace_purchases_amount_nonnegative_check', sql`${table.amountCents} >= 0`),
    validStatus: check('marketplace_purchases_status_check', sql`${table.status} in ('pending', 'paid', 'refunded', 'failed')`),
  }),
);
