import { WikiItem } from "@/components/SearchResults";

const WIKIDATA_API = "https://www.wikidata.org/w/api.php";
const WIKIDATA_SPARQL = "https://query.wikidata.org/sparql";
const WIKIPEDIA_API = "https://en.wikipedia.org/w/api.php";

export interface Category {
  name: string;
  qid: string;
  icon: string; // lucide-react icon name
  color: string; // Tailwind text color class
  bg: string;   // Tailwind bg + hover classes
}

export const CATEGORIES: Category[] = [
  { name: "Movies",      qid: "Q11424",    icon: "Film",            color: "text-blue-400",   bg: "bg-blue-400/10 hover:bg-blue-400/20 border-blue-400/20" },
  { name: "TV Shows",    qid: "Q5398426",  icon: "Tv",              color: "text-indigo-400", bg: "bg-indigo-400/10 hover:bg-indigo-400/20 border-indigo-400/20" },
  { name: "Music",       qid: "Q482994",   icon: "Music",           color: "text-pink-400",   bg: "bg-pink-400/10 hover:bg-pink-400/20 border-pink-400/20" },
  { name: "Books",       qid: "Q571",      icon: "BookOpen",        color: "text-purple-400", bg: "bg-purple-400/10 hover:bg-purple-400/20 border-purple-400/20" },
  { name: "Video Games", qid: "Q7889",     icon: "Gamepad2",        color: "text-violet-400", bg: "bg-violet-400/10 hover:bg-violet-400/20 border-violet-400/20" },
  { name: "Food",        qid: "Q2095",     icon: "UtensilsCrossed", color: "text-orange-400", bg: "bg-orange-400/10 hover:bg-orange-400/20 border-orange-400/20" },
  { name: "Restaurants", qid: "Q11707",    icon: "Utensils",        color: "text-amber-400",  bg: "bg-amber-400/10 hover:bg-amber-400/20 border-amber-400/20" },
  { name: "Places",      qid: "Q17334923", icon: "MapPin",          color: "text-green-400",  bg: "bg-green-400/10 hover:bg-green-400/20 border-green-400/20" },
  { name: "Sports",      qid: "Q349",      icon: "Trophy",          color: "text-red-400",    bg: "bg-red-400/10 hover:bg-red-400/20 border-red-400/20" },
  { name: "People",      qid: "Q5",        icon: "Users",           color: "text-yellow-400", bg: "bg-yellow-400/10 hover:bg-yellow-400/20 border-yellow-400/20" },
];

// Maps user-facing category names to Wikidata Q-IDs
export const CATEGORY_MAP: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.name, c.qid])
);

// Per-category sub-rating dimensions shown alongside the overall star rating
export const SUB_RATING_DIMENSIONS: Record<string, string[]> = {
  "Movies":      ["Story", "Acting", "Visuals", "Sound"],
  "TV Shows":    ["Story", "Acting", "Visuals", "Sound"],
  "Music":       ["Melody", "Lyrics", "Production"],
  "Books":       ["Story", "Writing", "Characters"],
  "Video Games": ["Gameplay", "Story", "Graphics", "Sound"],
  "Food":        ["Taste", "Presentation", "Value"],
  "Restaurants": ["Food", "Service", "Atmosphere", "Value"],
  "Places":      ["Beauty", "Accessibility", "Safety"],
  "Sports":      ["Excitement", "Skill", "Accessibility"],
  "People":      ["Impact", "Character", "Legacy"],
};

const qidToPageId = (qid: string): number => parseInt(qid.replace("Q", ""), 10);
const pageIdToQid = (pageid: number): string => `Q${pageid}`;

const imageUrl = (filename: string): string =>
  `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(filename)}?width=300`;

const mapSparqlBindings = (bindings: any[]): WikiItem[] =>
  bindings
    .map((b): WikiItem | null => {
      const qid = b.item?.value?.split("/").pop();
      if (!qid) return null;
      const pageid = qidToPageId(qid);
      if (isNaN(pageid)) return null;
      return {
        pageid,
        title: b.itemLabel?.value || qid,
        description: b.itemDescription?.value || "No description available.",
        extract: b.itemDescription?.value || "No detailed information available.",
      };
    })
    .filter(Boolean) as WikiItem[];

