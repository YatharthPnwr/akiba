/** Absolute base for links we send out (previews, email): APP_URL if set, else Vercel's production URL. */
export function siteUrl(): URL {
  if (process.env.APP_URL) return new URL(process.env.APP_URL);
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
  return new URL("http://localhost:3000");
}
