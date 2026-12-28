-- Nothing uses tasks any more. A table that has some is kept, but no longer published.
DO $$ BEGIN
	IF NOT EXISTS (SELECT 1 FROM "public"."task") THEN
		DROP TABLE "public"."task";
	END IF;
END $$;
