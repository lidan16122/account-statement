/** ISO 4217 codes the app knows by symbol. Other three-letter ISO codes pass through unchanged. */
export const Currency = {
  ILS: 'ILS',
  USD: 'USD',
  EUR: 'EUR',
  GBP: 'GBP',
} as const;

export type KnownCurrency = (typeof Currency)[keyof typeof Currency];

/** Card issuers the app can parse. */
export const Issuer = {
  Isracard: 'isracard',
} as const;

export type Issuer = (typeof Issuer)[keyof typeof Issuer];
