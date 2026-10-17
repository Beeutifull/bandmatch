/**
 * Koji OAuth provajderi su podešeni. Auth.js v5 čita AUTH_GOOGLE_ID/SECRET i
 * AUTH_FACEBOOK_ID/SECRET; bez njih dugme vodi na grešku, pa se i ne prikazuje.
 */
export function configuredOAuth() {
  return {
    google: Boolean(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET),
    facebook: Boolean(process.env.AUTH_FACEBOOK_ID && process.env.AUTH_FACEBOOK_SECRET),
  };
}

export type OAuthAvailability = ReturnType<typeof configuredOAuth>;