// Fast text search via wbsearchentities REST API (~200ms vs SPARQL's 1-5s)
const entitySearch = async (query: string, offset = 0): Promise<WikiItem[]> => {
  const params: Record<string, string> = {
    action: "wbsearchentities",
    search: query,
    language: "en",
    limit: "18",
    format: "json",
    origin: "*",
  };
  if (offset > 0) params.continue = String(offset);
  const res = await fetch(`${WIKIDATA_API}?` + new URLSearchParams(params));
  const data = await res.json();
  return (data.search || []).map((e: any): WikiItem => ({
    pageid: qidToPageId(e.id),
    title: e.label || e.id,
    description: e.description || "No description available.",
    extract: e.description || "No detailed information available.",
  }));
};

// Category browse via SPARQL (no text filter)
// wdt:P31/wdt:P279* covers direct instances AND instances of subclasses
const sparqlBrowse = async (categoryQId: string, offset = 0): Promise<WikiItem[]> => {
  const sparql = `
    SELECT DISTINCT ?item ?itemLabel ?itemDescription WHERE {
      ?item wdt:P31/wdt:P279* wd:${categoryQId} .
      ?item ^schema:about ?article.
      ?article schema:isPartOf <https://en.wikipedia.org/>.
      SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
    }
    LIMIT 18
    OFFSET ${offset}
  `;
  const res = await fetch(
    `${WIKIDATA_SPARQL}?query=${encodeURIComponent(sparql)}&format=json`,
    { headers: { Accept: "application/sparql-results+json" } }
  );
  const data = await res.json();
  return mapSparqlBindings(data.results?.bindings || []);
};

// Text + category search using MediaWiki search API with haswbstatement filter
// Two fast REST calls (~300ms total) instead of one slow SPARQL query (1-5s)
const sparqlTextAndCategory = async (
  query: string,
  categoryQId: string,
  offset = 0
): Promise<WikiItem[]> => {
  // Step 1: search with type filter
  const searchRes = await fetch(`${WIKIDATA_API}?` + new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: `${query} haswbstatement:P31=${categoryQId}`,
    srlimit: "18",
    sroffset: String(offset),
    srnamespace: "0",
    format: "json",
    origin: "*",
  }));
  const searchData = await searchRes.json();
  const hits: any[] = searchData.query?.search || [];
  if (hits.length === 0) return [];

  const qids = hits.map((h) => h.title as string).filter((t) => t.startsWith("Q"));
  if (qids.length === 0) return [];

  // Step 2: fetch labels and descriptions for the matched Q-IDs
  const entityRes = await fetch(`${WIKIDATA_API}?` + new URLSearchParams({
    action: "wbgetentities",
    ids: qids.join("|"),
    props: "labels|descriptions",
    languages: "en|mul",
    format: "json",
    origin: "*",
  }));
  const entityData = await entityRes.json();

  return qids
    .map((qid): WikiItem | null => {
      const entity = entityData.entities?.[qid];
      if (!entity || entity.missing !== undefined) return null;
      const pageid = qidToPageId(qid);
      if (isNaN(pageid)) return null;
      const label = entity.labels?.en?.value || entity.labels?.mul?.value;
      if (!label) return null;
      const description = entity.descriptions?.en?.value || entity.descriptions?.mul?.value || "No description available.";
      return { pageid, title: label, description, extract: description };
    })
    .filter(Boolean) as WikiItem[];
};

// categoryQid is a raw Wikidata Q-ID (e.g. "Q11424").
// Callers resolve predefined category names to QIDs before calling this.
export const searchWikidata = async (
  query: string,
  categoryQid?: string,
  offset = 0
): Promise<WikiItem[]> => {
  try {
    if (categoryQid) {
      if (query.trim()) return await sparqlTextAndCategory(query.trim(), categoryQid, offset);
      return await sparqlBrowse(categoryQid, offset);
    }
    if (query.trim()) return await entitySearch(query.trim(), offset);
    return [];
  } catch (err) {
    console.error("Wikidata search error:", err);
    if (query.trim()) return await entitySearch(query.trim(), offset).catch(() => []);
    return [];
  }
};

