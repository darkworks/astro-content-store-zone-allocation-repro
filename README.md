# astro build aborts with "Zone Allocation failed" once the content store is large

Minimal reproduction for an Astro issue. Astro 7.4.13, Node 26 (also seen on Node 26.14 on Linux).

## Steps

```sh
npm install
npm run build   # 1st build: passes (the store is made in memory)
npm run build   # 2nd build: aborts
```

From the second build on, the store is read back from `node_modules/.astro/data-store.json`, and the build aborts at
"Building server entrypoints" / while bundling:

```
FATAL ERROR: Zone Allocation failed - process out of memory
```

Exit code 134, with the JavaScript heap far below its limit.

## Why

`src/content.config.mjs` makes 1,400 entries of 100,000 Devanagari characters: a store of 140,107,161 two-byte
characters. Astro's content plugin
(`node_modules/astro/dist/content/vite-plugin-content-virtual-mod.js`, about line 298) emits it as

```js
code: `export default JSON.parse(${JSON.stringify(jsonData)})`
```

and V8's `JSON.stringify` fast path aborts on any flat string of 134,217,726 two-byte characters or more
([nodejs/node#66489](https://github.com/nodejs/node/issues/66489), [V8 issue 568816246](https://issues.chromium.org/issues/568816246)).

## Measured (Windows 11, Node 26.9.0)

| store | flag | result |
|---|---|---|
| 140,107,161 chars (1,400 entries) | none | 3 of 3 builds abort (exit 134) |
| 140,107,161 chars | `--no-json-stringify-fast-path` | 3 of 3 pass |
| 130,099,361 chars (`ENTRIES=1300`) | none | 2 of 2 pass |

## Workaround

```sh
npm run build:workaround   # node --no-json-stringify-fast-path node_modules/astro/bin/astro.mjs build
```

Node refuses the flag in `NODE_OPTIONS`, so it has to be on the command line. `experimental.collectionStorage: 'chunked'`
also avoids it, because no single string is that long.
