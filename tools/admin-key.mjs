/** Makes an admin key: `npm run admin:key -- <name> <viewer|editor|publisher>`. Only the hash goes into the settings. */
import { createHash, randomBytes } from "node:crypto";

const [name, role] = process.argv.slice(2);
if (!/^[\w.-]{1,40}$/.test(name ?? "") || !["viewer", "editor", "publisher"].includes(role)) {
  console.error("Use: npm run admin:key -- <name> <viewer|editor|publisher>\nThe name may have letters, numbers, dots and dashes.");
  process.exit(1);
}
const key = randomBytes(24).toString("base64url");
console.log(`
Key for ${name}. It is shown once, so save it in a password manager:

  ${key}

Add this to ADMIN_KEYS in the website's settings (separate several people with commas), then restart the website:

  ${name}:${role}:${createHash("sha256").update(key).digest("hex")}
`);