export const getWikidataItem = async (pageid: number): Promise<WikiItem | null> => {
  const qid = pageIdToQid(pageid);
  try {
    const entityRes = await fetch(
      `${WIKIDATA_API}?` +
        new URLSearchParams({
          action: "wbgetentities",
          ids: qid,
          languages: "en|mul",
          props: "labels|descriptions|claims|sitelinks",
          sitefilter: "enwiki",
          format: "json",
          origin: "*",
        })
    );
    const entityData = await entityRes.json();
    const entity = entityData.entities?.[qid];
    if (!entity || entity.missing !== undefined) return null;

    const label = entity.labels?.en?.value || entity.labels?.mul?.value || qid;
    const description = entity.descriptions?.en?.value || entity.descriptions?.mul?.value || "No description available.";
    const imageFile = entity.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    const thumbnail = imageFile ? imageUrl(imageFile) : undefined;
    const wikiTitle = entity.sitelinks?.enwiki?.title;

    // Fetch longer extract from Wikipedia if available
    let extract = description;
    if (wikiTitle) {
      try {
        const wikiRes = await fetch(
          `${WIKIPEDIA_API}?` +
            new URLSearchParams({
              action: "query",
              titles: wikiTitle,
              prop: "extracts",
              exintro: "true",
              explaintext: "true",
              format: "json",
              origin: "*",
            })
        );
        const wikiData = await wikiRes.json();
        const pages = Object.values(wikiData.query?.pages || {}) as any[];
        if (pages[0]?.extract) extract = pages[0].extract;
      } catch {
        // keep Wikidata description as fallback
      }
    }

    return {
      pageid,
      title: label,
      description: description.substring(0, 200),
      extract,
      thumbnail,
    };
  } catch (err) {
    console.error("Error fetching Wikidata item:", err);
    return null;
  }
};

export const getRandomWikidataItemId = async (): Promise<number | null> => {
  try {
    // Get a random Wikipedia page then resolve its Wikidata QID
    const randRes = await fetch(
      `${WIKIPEDIA_API}?` +
        new URLSearchParams({
          action: "query",
          list: "random",
          rnnamespace: "0",
          rnlimit: "1",
          format: "json",
          origin: "*",
        })
    );
    const randData = await randRes.json();
    const wikiPageId = randData?.query?.random?.[0]?.id;
    if (!wikiPageId) return null;

    const propsRes = await fetch(
      `${WIKIPEDIA_API}?` +
        new URLSearchParams({
          action: "query",
          pageids: wikiPageId.toString(),
          prop: "pageprops",
          ppprop: "wikibase_item",
          format: "json",
          origin: "*",
        })
    );
    const propsData = await propsRes.json();
    const pages = Object.values(propsData.query?.pages || {}) as any[];
    const qid = pages[0]?.pageprops?.wikibase_item;
    if (!qid) return null;
    return qidToPageId(qid);
  } catch (err) {
    console.error("Error fetching random Wikidata item:", err);
    return null;
  }
};

// Fetch items of the same type (P31) as the given QID, excluding itself
export const getSimilarItems = async (pageid: number, limit = 5): Promise<WikiItem[]> => {
  const qid = `Q${pageid}`;
  // First get the P31 (instance of) value for this item
  try {
    const entityRes = await fetch(`${WIKIDATA_API}?` + new URLSearchParams({
      action: "wbgetentities",
      ids: qid,
      props: "claims",
      format: "json",
      origin: "*",
    }));
    const entityData = await entityRes.json();
    const claims = entityData.entities?.[qid]?.claims;
    const p31Values: string[] = (claims?.P31 || [])
      .map((c: any) => c?.mainsnak?.datavalue?.value?.id)
      .filter(Boolean);
    if (p31Values.length === 0) return [];

    const typeQid = p31Values[0];
    const sparql = `
      SELECT DISTINCT ?item ?itemLabel ?itemDescription WHERE {
        ?item wdt:P31 wd:${typeQid} .
        FILTER(?item != wd:${qid})
        ?item ^schema:about ?article.
        ?article schema:isPartOf <https://en.wikipedia.org/>.
        SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
      }
      LIMIT ${limit}
    `;
    const res = await fetch(
      `${WIKIDATA_SPARQL}?query=${encodeURIComponent(sparql)}&format=json`,
      { headers: { Accept: "application/sparql-results+json" } }
    );
    const data = await res.json();
    return mapSparqlBindings(data.results?.bindings || []);
  } catch {
    return [];
  }
};

// Backward-compatible aliases
export const searchWikipedia = searchWikidata;
export const getWikipediaPage = getWikidataItem;
export const getRandomWikipediaPageId = getRandomWikidataItemId;
