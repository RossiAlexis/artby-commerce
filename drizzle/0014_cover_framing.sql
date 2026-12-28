ALTER TABLE "site_settings" ALTER COLUMN "cover_focus_x" SET DATA TYPE real;--> statement-breakpoint
ALTER TABLE "site_settings" ALTER COLUMN "cover_focus_x" SET DEFAULT 50;--> statement-breakpoint
ALTER TABLE "site_settings" ALTER COLUMN "cover_focus_y" SET DATA TYPE real;--> statement-breakpoint
ALTER TABLE "site_settings" ALTER COLUMN "cover_focus_y" SET DEFAULT 50;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "cover_zoom" real DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "cover_mobile_focus_x" real DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "cover_mobile_focus_y" real DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "site_settings" ADD COLUMN "cover_mobile_zoom" real DEFAULT 1 NOT NULL;--> statement-breakpoint
UPDATE "site_settings" SET "cover_mobile_focus_x" = "cover_focus_x", "cover_mobile_focus_y" = "cover_focus_y";
