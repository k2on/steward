import type { OrganizationOptions } from 'better-auth/plugins/organization'

/**
 * What decides who may do what in an organization. Shared, because the device
 * runs the same endpoints as the server.
 */
export const organizationOptions = {
  requireEmailVerificationOnInvitation: true,
} satisfies OrganizationOptions
