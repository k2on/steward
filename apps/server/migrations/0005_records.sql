CREATE TABLE "item" (
	"id" text PRIMARY KEY NOT NULL,
	"building_id" text NOT NULL,
	"floor_id" text NOT NULL,
	"room_id" text NOT NULL,
	"wall_id" text
);
--> statement-breakpoint
CREATE TABLE "record" (
	"id" text PRIMARY KEY NOT NULL,
	"item_id" text NOT NULL,
	"type" text NOT NULL,
	"date" text NOT NULL,
	"cost" integer,
	"supplier" text NOT NULL,
	"note" text NOT NULL,
	"details" jsonb NOT NULL,
	"created_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "item_building_id_building_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."building"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "item_floor_id_floor_id_fk" FOREIGN KEY ("floor_id") REFERENCES "public"."floor"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "item_room_id_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."room"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "item_wall_id_wall_id_fk" FOREIGN KEY ("wall_id") REFERENCES "public"."wall"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "record" ADD CONSTRAINT "record_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "item_building_id_index" ON "item" USING btree ("building_id");--> statement-breakpoint
CREATE INDEX "item_floor_id_index" ON "item" USING btree ("floor_id");--> statement-breakpoint
CREATE INDEX "item_room_id_index" ON "item" USING btree ("room_id");--> statement-breakpoint
CREATE INDEX "item_wall_id_index" ON "item" USING btree ("wall_id");--> statement-breakpoint
CREATE INDEX "record_item_id_index" ON "record" USING btree ("item_id");