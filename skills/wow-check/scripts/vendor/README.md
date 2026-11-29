# Third-party code

| File | Source | Version | License |
|---|---|---|---|
| `luaparse.cjs` | the npm package [luaparse](https://github.com/fstirlitz/luaparse) (`luaparse.js`, renamed to `.cjs` so that Node always reads it as CommonJS) | 0.3.1 | MIT – see `luaparse-LICENSE.txt` |

The file is unchanged. The npm package `luaparse-0.3.1.tgz` had the checksum
`sha512-b21h2bFEbtGXmVqguHogbyrMAA0wOHyp9u/rx+w6Yc9pW1t9YjhGUsp87lYcp7pFRqSWN/PhFkrdIqKEUzRjjQ==`
(the same as the npm registry states) when it was fetched 2026-11-07.

`check-addon.mjs`, `check-game.mjs`, `check-locales.mjs` and `find-unused.mjs` use it to read
Lua 5.1 code without running it: for the syntax check and to find global variables exactly.
