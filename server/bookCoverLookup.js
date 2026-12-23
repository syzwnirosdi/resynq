/**
 * RESYNQ book cover lookup: publisher storefront fallback (no AI-generated covers).
 * Place BESIDE bookResearchService.js in your server.
 *
 * Covers are offered only after matching BOTH book title and author.
 * Uses a fixed approved publisher storefront: no user-controlled fetch URLs.
 * No API key needed; failure is optional and never blocks AI research.
 */
const PUBLISHER_SHOP = "https://www.imanshoppe.com";
const REQUEST_TIMEOUT_MS = 2800;

function normalize(text) {
  return String(text ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").replace(/\s+/g, " ").trim();
}
function slug(text) {
  return normalize(text).replace(/\s+/g, "-");
}
function safeImage(src) {
  if (typeof src !== "string") return "";
  try {
    const u = new URL(src.startsWith("//") ? `https:${src}` : src, PUBLISHER_SHOP);
    if (u.protocol !== "https:") return "";
    const host = u.hostname.toLowerCase();
    const allowedHost = host === "www.imanshoppe.com" || host === "imanshoppe.com" || host === "cdn.shopify.com";
    // Restrict images to the publisher's storefront/CDN.
    if (!allowedHost) return "";
    if (!/\.(?:jpe?g|png|webp|avif)(?:$|\?)/i.test(u.pathname + u.search)) return "";
    return u.href;
  } catch { return ""; }
}
function stripHtml(html) {
  return String(html ?? "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ").replace(/\s+/g, " ");
}
function productMatches(product, title, author) {
  const name = normalize(product?.title || "");
  const wantedTitle = normalize(title);
  const wantedAuthor = normalize(author);
  if (!wantedTitle || !wantedAuthor || !name) return false;
  // Permit a listing title such as 'Arkitek Jalanan by Teme Abdullah', but not
  // a different title with just a few overlapping words.
  const exactOrPrefixed = name === wantedTitle || name.startsWith(`${wantedTitle} `);
  if (!exactOrPrefixed) return false;
  const signature = normalize([product.title, product.vendor, stripHtml(product.body_html || product.body)].join(" "));
  return signature.includes(wantedAuthor);
}
function getImage(product) {
  const candidates = [
    product?.featured_image?.url, product?.featured_image?.src,
    typeof product?.featured_image === "string" ? product.featured_image : "",
    product?.image, product?.images?.[0]?.src, product?.images?.[0],
  ];
  return candidates.map(safeImage).find(Boolean) || "";
}
async function jsonFromPublisher(url, fetchFn) {
  try {
    const response = await fetchFn(url, {
      method: "GET", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Accept: "application/json" },
    });
    if (!response.ok) return null;
    // Do not accept data from an unexpected redirect target.
    if (response.url && new URL(response.url).hostname !== "www.imanshoppe.com") return null;
    return await response.json();
  } catch { return null; }
}
async function coverFromProductPage(url, title, author, fetchFn) {
  try {
    const response = await fetchFn(url, {
      method: "GET", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: { Accept: "text/html" },
    });
    if (!response.ok) return null;
    if (response.url && new URL(response.url).hostname !== "www.imanshoppe.com") return null;
    const html = String(await response.text()).slice(0, 750000);
    const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] || "";
    // Verify book title+author against the product page's own <title> tag.
    if (!productMatches({ title: stripHtml(titleTag) }, title, author)) return null;
    const tags = html.match(/<meta\s+[^>]*>/gi) || [];
    for (const tag of tags) {
      if (!/(?:property|name)\s*=\s*["'](?:og:image|twitter:image)["']/i.test(tag)) continue;
      const raw = /content\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1] || "";
      const image = safeImage(raw.replace(/&amp;/g, "&"));
      if (image) return { url: image, source: "IMAN Shoppe", sourceUrl: url };
    }
  } catch { /* Optional: storefront may block HTML retrieval. */ }
  return null;
}
function asCover(product, title, author, sourcePage) {
  if (!productMatches(product, title, author)) return null;
  const imageUrl = getImage(product);
  if (!imageUrl) return null;
  return { url: imageUrl, source: "IMAN Shoppe", sourceUrl: sourcePage };
}

/**
 * Search official IMAN Shoppe product catalogue, matching title AND author.
 * Returns {url,source,sourceUrl} or null. Works for any matching title in the shop.
 * Other books still use the Google Books/Open Library fallback in the client.
 */
export async function findPublisherCover({ title = "", author = "" }, fetchFn = fetch) {
  const t = String(title).trim();
  const a = String(author).trim();
  if (t.length < 2 || a.length < 2) return null;

  // Shopify predictive search; if a title is indexed, use its real product image.
  const predictive = new URL("/search/suggest.json", PUBLISHER_SHOP);
  predictive.searchParams.set("q", t);
  predictive.searchParams.set("resources[type]", "product");
  predictive.searchParams.set("resources[limit]", "10");
  const search = await jsonFromPublisher(predictive.href, fetchFn);
  for (const product of search?.resources?.results?.products || []) {
    const relativeLink = product?.url;
    const sourcePage = typeof relativeLink === "string" && relativeLink.startsWith("/products/")
      ? `${PUBLISHER_SHOP}${relativeLink.split("?")[0]}` : PUBLISHER_SHOP;
    const cover = asCover(product, t, a, sourcePage);
    if (cover) return cover;
  }

  // Some Shopify storefronts disable predictive search. Try predictable,
  // title+author-derived product handles, and verify product JSON before using it.
  const handles = [
    `${slug(t)}-${slug(a)}`,
    `${slug(t)}-by-${slug(a)}`,
    slug(t),
  ];
  for (const handle of [...new Set(handles)]) {
    if (!handle || handle.length > 200) continue;
    const page = `${PUBLISHER_SHOP}/products/${handle}`;
    const product = await jsonFromPublisher(`${page}.js`, fetchFn);
    const cover = asCover(product, t, a, page);
    if (cover) return cover;
    const htmlCover = await coverFromProductPage(page, t, a, fetchFn);
    if (htmlCover) return htmlCover;
  }
  return null;
}
