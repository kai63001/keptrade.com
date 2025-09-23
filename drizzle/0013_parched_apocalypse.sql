ALTER TABLE "subscriptions" ALTER COLUMN "plan" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "plan" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "plan" SET DEFAULT 'FREE'::text;--> statement-breakpoint
DROP TYPE "public"."user_plan";--> statement-breakpoint
CREATE TYPE "public"."user_plan" AS ENUM('FREE', 'STARTER', 'PRO');--> statement-breakpoint
ALTER TABLE "subscriptions" ALTER COLUMN "plan" SET DATA TYPE "public"."user_plan" USING "plan"::"public"."user_plan";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "plan" SET DEFAULT 'FREE'::"public"."user_plan";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "plan" SET DATA TYPE "public"."user_plan" USING "plan"::"public"."user_plan";--> statement-breakpoint
ALTER TABLE "trades" DROP COLUMN "notes";