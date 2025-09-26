ALTER TABLE "playbooks" ADD COLUMN "trading_rules" text;--> statement-breakpoint
ALTER TABLE "playbooks" DROP COLUMN "setup";--> statement-breakpoint
ALTER TABLE "playbooks" DROP COLUMN "entry_rules";--> statement-breakpoint
ALTER TABLE "playbooks" DROP COLUMN "exit_rules";--> statement-breakpoint
ALTER TABLE "playbooks" DROP COLUMN "risk_management";--> statement-breakpoint
ALTER TABLE "playbooks" DROP COLUMN "notes";