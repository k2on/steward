ALTER TABLE "item" ALTER COLUMN "floor_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "item" ALTER COLUMN "room_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "item" ADD COLUMN "part_id" text;--> statement-breakpoint
ALTER TABLE "item" ADD CONSTRAINT "item_part_id_part_id_fk" FOREIGN KEY ("part_id") REFERENCES "public"."part"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "item_part_id_index" ON "item" USING btree ("part_id");