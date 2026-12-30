CREATE TABLE "part" (
	"id" text PRIMARY KEY NOT NULL,
	"building_id" text NOT NULL,
	"name" text NOT NULL,
	"elevation" integer NOT NULL,
	"height" integer NOT NULL,
	"base" jsonb NOT NULL,
	"top" jsonb
);
--> statement-breakpoint
ALTER TABLE "part" ADD CONSTRAINT "part_building_id_building_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."building"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "part_building_id_index" ON "part" USING btree ("building_id");