// Hämtar data från Blizzards Web API: skaffar en nyckel (giltig i 24 timmar) och
// återanvänder den, sätter rätt adress, namnrymd och språk, och sparar svar en stund så
// att samma fråga inte skickas om och om igen. Används av boten men fungerar i alla
// Node-program.

const TOKEN_URLS = {
  cn: "https://oauth.battlenet.com.cn/token",
  default: "https://oauth.battle.net/token",
};

// Gör om ett realmnamn till den form API:t vill ha: "Kel'Thuzad" → "kelthuzad",
// "Argent Dawn" → "argent-dawn". Säkrast är att slå upp slugen i /data/wow/realm/index.
export function realmSlug(realmName) {
  return realmName
    .normalize("NFD").replace(/[̀-ͯ]/g, "") // ta bort accenter
    .toLowerCase()
    .replace(/['’()]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

export function createBlizzardClient({
  clientId,
  clientSecret,
  region = "eu",
  locale = "en_GB",
  fetchImpl = fetch,
}) {
  if (!clientId || !clientSecret) {
    throw new Error("BLIZZARD_CLIENT_ID och BLIZZARD_CLIENT_SECRET saknas i .env.");
  }
  const host = region === "cn" ? "https://gateway.battlenet.com.cn" : `https://${region}.api.blizzard.com`;
  const tokenUrl = TOKEN_URLS[region] || TOKEN_URLS.default;
  let token = null;
  let tokenExpiresAt = 0;
  const cache = new Map();

  // Hämtar en ny nyckel när den gamla saknas eller snart går ut.
  async function getToken() {
    if (token && Date.now() < tokenExpiresAt - 60_000) return token;
    const response = await fetchImpl(tokenUrl, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "grant_type=client_credentials",
    });
    if (!response.ok) {
      throw new Error(`Blizzard gav ingen nyckel (${response.status}). Kontrollera klientens id och hemlighet.`);
    }
    const data = await response.json();
    token = data.access_token;
    tokenExpiresAt = Date.now() + data.expires_in * 1000;
    return token;
  }

  // Hämtar en sökväg, t.ex. "/data/wow/token/index", med namnrymden "static", "dynamic"
  // eller "profile" (regionen läggs till automatiskt). Svarar null om något inte finns.
  // cacheSeconds styr hur länge svaret sparas – aldrig längre än 30 dagar enligt villkoren.
  async function get(path, namespace, { cacheSeconds = 300, retried = false } = {}) {
    const url = new URL(path, host);
    url.searchParams.set("namespace", `${namespace}-${region}`);
    url.searchParams.set("locale", locale);
    const key = url.toString();
    const cached = cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.value;

    const response = await fetchImpl(url, { headers: { Authorization: `Bearer ${await getToken()}` } });
    if (response.status === 401 && !retried) {
      token = null; // nyckeln har gått ut – hämta en ny och försök igen
      return get(path, namespace, { cacheSeconds, retried: true });
    }
    if (response.status === 429 && !retried) {
      await new Promise((resolve) => setTimeout(resolve, 1000)); // för många anrop i sekunden
      return get(path, namespace, { cacheSeconds, retried: true });
    }
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Blizzards API svarade ${response.status} för ${path}.`);

    const value = await response.json();
    cache.set(key, { value, expiresAt: Date.now() + Math.min(cacheSeconds, 30 * 24 * 3600) * 1000 });
    return value;
  }

  return {
    get,
    // WoW Tokens pris. price är i koppar: 10 000 koppar = 1 guld.
    getWowToken: () => get("/data/wow/token/index", "dynamic", { cacheSeconds: 300 }),
    getCharacter: (realmName, characterName) =>
      get(`/profile/wow/character/${realmSlug(realmName)}/${encodeURIComponent(characterName.toLowerCase())}`,
        "profile", { cacheSeconds: 600 }),
    getMythicKeystoneProfile: (realmName, characterName) =>
      get(`/profile/wow/character/${realmSlug(realmName)}/${encodeURIComponent(characterName.toLowerCase())}/mythic-keystone-profile`,
        "profile", { cacheSeconds: 600 }),
  };
}
