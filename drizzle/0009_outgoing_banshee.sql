CREATE TABLE "trade_playbooks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"trade_id" uuid NOT NULL,
	"playbook_id" uuid NOT NULL,
	"rule_completions" text,
	"overall_compliance" boolean,
	"compliance_notes" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "trade_psychology" DROP CONSTRAINT "trade_psychology_playbook_id_playbooks_id_fk";
--> statement-breakpoint
ALTER TABLE "trade_playbooks" ADD CONSTRAINT "trade_playbooks_trade_id_trades_id_fk" FOREIGN KEY ("trade_id") REFERENCES "public"."trades"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_playbooks" ADD CONSTRAINT "trade_playbooks_playbook_id_playbooks_id_fk" FOREIGN KEY ("playbook_id") REFERENCES "public"."playbooks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trade_psychology" DROP COLUMN "playbook_id";--> statement-breakpoint
ALTER TABLE "trade_psychology" DROP COLUMN "rule_completion_data";