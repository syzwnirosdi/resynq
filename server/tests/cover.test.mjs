import assert from 'node:assert/strict';
import { findPublisherCover } from '../bookCoverLookup.js';

function mockFetch(routes) {
  return async (url) => {
    const key = String(url);
    const obj = typeof routes === 'function' ? routes(key) : routes;
    return { ok: !!obj, url: key, json: async () => obj };
  };
}
const book = { title: 'Arkitek Jalanan by Teme Abdullah', featured_image: '//www.imanshoppe.com/cdn/shop/files/sample-cover.webp?v=1' };
const found = await findPublisherCover({ title: 'arkitek jalanan', author: 'teme abdullah' }, mockFetch((url) => url.includes('search/suggest')
  ? { resources: { results: { products: [book] } } } : null));
assert.equal(found?.source, 'IMAN Shoppe');
assert.equal(found?.url, 'https://www.imanshoppe.com/cdn/shop/files/sample-cover.webp?v=1');
console.log('PASS: official cover from predictive search');

const wrong = await findPublisherCover({ title: 'arkitek jalanan', author: 'another writer' }, mockFetch((url) => url.includes('search/suggest')
  ? { resources: { results: { products: [book] } } } : null));
assert.equal(wrong, null);
console.log('PASS: wrong author rejected');

const badHost = await findPublisherCover({title:'arkitek jalanan',author:'teme abdullah'}, mockFetch((url)=> url.includes('search/suggest')
 ? {resources: {results:{products:[{...book,featured_image:'https://evil.invalid/cover.jpg'}]}}} : null));
assert.equal(badHost,null);
console.log('PASS: non-publisher image host rejected');

const fromProduct = await findPublisherCover({title:'Arkitek Jalanan',author:'Teme Abdullah'}, mockFetch((url)=> url.endsWith('/arkitek-jalanan-teme-abdullah.js')
 ? {title:'Arkitek Jalanan by Teme Abdullah',images:['https://www.imanshoppe.com/cdn/shop/files/cover.png']} : null));
assert.ok(fromProduct?.url?.endsWith('/cover.png'));
console.log('PASS: matching deterministic Shopify product fallback');

const pageFetch = async (url) => {
  const key=String(url);
  if (key.endsWith('/arkitek-jalanan-teme-abdullah')) {
    return { ok: true, url:key, text: async()=>'<html><head><title>Arkitek Jalanan by Teme Abdullah – IMAN Shoppe</title><meta property="og:image" content="https://www.imanshoppe.com/cdn/shop/files/arkitek-cover.webp?v=123"></head></html>' };
  }
  return {ok:false,url:key};
};
const htmlCover = await findPublisherCover({title:'Arkitek Jalanan', author:'Teme Abdullah'}, pageFetch);
assert.equal(htmlCover?.source, 'IMAN Shoppe');
assert.ok(htmlCover?.url?.includes('arkitek-cover.webp'));
console.log('PASS: publisher HTML og:image fallback');

const noBook = await findPublisherCover({title:'something else',author:'writer'}, mockFetch(()=>null));
assert.equal(noBook,null);
console.log('PASS: missing cover remains null');
