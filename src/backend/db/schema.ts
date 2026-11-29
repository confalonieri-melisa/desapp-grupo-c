import { sql } from "drizzle-orm";
import {
  bigint,
  check,
  integer,
  index,
  jsonb,
  numeric,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";
import { League, Position, UserRole } from "@/backend/models/enums";

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: varchar("email", { length: 255 }).notNull(),
    password: varchar("password", { length: 255 }).notNull(),
    name: varchar("name", { length: 150 }).notNull(),
    role: varchar("role", { length: 20 }).$type<UserRole>().notNull().default(UserRole.INVESTOR),
    creditBalance: numeric("credit_balance", { precision: 12, scale: 2 })
      .notNull()
      .default("1000.00"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [uniqueIndex("idx_users_email").on(table.email)],
);

export const players = pgTable(
  "players",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    source: varchar("source", { length: 50 }).notNull(),
    externalId: varchar("external_id", { length: 100 }).notNull(),
    name: varchar("name", { length: 150 }).notNull(),
    team: varchar("team", { length: 100 }).notNull(),
    league: varchar("league", { length: 50 }).$type<League>().notNull(),
    position: varchar("position", { length: 30 }).$type<Position>().notNull(),
    statistics: jsonb("statistics")
      .$type<Record<string, number>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [uniqueIndex("uq_players_source_external_id").on(table.source, table.externalId)],
);

export const tokenHoldings = pgTable(
  "token_holdings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id),
    quantity: integer("quantity").notNull().default(0),
    reservedQuantity: integer("reserved_quantity").notNull().default(0),
    averagePurchasePrice: numeric("average_purchase_price", {
      precision: 10,
      scale: 2,
    })
      .notNull()
      .default("1.00"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_user_player_holding").on(table.userId, table.playerId),
    check("chk_token_holdings_quantity_non_negative", sql`${table.quantity} >= 0`),
    check("chk_token_holdings_reserved_quantity_non_negative", sql`${table.reservedQuantity} >= 0`),
  ],
);

export const competitionContextUpdates = pgTable("competition_context_updates", {
  id: uuid("id").defaultRandom().primaryKey(),
  season: integer("season").notNull(),
  requestedBy: uuid("requested_by").references(() => users.id),
  status: varchar("status", { length: 20 }).notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  errorSummary: jsonb("error_summary"),
});

export const competitionContextSnapshots = pgTable(
  "competition_context_snapshots",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contextUpdateId: uuid("context_update_id")
      .notNull()
      .references(() => competitionContextUpdates.id),
    league: varchar("league", { length: 50 }).$type<League>().notNull(),
    season: integer("season").notNull(),
    sourceData: jsonb("source_data").notNull(),
  },
  (table) => [
    uniqueIndex("uq_context_snapshot_update_league").on(table.contextUpdateId, table.league),
  ],
);

export const teamCompetitionStandings = pgTable(
  "team_competition_standings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contextUpdateId: uuid("context_update_id")
      .notNull()
      .references(() => competitionContextUpdates.id),
    snapshotId: uuid("snapshot_id")
      .notNull()
      .references(() => competitionContextSnapshots.id),
    league: varchar("league", { length: 50 }).$type<League>().notNull(),
    season: integer("season").notNull(),
    teamExternalId: varchar("team_external_id", { length: 100 }).notNull(),
    teamName: varchar("team_name", { length: 150 }).notNull(),
    position: integer("position").notNull(),
    playedGames: integer("played_games").notNull(),
    points: integer("points").notNull(),
    goalDifference: integer("goal_difference").notNull(),
  },
  (table) => [
    uniqueIndex("uq_context_standing_update_league_team").on(
      table.contextUpdateId,
      table.league,
      table.teamExternalId,
    ),
    check("chk_context_standing_position_nonnegative", sql`${table.position} >= 0`),
    check("chk_context_standing_played_nonnegative", sql`${table.playedGames} >= 0`),
    check("chk_context_standing_points_nonnegative", sql`${table.points} >= 0`),
  ],
);

