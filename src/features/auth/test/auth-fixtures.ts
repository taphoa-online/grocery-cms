import type { AdminAccount, Session } from "../lib/types"

export function makeAccount(
  overrides: Partial<AdminAccount> = {}
): AdminAccount {
  return {
    email: "an@taphoa.vn",
    displayName: "Nguyen An",
    role: "ADMIN",
    ...overrides,
  }
}

export function makeTokenResponse(
  overrides: {
    accessToken?: string
    expiresIn?: number
    account?: Partial<AdminAccount>
  } = {}
) {
  return {
    accessToken: overrides.accessToken ?? "token-1",
    tokenType: "Bearer",
    expiresIn: overrides.expiresIn ?? 300,
    account: makeAccount(overrides.account),
  }
}

export function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    accessToken: "token-1",
    account: makeAccount(),
    expiresAt: Date.now() + 300_000,
    lifetimeMs: 300_000,
    ...overrides,
  }
}
