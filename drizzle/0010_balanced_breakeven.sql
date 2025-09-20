ALTER TABLE "user_preferences" ADD COLUMN "breakeven_type" text DEFAULT 'amount' NOT NULL;
--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "breakeven_from" numeric(10, 2) DEFAULT '-10.00' NOT NULL;
--> statement-breakpoint
ALTER TABLE "user_preferences" ADD COLUMN "breakeven_to" numeric(10, 2) DEFAULT '10.00' NOT NULL;
