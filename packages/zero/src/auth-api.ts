import { defineAuthApi } from '@steward/auth-sync'
import { localAuth } from '@steward/auth-sync/local'
import { organization } from 'better-auth/plugins/organization'
import { endpoints } from './auth-endpoints.gen'
import { schema } from './schema.gen'

/** How each of Better Auth's endpoints runs: see @steward/auth-sync. */
export const authApi = defineAuthApi(endpoints, {
  // The profile
  updateUser: 'optimistic',

  // Organizations. Creating, switching and leaving change the session too.
  createOrganization: 'remote',
  deleteOrganization: 'remote',
  setActiveOrganization: 'remote',
  leaveOrganization: 'remote',
  updateOrganization: 'optimistic',
  listOrganizations: 'query',
  getFullOrganization: 'remote', // has the invitations too
  getOrganization: 'remote',
  checkOrganizationSlug: 'remote',
  hasPermission: 'remote',

  // Members
  updateMemberRole: 'optimistic',
  removeMember: 'optimistic',
  listMembers: 'query',
  getActiveMember: 'remote',
  getActiveMemberRole: 'remote',

  // Invitations: switched off, see auth.ts of the server.
  createInvitation: 'server',
  acceptInvitation: 'server',
  cancelInvitation: 'server',
  rejectInvitation: 'server',
  listInvitations: 'server',
  listUserInvitations: 'server',
  getInvitation: 'server',

  // Sessions, sign-in and secrets
  getSession: 'remote',
  updateSession: 'remote',
  listSessions: 'remote',
  revokeSession: 'remote',
  revokeSessions: 'remote',
  revokeOtherSessions: 'remote',
  signInSocial: 'remote',
  signInEmail: 'remote',
  signUpEmail: 'remote',
  signOut: 'remote',
  verifyEmail: 'remote',
  sendVerificationEmail: 'remote',
  requestPasswordReset: 'remote',
  requestPasswordResetCallback: 'remote',
  resetPassword: 'remote',
  changePassword: 'remote',
  changeEmail: 'remote',
  deleteUser: 'remote',
  deleteUserCallback: 'remote',
  linkSocialAccount: 'remote',
  unlinkAccount: 'remote',
  listUserAccounts: 'remote',
  accountInfo: 'remote',
  getAccessToken: 'remote',
  refreshToken: 'remote',

  callbackOAuth: 'server',
  expoAuthorizationProxy: 'server',
  setPassword: 'server',
  verifyPassword: 'server',
  addMember: 'server',
  ok: 'server',
  error: 'server',
})

export const authOnDevice = localAuth({
  schema,
  options: { plugins: [organization()] },
  user: ctx => ({ id: ctx.userId, email: ctx.email, emailVerified: ctx.emailVerified }),
})