export const teamSourceLinks = pgTable(
  "team_source_links",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    league: varchar("league", { length: 50 }).$type<League>().notNull(),
    season: integer("season").notNull(),
    whoscoredTeamName: varchar("whoscored_team_name", { length: 150 }).notNull(),
    footballDataTeamExternalId: varchar("football_data_team_external_id", {
      length: 100,
    }).notNull(),
    footballDataTeamName: varchar("football_data_team_name", { length: 150 }).notNull(),
  },
  (table) => [
    uniqueIndex("uq_team_source_link_whoscored").on(
      table.league,
      table.season,
      table.whoscoredTeamName,
    ),
    uniqueIndex("uq_team_source_link_football_data").on(
      table.league,
      table.season,
      table.footballDataTeamExternalId,
    ),
  ],
);

export const valuationStrategyVersions = pgTable(
  "valuation_strategy_versions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    strategyCode: varchar("strategy_code", { length: 50 }).notNull(),
    version: varchar("version", { length: 30 }).notNull(),
    configuration: jsonb("configuration").notNull(),
    isActive: integer("is_active").notNull().default(0),
    createdBy: uuid("created_by").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    activatedAt: timestamp("activated_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("uq_valuation_strategy_version").on(table.strategyCode, table.version),
    uniqueIndex("idx_valuation_active")
      .on(table.isActive)
      .where(sql`${table.isActive} = 1`),
    check("chk_valuation_strategy_active", sql`${table.isActive} in (0, 1)`),
  ],
);

export const playerQuotes = pgTable(
  "player_quotes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id),
    strategyVersionId: uuid("strategy_version_id")
      .notNull()
      .references(() => valuationStrategyVersions.id),
    individualScore: numeric("individual_score", { precision: 8, scale: 6 }).notNull(),
    teamScore: numeric("team_score", { precision: 8, scale: 6 }),
    finalScore: numeric("final_score", { precision: 8, scale: 6 }).notNull(),
    quoteValue: numeric("quote_value", { precision: 10, scale: 2 }).notNull(),
    unit: varchar("unit", { length: 30 }).notNull().default("CREDIT_PER_TOKEN"),
    calculatedAt: timestamp("calculated_at", { withTimezone: true }).notNull().defaultNow(),
    contextUpdateId: uuid("context_update_id").references(() => competitionContextUpdates.id),
    explanation: jsonb("explanation").notNull(),
    turnId: uuid("turn_id").references(() => batchTurns.id),
  },
  (table) => [
    check(
      "chk_player_quote_final_score",
      sql`${table.finalScore} >= 0 and ${table.finalScore} <= 1`,
    ),
    check("chk_player_quote_value", sql`${table.quoteValue} >= 1 and ${table.quoteValue} <= 100`),
    index("idx_player_quotes_player_date").on(table.playerId, table.calculatedAt),
    index("idx_player_quotes_strategy_player_date").using(
      "btree",
      table.strategyVersionId,
      table.playerId,
      sql`${table.calculatedAt} DESC`,
      sql`${table.id} DESC`,
    ),
    uniqueIndex("uq_player_quotes_turn_player")
      .on(table.turnId, table.playerId)
      .where(sql`${table.turnId} is not null`),
  ],
);

export const batchTurns = pgTable(
  "batch_turns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    process: varchar("process", { length: 30 }).notNull(),
    origin: varchar("origin", { length: 20 }).notNull(),
    scheduledLocal: varchar("scheduled_local", { length: 32 }).notNull(),
    timezone: varchar("timezone", { length: 100 }).notNull(),
    scheduledFor: timestamp("scheduled_for", { withTimezone: true }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("PENDING"),
    correlationId: varchar("correlation_id", { length: 100 }).notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }),
    finishedAt: timestamp("finished_at", { withTimezone: true }),
    processedCount: integer("processed_count").notNull().default(0),
    succeededCount: integer("succeeded_count").notNull().default(0),
    rejectedCount: integer("rejected_count").notNull().default(0),
    reasonCode: varchar("reason_code", { length: 80 }),
  },
  (table) => [
    uniqueIndex("uq_batch_turn_scheduled_process_time")
      .on(table.process, table.scheduledFor)
      .where(sql`${table.origin} = 'SCHEDULED'`),
    index("idx_batch_turn_status_process").on(table.status, table.process),
  ],
);

