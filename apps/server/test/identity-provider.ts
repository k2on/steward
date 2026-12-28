// The least of an OpenID provider: signs in whoever asks, as `person`.
export function startIdentityProvider(person: { sub: string; name: string; email: string }) {
  const keys = crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const nonces = new Map<string, string | null>()
  const base64 = (data: unknown) => Buffer.from(JSON.stringify(data)).toString('base64url')

  const server = Bun.serve({
    port: 0,
    async fetch(request): Promise<Response> {
      const url = new URL(request.url)
      const { publicKey, privateKey } = await keys
      switch (url.pathname) {
        case '/.well-known/openid-configuration':
          return Response.json({
            issuer,
            authorization_endpoint: `${issuer}/authorize`,
            token_endpoint: `${issuer}/token`,
            userinfo_endpoint: `${issuer}/userinfo`,
            jwks_uri: `${issuer}/jwks`,
            response_types_supported: ['code'],
            subject_types_supported: ['public'],
            id_token_signing_alg_values_supported: ['ES256'],
          })
        case '/jwks':
          return Response.json({
            keys: [{ ...(await crypto.subtle.exportKey('jwk', publicKey)), kid: 'k', alg: 'ES256', use: 'sig' }],
          })
        case '/authorize': {
          const code = crypto.randomUUID()
          nonces.set(code, url.searchParams.get('nonce'))
          const back = new URL(url.searchParams.get('redirect_uri')!)
          back.searchParams.set('code', code)
          back.searchParams.set('state', url.searchParams.get('state')!)
          return Response.redirect(back.href)
        }
        case '/token': {
          const code = new URLSearchParams(await request.text()).get('code')!
          if (!nonces.has(code)) return Response.json({ error: 'invalid_grant' }, { status: 400 })
          const now = Math.floor(Date.now() / 1000)
          const nonce = nonces.get(code) ?? undefined
          const claims = { ...person, email_verified: true, iss: issuer, aud: 'steward', iat: now, exp: now + 300, nonce }
          const unsigned = `${base64({ alg: 'ES256', kid: 'k' })}.${base64(claims)}`
          const signature = await crypto.subtle.sign(
            { name: 'ECDSA', hash: 'SHA-256' },
            privateKey,
            new TextEncoder().encode(unsigned),
          )
          return Response.json({
            access_token: code,
            token_type: 'Bearer',
            expires_in: 300,
            id_token: `${unsigned}.${Buffer.from(signature).toString('base64url')}`,
          })
        }
        case '/userinfo':
          return Response.json({ ...person, email_verified: true })
      }
      return new Response(null, { status: 404 })
    },
  })
  const issuer: string = `http://localhost:${server.port}`
  return { issuer, stop: () => server.stop(true) }
}
