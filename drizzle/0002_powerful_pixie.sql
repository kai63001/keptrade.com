ALTER TABLE "portfolios" ALTER COLUMN "broker" SET DATA TYPE varchar(100);--> statement-breakpoint
ALTER TABLE "portfolios" ALTER COLUMN "broker" SET DEFAULT 'demo';--> statement-breakpoint
DROP TYPE "public"."broker";