/**
 * Normalises FIREBASE_PRIVATE_KEY so it works however it was pasted:
 *   1. one line with literal \n          "-----BEGIN...\nABC\n-----END..."
 *   2. real multi-line (inside quotes)    (what Vercel / the JSON file show)
 *   3. wrapped in extra quotes
 *   4. base64 of the whole PEM            (handy for CI)
 * and fails early with a clear message instead of "Invalid PEM formatted message".
 */
const HEADER = "-----BEGIN PRIVATE KEY-----";
const FOOTER = "-----END PRIVATE KEY-----";

const normalizePrivateKey = (raw = "") => {
  let key = String(raw).trim();

  // strip surrounding quotes (" or ')
  key = key.replace(/^(["'])([\s\S]*)\1$/, "$2").trim();

  // base64-encoded PEM (no dashes at all)
  if (key && !key.includes("-----") && /^[A-Za-z0-9+/=\s]+$/.test(key)) {
    try { key = Buffer.from(key, "base64").toString("utf8"); } catch { /* fall through */ }
  }

  // literal "\n" (escaped) -> real new lines, and normalise Windows line endings
  key = key.replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim();

  if (!key) {
    throw new Error("FIREBASE_PRIVATE_KEY is empty. Add it to be/.env (see .env.example).");
  }
  if (!key.includes(FOOTER)) {
    throw new Error(
      "FIREBASE_PRIVATE_KEY looks truncated (only the first line was read).\n" +
      "  A multi-line key in .env MUST be wrapped in double quotes, or written on ONE line with \\n:\n" +
      '  FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\\nMIIE...\\n-----END PRIVATE KEY-----\\n"',
    );
  }

  // Rebuild the PEM from the base64 body, so broken/missing line breaks
  // (e.g. "-----BEGIN PRIVATE KEY-----MIIE...") can never cause "Invalid PEM".
  const body = key.replace(HEADER, "").replace(FOOTER, "").replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/]+=*$/.test(body)) {
    throw new Error("FIREBASE_PRIVATE_KEY contains invalid characters — copy it again from the service-account JSON (field private_key).");
  }
  return `${HEADER}\n${body.match(/.{1,64}/g).join("\n")}\n${FOOTER}\n`;
};

module.exports = { normalizePrivateKey };
