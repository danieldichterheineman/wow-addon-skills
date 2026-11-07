# Tredjepartskod

| Fil | Källa | Version | Licens |
|---|---|---|---|
| `luaparse.cjs` | npm-paketet [luaparse](https://github.com/fstirlitz/luaparse) (`luaparse.js`, omdöpt till `.cjs` så att Node alltid läser den som CommonJS) | 0.3.1 | MIT – se `luaparse-LICENSE.txt` |

Filen är oförändrad. npm-paketet `luaparse-0.3.1.tgz` hade kontrollsumman
`sha512-b21h2bFEbtGXmVqguHogbyrMAA0wOHyp9u/rx+w6Yc9pW1t9YjhGUsp87lYcp7pFRqSWN/PhFkrdIqKEUzRjjQ==`
(samma som npm-registret anger) när den hämtades 2026-11-07.

`check-addon.mjs` använder den för att läsa Lua 5.1-kod utan att köra den: för
syntaxkontrollen och för att hitta globala variabler exakt.
