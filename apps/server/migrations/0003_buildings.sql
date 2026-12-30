CREATE TABLE "building" (
	"id" text PRIMARY KEY NOT NULL,
	"organization_id" text NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "floor" (
	"id" text PRIMARY KEY NOT NULL,
	"building_id" text NOT NULL,
	"name" text NOT NULL,
	"elevation" integer NOT NULL,
	"height" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "room" (
	"id" text PRIMARY KEY NOT NULL,
	"building_id" text NOT NULL,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "room_outline" (
	"room_id" text NOT NULL,
	"floor_id" text NOT NULL,
	"points" jsonb NOT NULL,
	CONSTRAINT "room_outline_room_id_floor_id_pk" PRIMARY KEY("room_id","floor_id")
);
--> statement-breakpoint
CREATE TABLE "wall" (
	"id" text PRIMARY KEY NOT NULL,
	"floor_id" text NOT NULL,
	"x1" integer NOT NULL,
	"y1" integer NOT NULL,
	"x2" integer NOT NULL,
	"y2" integer NOT NULL,
	"thickness" integer NOT NULL,
	"height" integer
);
--> statement-breakpoint
ALTER TABLE "building" ADD CONSTRAINT "building_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "floor" ADD CONSTRAINT "floor_building_id_building_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."building"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room" ADD CONSTRAINT "room_building_id_building_id_fk" FOREIGN KEY ("building_id") REFERENCES "public"."building"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_outline" ADD CONSTRAINT "room_outline_room_id_room_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."room"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "room_outline" ADD CONSTRAINT "room_outline_floor_id_floor_id_fk" FOREIGN KEY ("floor_id") REFERENCES "public"."floor"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wall" ADD CONSTRAINT "wall_floor_id_floor_id_fk" FOREIGN KEY ("floor_id") REFERENCES "public"."floor"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "building_organization_id_index" ON "building" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "floor_building_id_index" ON "floor" USING btree ("building_id");--> statement-breakpoint
CREATE INDEX "room_building_id_index" ON "room" USING btree ("building_id");--> statement-breakpoint
CREATE INDEX "room_outline_floor_id_index" ON "room_outline" USING btree ("floor_id");--> statement-breakpoint
CREATE INDEX "wall_floor_id_index" ON "wall" USING btree ("floor_id");