# Astro CSP `style-src-elem` + `'unsafe-inline'` repro

Minimal reproduction for
[withastro/astro#14798](https://github.com/withastro/astro/issues/14798).

## The problem

A third-party widget (in my case **Civic Cookie Control**) injects a whole
`<style>` **element** at runtime. Its contents contain **session-random class
names**, so the CSS is different on every page load and can never be hashed at
build time.

The only CSP mechanism that can allow such an element is:

```
style-src-elem 'unsafe-inline'
```

But when Astro's `security.csp` feature is enabled, Astro appends the page's
own style **hashes** to `style-src-elem`. Per the
[CSP spec](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/style-src#unsafe_inline),
a directive that contains **any** hash or nonce makes the browser **ignore**
`'unsafe-inline'`. So the runtime-injected `<style>` is blocked and there is no
available workaround short of disabling Astro's CSP feature entirely (which also
loses the script-hash protection that is actually wanted).

`insertStyleResource({ resource: "'unsafe-inline'", kind: "attribute" })` works
because it targets `style-src-attr` (inline `style="…"` attributes). It does
**not** help here — the injected node is a full `<style>` element, governed by
`style-src-elem`.

## Reproduce

```bash
npm install
npm run build
npm run check-csp   # prints the generated CSP and flags the conflict
```

`check-csp` output shows the conflict:

```
style-src-elem 'unsafe-inline' 'sha256-…'
---
style-src-elem has 'unsafe-inline': true
style-src-elem has hash(es):        true
BUG: hashes are present alongside 'unsafe-inline', so browsers ignore it.
```

### See it in the browser

```bash
npm run build
npm run preview
```

Open the served page. A `<style>` element with a random class name is injected
at runtime to colour the `#probe` box green:

- **Expected** (if `unsafe-inline` were honoured): the box turns green and the
  status reads `OK`.
- **Actual**: the browser reports a `style-src-elem` CSP violation in the
  console, the injected style is dropped, the box stays red, and the status
  reads `BLOCKED`.

## Key files

- [`astro.config.mjs`](./astro.config.mjs) — enables `security.csp` with
  `'unsafe-inline'` for styles.
- [`src/pages/index.astro`](./src/pages/index.astro) — requests
  `style-src-elem 'unsafe-inline'` via `Astro.csp.insertStyleResource`, has a
  scoped `<style>` (which Astro hashes), and injects a random-classname
  `<style>` element at runtime.
- [`scripts/check-csp.mjs`](./scripts/check-csp.mjs) — parses the built CSP
  `<meta>` and asserts the hash/`unsafe-inline` conflict.

## Environment

- Astro `7.2.0`
- Output: `static` (CSP emitted as `<meta http-equiv>`; no adapter needed)
