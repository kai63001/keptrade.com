CREATE TYPE "public"."trader_type" AS ENUM('day_trade', 'swing_trade', 'position_trade', 'scalping', 'algorithmic');--> statement-breakpoint
ALTER TABLE "portfolios" ALTER COLUMN "leverage" SET DEFAULT 0;--> statement-breakpoint
ALTER TABLE "portfolios" ADD COLUMN "trader_types" text;--> statement-breakpoint
ALTER TABLE "portfolios" ADD COLUMN "profit_target_per_day" numeric(15, 2);--> statement-breakpoint
ALTER TABLE "portfolios" ADD COLUMN "max_loss_per_day" numeric(15, 2);--> statement-breakpoint
ALTER TABLE "portfolios" ADD COLUMN "max_entries_per_day" integer;