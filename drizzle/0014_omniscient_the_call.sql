DROP TABLE "subscriptions" CASCADE;--> statement-breakpoint
ALTER TABLE "trades" ADD COLUMN "fee" numeric(10, 2) DEFAULT '0';--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "plan";--> statement-breakpoint
DROP TYPE "public"."user_plan";