export const rankingPublicationRevision = pgTable(
  "ranking_publication_revision",
  {
    id: integer("id").primaryKey(),
    revision: bigint("revision", { mode: "number" }).notNull().default(0),
  },
  (table) => [check("chk_ranking_publication_revision_singleton", sql`${table.id} = 1`)],
);

export const p2pOffers = pgTable(
  "p2p_offers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sellerId: uuid("seller_id")
      .notNull()
      .references(() => users.id),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id),
    quantity: integer("quantity").notNull(),
    unitPrice: numeric("unit_price", { precision: 12, scale: 2 }).notNull(),
    status: varchar("status", { length: 20 }).notNull().default("OPEN"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    check("chk_p2p_offer_quantity", sql`${table.quantity} > 0`),
    check("chk_p2p_offer_price", sql`${table.unitPrice} > 0`),
    check(
      "chk_p2p_offer_status",
      sql`${table.status} in ('OPEN', 'FILLED', 'CANCELLED')`,
    ),
    index("idx_p2p_offers_status_player_date").on(
      table.status,
      table.playerId,
      table.createdAt,
    ),
    index("idx_p2p_offers_seller_status_date").on(
      table.sellerId,
      table.status,
      table.createdAt,
    ),
  ],
);

export const marketOperations = pgTable(
  "market_operations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    type: varchar("type", { length: 10 }).notNull(),
    investorId: uuid("investor_id")
      .notNull()
      .references(() => users.id),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id),
    quoteId: uuid("quote_id").references(() => playerQuotes.id),
    buyerId: uuid("buyer_id").references(() => users.id),
    sellerId: uuid("seller_id").references(() => users.id),
    offerId: uuid("offer_id").references(() => p2pOffers.id),
    quoteValue: numeric("quote_value", { precision: 10, scale: 2 }).notNull(),
    quantity: integer("quantity").notNull(),
    total: numeric("total", { precision: 12, scale: 2 }).notNull(),
    unit: varchar("unit", { length: 30 }).notNull().default("CREDIT_PER_TOKEN"),
    correlationId: varchar("correlation_id", { length: 100 }),
    idempotencyKey: varchar("idempotency_key", { length: 100 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check("chk_market_operation_type", sql`${table.type} in ('BUY', 'SELL')`),
    check("chk_market_operation_quantity", sql`${table.quantity} > 0`),
    check("chk_market_operation_quote", sql`${table.quoteValue} >= 0`),
    check("chk_market_operation_total", sql`${table.total} > 0`),
    index("idx_market_operations_investor_date").on(table.investorId, table.createdAt),
    index("idx_market_operations_player_date").on(table.playerId, table.createdAt),
    index("idx_market_operations_buyer_date").on(table.buyerId, table.createdAt),
    index("idx_market_operations_seller_date").on(table.sellerId, table.createdAt),
    uniqueIndex("uq_market_operations_offer").on(table.offerId),
    uniqueIndex("uq_market_operations_investor_idempotency").on(
      table.investorId,
      table.idempotencyKey,
    ),
  ],
);

export const financialAuditRecords = pgTable(
  "financial_audit_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    operationId: uuid("operation_id")
      .notNull()
      .references(() => marketOperations.id),
    actorUserId: uuid("actor_user_id")
      .notNull()
      .references(() => users.id),
    action: varchar("action", { length: 50 }).notNull(),
    previousState: jsonb("previous_state").notNull(),
    newState: jsonb("new_state").notNull(),
    correlationId: varchar("correlation_id", { length: 100 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("uq_financial_audit_operation").on(table.operationId),
    check(
      "chk_financial_audit_action",
      sql`${table.action} in ('TOKEN_BUY', 'TOKEN_SELL', 'P2P_TRADE')`,
    ),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type NewUserRow = typeof users.$inferInsert;
export type PlayerRow = typeof players.$inferSelect;
export type NewPlayerRow = typeof players.$inferInsert;
export type TokenHoldingRow = typeof tokenHoldings.$inferSelect;
export type ValuationStrategyVersionRow = typeof valuationStrategyVersions.$inferSelect;
export type PlayerQuoteRow = typeof playerQuotes.$inferSelect;
export type MarketOperationRow = typeof marketOperations.$inferSelect;
export type FinancialAuditRecordRow = typeof financialAuditRecords.$inferSelect;
export type P2POfferRow = typeof p2pOffers.$inferSelect;
