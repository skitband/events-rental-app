type PostgrestLikeError = { code?: string; message?: string };

const DEFAULT_MESSAGES: Record<string, string> = {
  "23505": "A record with the same value already exists.",
  "23503": "This record is used elsewhere and can't be deleted.",
  "23514": "That change breaks a data rule.",
  "22P02": "Invalid value.",
  PGRST116: "Record not found.",
};

/** Turns Supabase/Postgres errors into short, readable messages. */
export function friendlyError(err: unknown, overrides: Record<string, string> = {}) {
  const e = err as PostgrestLikeError | null;
  const code = e?.code;
  if (code && overrides[code]) return overrides[code];
  if (code && DEFAULT_MESSAGES[code]) return DEFAULT_MESSAGES[code];
  return e?.message || "Something went wrong. Please try again.";
}

export function isNotFound(err: unknown) {
  const code = (err as PostgrestLikeError | null)?.code;
  return code === "PGRST116" || code === "22P02";
}
