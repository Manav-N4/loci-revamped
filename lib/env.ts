// Server-only, read at request time. Never throws on a missing key.
export function sarvamKey(): string | null {
  const k = process.env.SARVAM_API_KEY?.trim();
  return k ? k : null;
}

export function keyStatus() {
  return { sarvam: sarvamKey() ? ("set" as const) : ("not set" as const) };
}
