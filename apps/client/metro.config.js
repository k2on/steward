const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

// Better Auth's endpoints also run here (@steward/auth-sync). Phones have no
// node:async_hooks, so give them the version that browsers get.
config.resolver.resolveRequest = (context, name, platform) =>
  context.resolveRequest(
    name === '@better-auth/core/async_hooks'
      ? { ...context, unstable_conditionNames: ['browser', 'import'] }
      : context,
    name,
    platform,
  )

module.exports = config
