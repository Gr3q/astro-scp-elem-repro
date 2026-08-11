// @ts-check
import { defineConfig } from "astro/config";

// Minimal repro for https://github.com/withastro/astro/issues/14798
//
// Goal: allow a whole <style> ELEMENT that is injected at runtime with
// unhashable (session-random) contents, exactly like Civic Cookie Control does.
// The only viable CSP tool for that is `style-src-elem 'unsafe-inline'`.
//
// The bug: as soon as CSP is enabled, Astro emits style hashes into the
// style-src-elem directive (see the generated <meta> in the built pages).
// Per the CSP spec, a directive that contains ANY hash/nonce makes the browser
// ignore 'unsafe-inline'. So the runtime-injected <style> is blocked and there
// is no way to allow it.
export default defineConfig({
  // Static output is enough — CSP is emitted as a <meta http-equiv> tag,
  // no adapter required. Run `npm run build && npm run preview`.
  security: {
    csp: {
      styleDirective: {
        // Base style-src resources. The <style> ELEMENT allowance is requested
        // per-page via Astro.csp.insertStyleResource({ kind: "element" }) in
        // src/pages/index.astro, which targets style-src-elem — the directive
        // that actually governs a whole injected <style> element.
        resources: ["'self'", "'unsafe-inline'"],
      },
    },
  },
});
