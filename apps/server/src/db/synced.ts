// What may leave the server: publication.ts publishes just this to zero-cache.
// Better Auth's tables that aren't listed are kept in a schema of their own
// besides (scripts/generate.ts).
// Who gets which rows is up to packages/zero/src/queries.ts.
export const synced = {
  user: { id: true, name: true, email: true, image: true },
  organization: { id: true, name: true, slug: true, logo: true, metadata: true, createdAt: true },
  member: { id: true, organizationId: true, userId: true, role: true, createdAt: true },
  building: { id: true, organizationId: true, name: true },
  floor: { id: true, buildingId: true, name: true, elevation: true, height: true },
  // biome-ignore format: a line each
  wall: { id: true, floorId: true, x1: true, y1: true, x2: true, y2: true, thickness: true, height: true },
  room: { id: true, buildingId: true, name: true },
  part: { id: true, buildingId: true, name: true, elevation: true, height: true, base: true, top: true },
  // biome-ignore format: a line each
  item: { id: true, buildingId: true, partId: true, floorId: true, roomId: true, wallId: true, lifeYears: true },
  // biome-ignore format: a line each
  record: { id: true, itemId: true, type: true, date: true, cost: true, supplier: true, note: true, details: true, createdAt: true },
  roomOutline: { roomId: true, floorId: true, points: true },
} as const
