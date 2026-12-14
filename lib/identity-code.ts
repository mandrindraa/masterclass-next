import { randomBytes } from "crypto";

const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateIdentityCode(prefix: "STU" | "TCH") {
  const year = new Date().getFullYear();
  const bytes = randomBytes(6);
  let token = "";

  for (const byte of bytes) {
    token += alphabet[byte % alphabet.length];
  }

  return `${prefix}-${year}-${token}`;
}
