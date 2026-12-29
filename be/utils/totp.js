// RFC 6238 TOTP (Google Authenticator), no dependency.
const crypto = require('crypto');
const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const newSecret = () => Array.from(crypto.randomBytes(32), (b) => A[b % 32]).join('');
const decode = (s) => {
  const bits = [...s].map((c) => A.indexOf(c).toString(2).padStart(5, '0')).join('');
  return Buffer.from((bits.match(/.{8}/g) || []).map((b) => parseInt(b, 2)));
};
const codeAt = (secret, step) => {
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(step));
  const h = crypto.createHmac('sha1', decode(secret)).update(msg).digest();
  const n = h.readUInt32BE(h[h.length - 1] & 15) & 0x7fffffff;
  return String(n % 1e6).padStart(6, '0');
};
/** Returns the matched time step (to block replay) or null. */
const verifyTotp = (secret, code, lastStep = 0) => {
  const now = Math.floor(Date.now() / 30000);
  for (const step of [now - 1, now, now + 1])
    if (step > lastStep && codeAt(secret, step) === String(code)) return step;
  return null;
};
module.exports = { newSecret, codeAt, verifyTotp };
