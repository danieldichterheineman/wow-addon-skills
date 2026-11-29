// Fetches data from Blizzard's Web API: gets a key (valid for 24 hours) and reuses it,
// sets the right address, namespace and language, and keeps answers for a while so that
// the same question is not sent again and again. Used by the bot but works in any
// Node program.

const TOKEN_URLS = {
  cn: "https://oauth.battlenet.com.cn/token",
  default: "https://oauth.battle.net/token",
};

// Blizzard's API servers per region, written out so the address can never come from elsewhere.
const API_HOSTS = {
  us: "https://us.api.blizzard.com",
  eu: "https://eu.api.blizzard.com",
  kr: "https://kr.api.blizzard.com",
  tw: "https://tw.api.blizzard.com",
  cn: "https://gateway.battlenet.com.cn",
};

// Turns a realm name into the form the API wants: "Kel'Thuzad" → "kelthuzad",
// "Argent Dawn" → "argent-dawn". The safest is to look up the slug in /data/wow/realm/index.
export function realmSlug(realmName) {
  return realmName
    .normalize("NFD").replace(/[̀-ͯ]/g, "") // remove accents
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
    throw new Error("BLIZZARD_CLIENT_ID and BLIZZARD_CLIENT_SECRET are missing in .env.");
  }
  const host = API_HOSTS[region];
  if (!host) throw new Error(`Unknown region "${region}". Use one of: ${Object.keys(API_HOSTS).join(", ")}.`);
  const tokenUrl = TOKEN_URLS[region] || TOKEN_URLS.default;
  let token = null;
  let tokenExpiresAt = 0;
  const cache = new Map();

  // Fetches a new key when the old one is missing or about to expire.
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
      throw new Error(`Blizzard gave no key (${response.status}). Check the client's id and secret.`);
    }
    const data = await response.json();
    token = data.access_token;
    tokenExpiresAt = Date.now() + data.expires_in * 1000;
    return token;
  }

  // Fetches a path, e.g. "/data/wow/token/index", with the namespace "static", "dynamic"
  // or "profile" (the region is added automatically). Answers null if something does not exist.
  // cacheSeconds decides how long the answer is kept – never longer than 30 days by the terms.
  async function get(path, namespace, { cacheSeconds = 300, retried = false } = {}) {
    const url = new URL(path, host);
    url.searchParams.set("namespace", `${namespace}-${region}`);
    url.searchParams.set("locale", locale);
    const key = url.toString();
    const cached = cache.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.value;

    const response = await fetchImpl(url, { headers: { Authorization: `Bearer ${await getToken()}` } });
    if (response.status === 401 && !retried) {
      token = null; // the key has expired – fetch a new one and try again
      return get(path, namespace, { cacheSeconds, retried: true });
    }
    if (response.status === 429 && !retried) {
      await new Promise((resolve) => setTimeout(resolve, 1000)); // too many calls per second
      return get(path, namespace, { cacheSeconds, retried: true });
    }
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Blizzard's API answered ${response.status} for ${path}.`);

    const value = await response.json();
    cache.set(key, { value, expiresAt: Date.now() + Math.min(cacheSeconds, 30 * 24 * 3600) * 1000 });
    return value;
  }

  return {
    get,
    // The WoW Token price. price is in copper: 10,000 copper = 1 gold.
    getWowToken: () => get("/data/wow/token/index", "dynamic", { cacheSeconds: 300 }),
    getCharacter: (realmName, characterName) =>
      get(`/profile/wow/character/${realmSlug(realmName)}/${encodeURIComponent(characterName.toLowerCase())}`,
        "profile", { cacheSeconds: 600 }),
    getMythicKeystoneProfile: (realmName, characterName) =>
      get(`/profile/wow/character/${realmSlug(realmName)}/${encodeURIComponent(characterName.toLowerCase())}/mythic-keystone-profile`,
        "profile", { cacheSeconds: 600 }),
  };
}
