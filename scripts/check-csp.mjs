// Prints the CSP <meta> from the built page and highlights the bug:
// style-src-elem ends up containing 'sha256-…' hashes alongside the
// 'unsafe-inline' we asked for, so the browser ignores 'unsafe-inline'.
import { readFile } from "node:fs/promises";

const html = await readFile(
  new URL("../dist/index.html", import.meta.url),
  "utf8",
);

const meta = html.match(
  /<meta http-equiv="content-security-policy" content="([^"]*)"/i,
);

if (!meta) {
  console.error("No CSP <meta> found. Did you run `npm run build`?");
  process.exit(1);
}

const csp = meta[1].replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
console.log("\nGenerated CSP:\n");
for (const directive of csp
  .split(";")
  .map((d) => d.trim())
  .filter(Boolean)) {
  console.log("  " + directive);
}

const styleElem =
  csp
    .split(";")
    .map((d) => d.trim())
    .find((d) => d.startsWith("style-src-elem")) ?? "";

const hasHash = /sha(256|384|512)-/.test(styleElem);
const hasUnsafeInline = styleElem.includes("'unsafe-inline'");

console.log("\n---");
console.log("style-src-elem has 'unsafe-inline':", hasUnsafeInline);
console.log("style-src-elem has hash(es):       ", hasHash);
if (hasHash && hasUnsafeInline) {
  console.log(
    "\nBUG: hashes are present alongside 'unsafe-inline', so browsers ignore\n" +
      "'unsafe-inline'. A runtime-injected <style> element (e.g. Civic Cookie\n" +
      "Control) is therefore blocked with no available workaround.",
  );
  process.exit(2);
}
console.log("\nNo conflict detected.");
