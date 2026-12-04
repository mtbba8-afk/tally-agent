// Stand-in for `cloudflare:workers` when the app runs under Next.js.
// The Cloudflare build does not use this file. `env.DB` stays empty here,
// so the ledger keeps using the local JSON file.
export const env: { DB?: undefined } = {};
