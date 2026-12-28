-- Better Auth still wants its table, but it is no longer synced: see synced.ts.
ALTER TABLE "public"."invitation" SET SCHEMA "auth";
--> statement-breakpoint
-- Only invitations were emailed. If any are left they are kept.
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM "auth"."email_outbox") THEN
		DROP TABLE "auth"."email_outbox";
	END IF;
END $$;
