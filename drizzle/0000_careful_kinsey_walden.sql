CREATE TYPE "public"."broker" AS ENUM('binance', 'bybit', 'coinbase', 'kraken', 'demo');--> statement-breakpoint
CREATE TYPE "public"."close_type" AS ENUM('manual', 'target', 'stop_loss', 'time_based');--> statement-breakpoint
CREATE TYPE "public"."portfolio_status" AS ENUM('Active', 'Inactive', 'Demo');--> statement-breakpoint
CREATE TYPE "public"."trade_status" AS ENUM('open', 'closed', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."trade_type" AS ENUM('buy', 'sell');--> statement-breakpoint
CREATE TABLE "manual_closes" (
	"id" serial PRIMARY KEY NOT NULL,
	"trade_id" integer NOT NULL,
	"close_price" numeric(15, 8) NOT NULL,
	"quantity" numeric(15, 8) NOT NULL,
	"percentage" numeric(5, 2) NOT NULL,
	"pnl" numeric(15, 2) NOT NULL,
	"pnl_percentage" numeric(8, 4),
	"reason" varchar(100),
	"notes" text,
	"close_date" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "portfolios" (
	"id" serial PRIMARY KEY NOT NULL,
	"clerk_user_id" text NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"currency" varchar(10) DEFAULT 'USD' NOT NULL,
	"initial_balance" numeric(15, 2) DEFAULT '0' NOT NULL,
	"current_balance" numeric(15, 2) DEFAULT '0' NOT NULL,
	"total_pnl" numeric(15, 2) DEFAULT '0' NOT NULL,
	"total_trades" integer DEFAULT 0 NOT NULL,
	"win_rate" numeric(5, 2) DEFAULT '0',
	"broker" "broker" DEFAULT 'demo' NOT NULL,
	"leverage" integer DEFAULT 1 NOT NULL,
	"risk_percentage" numeric(5, 2) DEFAULT '2.00',
	"status" "portfolio_status" DEFAULT 'Active' NOT NULL,
	"is_default" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "strategies" (
	"id" serial PRIMARY KEY NOT NULL,
	"clerk_user_id" text NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"rules" text,
	"win_rate" numeric(5, 2),
	"avg_risk_reward" numeric(8, 2),
	"total_trades" integer DEFAULT 0,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trade_entries" (
	"id" serial PRIMARY KEY NOT NULL,
	"trade_id" integer NOT NULL,
	"entry_price" numeric(15, 8) NOT NULL,
	"quantity" numeric(15, 8) NOT NULL,
	"percentage" numeric(5, 2),
	"entry_date" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trade_images" (
	"id" serial PRIMARY KEY NOT NULL,
	"trade_id" integer NOT NULL,
	"image_url" varchar(500) NOT NULL,
	"image_type" varchar(50),
	"description" text,
	"file_size" integer,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trade_notes" (
	"id" serial PRIMARY KEY NOT NULL,
	"trade_id" integer NOT NULL,
	"note_type" varchar(50) NOT NULL,
	"content" text NOT NULL,
	"is_important" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trade_targets" (
	"id" serial PRIMARY KEY NOT NULL,
	"trade_id" integer NOT NULL,
	"target_price" numeric(15, 8) NOT NULL,
	"target_percentage" numeric(5, 2),
	"is_hit" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trades" (
	"id" serial PRIMARY KEY NOT NULL,
	"portfolio_id" integer NOT NULL,
	"symbol" varchar(50) NOT NULL,
	"trade_type" "trade_type" NOT NULL,
	"entry_price" numeric(15, 8) NOT NULL,
	"exit_price" numeric(15, 8),
	"quantity" numeric(15, 8) NOT NULL,
	"pnl" numeric(15, 2),
	"pnl_percentage" numeric(8, 4),
	"fee" numeric(15, 2) DEFAULT '0' NOT NULL,
	"status" "trade_status" DEFAULT 'open' NOT NULL,
	"close_type" "close_type",
	"is_manual_close" boolean DEFAULT false NOT NULL,
	"stop_loss" numeric(15, 8),
	"take_profit" numeric(15, 8),
	"risk_amount" numeric(15, 2),
	"risk_percentage" numeric(5, 2),
	"risk_reward_ratio" numeric(8, 2),
	"entry_date" timestamp DEFAULT now() NOT NULL,
	"exit_date" timestamp,
	"notes" text,
	"tags" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "manual_closes" ADD CONSTRAINT "manual_closes_trade_id_trades_id_fk" FOREIGN KEY ("trade_id") REFERENCES "public"."trades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_entries" ADD CONSTRAINT "trade_entries_trade_id_trades_id_fk" FOREIGN KEY ("trade_id") REFERENCES "public"."trades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_images" ADD CONSTRAINT "trade_images_trade_id_trades_id_fk" FOREIGN KEY ("trade_id") REFERENCES "public"."trades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_notes" ADD CONSTRAINT "trade_notes_trade_id_trades_id_fk" FOREIGN KEY ("trade_id") REFERENCES "public"."trades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_targets" ADD CONSTRAINT "trade_targets_trade_id_trades_id_fk" FOREIGN KEY ("trade_id") REFERENCES "public"."trades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trades" ADD CONSTRAINT "trades_portfolio_id_portfolios_id_fk" FOREIGN KEY ("portfolio_id") REFERENCES "public"."portfolios"("id") ON DELETE cascade ON UPDATE no action;