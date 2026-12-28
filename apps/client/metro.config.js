const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

config.resolver.resolveRequest = (context, name, platform) => {
  // Better Auth's endpoints also run here (@steward/auth-sync). Phones have no
  // node:async_hooks, so give them the version that browsers get.
  if (name === '@better-auth/core/async_hooks')
    context = { ...context, unstable_conditionNames: ['browser', 'import'] }
  // Some of what uses three asks for its CommonJS build, which only runs in Node.
  if (name === 'three') context = { ...context, isESMImport: true }
  return context.resolveRequest(context, name, platform)
}

module.exports = config
