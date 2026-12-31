import { relations } from 'drizzle-orm'
import { index, integer, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'
import { organization } from './auth.gen'

// After a change here or to the auth config: bun run db:generate

// Better Auth's own tables, as its generator writes them.
export * from './auth.gen'

// Buildings. Lengths are whole millimetres. x and y are the same for all floors of a
// building: from its middle, y down as on a plan.

export const building = pgTable(
  'building',
  {
    id: text().primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    name: text().notNull(),
  },
  t => [index().on(t.organizationId)],
)

export const floor = pgTable(
  'floor',
  {
    id: text().primaryKey(),
    buildingId: text('building_id')
      .notNull()
      .references(() => building.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    /** How high it lies above the ground. */
    elevation: integer().notNull(),
    height: integer().notNull(),
  },
  t => [index().on(t.buildingId)],
)

export const wall = pgTable(
  'wall',
  {
    id: text().primaryKey(),
    floorId: text('floor_id')
      .notNull()
      .references(() => floor.id, { onDelete: 'cascade' }),
    x1: integer().notNull(),
    y1: integer().notNull(),
    x2: integer().notNull(),
    y2: integer().notNull(),
    thickness: integer().notNull(),
    /** If it isn't that of the floor. */
    height: integer(),
  },
  t => [index().on(t.floorId)],
)

export const room = pgTable(
  'room',
  {
    id: text().primaryKey(),
    buildingId: text('building_id')
      .notNull()
      .references(() => building.id, { onDelete: 'cascade' }),
    name: text().notNull(),
  },
  t => [index().on(t.buildingId)],
)

/** The shape of a room on a floor. A room that is two floors high has two. */
export const roomOutline = pgTable(
  'room_outline',
  {
    roomId: text('room_id')
      .notNull()
      .references(() => room.id, { onDelete: 'cascade' }),
    floorId: text('floor_id')
      .notNull()
      .references(() => floor.id, { onDelete: 'cascade' }),
    points: jsonb().$type<[x: number, y: number][]>().notNull(),
  },
  t => [primaryKey({ columns: [t.roomId, t.floorId] }), index().on(t.floorId)],
)

/**
 * A solid part of the outside, such as a roof: from one outline up to another with as many
 * points, which may lie on each other for a ridge or a tip.
 */
export const part = pgTable(
  'part',
  {
    id: text().primaryKey(),
    buildingId: text('building_id')
      .notNull()
      .references(() => building.id, { onDelete: 'cascade' }),
    name: text().notNull(),
    elevation: integer().notNull(),
    height: integer().notNull(),
    base: jsonb().$type<[x: number, y: number][]>().notNull(),
    /** If it isn't that of the base. */
    top: jsonb().$type<[x: number, y: number][]>(),
  },
  t => [index().on(t.buildingId)],
)

/**
 * Something that is looked after, with a history: a part of the outside, or in a room of a floor
 * a side of a wall, or what one walks on.
 */
export const item = pgTable(
  'item',
  {
    id: text().primaryKey(),
    buildingId: text('building_id')
      .notNull()
      .references(() => building.id, { onDelete: 'cascade' }),
    partId: text('part_id').references(() => part.id, { onDelete: 'cascade' }),
    floorId: text('floor_id').references(() => floor.id, { onDelete: 'cascade' }),
    roomId: text('room_id').references(() => room.id, { onDelete: 'cascade' }),
    /** The wall, on the side of the room. Without one, it is what one walks on. */
    wallId: text('wall_id').references(() => wall.id, { onDelete: 'cascade' }),
    /** How long it is expected to last, once replaced (or painted, for a wall). */
    lifeYears: integer('life_years'),
  },
  t => [
    index().on(t.buildingId),
    index().on(t.partId),
    index().on(t.floorId),
    index().on(t.roomId),
    index().on(t.wallId),
  ],
)

/** What was done to an item. */
export const record = pgTable(
  'record',
  {
    id: text().primaryKey(),
    itemId: text('item_id')
      .notNull()
      .references(() => item.id, { onDelete: 'cascade' }),
    type: text().notNull(),
    /** As much of it as is known: 2024, 2024-03 or 2024-03-15. */
    date: text().notNull(),
    /** In cents. */
    cost: integer(),
    supplier: text().notNull(),
    note: text().notNull(),
    /** What only some types have, such as a colour. */
    details: jsonb().$type<{ [field: string]: string }>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  t => [index().on(t.itemId)],
)

export const buildingRelations = relations(building, ({ one, many }) => ({
  organization: one(organization, { fields: [building.organizationId], references: [organization.id] }),
  floors: many(floor),
  rooms: many(room),
  parts: many(part),
  items: many(item),
}))
export const floorRelations = relations(floor, ({ one, many }) => ({
  building: one(building, { fields: [floor.buildingId], references: [building.id] }),
  walls: many(wall),
  outlines: many(roomOutline),
}))
export const wallRelations = relations(wall, ({ one }) => ({
  floor: one(floor, { fields: [wall.floorId], references: [floor.id] }),
}))
export const roomRelations = relations(room, ({ one, many }) => ({
  building: one(building, { fields: [room.buildingId], references: [building.id] }),
  outlines: many(roomOutline),
}))
export const partRelations = relations(part, ({ one }) => ({
  building: one(building, { fields: [part.buildingId], references: [building.id] }),
}))
export const itemRelations = relations(item, ({ one, many }) => ({
  building: one(building, { fields: [item.buildingId], references: [building.id] }),
  records: many(record),
}))
export const recordRelations = relations(record, ({ one }) => ({
  item: one(item, { fields: [record.itemId], references: [item.id] }),
}))
export const roomOutlineRelations = relations(roomOutline, ({ one }) => ({
  room: one(room, { fields: [roomOutline.roomId], references: [room.id] }),
  floor: one(floor, { fields: [roomOutline.floorId], references: [floor.id] }),
}))
