import test from 'node:test';
import assert from 'node:assert/strict';
import { findCatalogEditions } from '../bookCatalogLookup.js';

const work = {
  docs: [{key:'/works/OL100W', title:"Harry Potter and the Philosopher's Stone",
          author_name:['J. K. Rowling'], edition_key:['OL200M','OL201M'], cover_i:456}],
};
const bookA = {
  key:'/books/OL200M', title:"Harry Potter and the Philosopher's Stone",
  works:[{key:'/works/OL100W'}], physical_format:'Paperback',
  publish_date:'26 June 1997', publishers:['Bloomsbury'], number_of_pages:223,
  isbn_13:['9780747532699'], covers:[1234],
};
const bookB = {
  ...bookA, key:'/books/OL201M', physical_format:'', publish_date:'1998',
  isbn_13:['9780747532743'], covers:[4321],
};
function mock(url) {
  const target = String(url);
  const obj = target.includes('/search.json') ? work :
    target.includes('/books/OL200M.json') ? bookA :
    target.includes('/books/OL201M.json') ? bookB : null;
  return Promise.resolve({ok:!!obj, status:obj?200:404, url:target,
    json: async()=>obj});
}
test('Finds edition-linked publisher/pages/year/ISBN and real edition cover',async()=>{
  const r=await findCatalogEditions({title:"Harry Potter and the Philosopher's Stone",author:'jk rowling',bookFormat:'physical'},mock);
  assert.ok(r.options.length > 0);
  const a=r.options[0];
  assert.equal(a.fields.publicationYear.value,'1997');
  assert.equal(a.fields.publisher.value,'Bloomsbury');
  assert.equal(a.fields.pageCount.value,'223');
  assert.equal(a.fields.isbn.value,'9780747532699');
  assert.equal(a.format,'paperback');
  assert.equal(a.formatMatch,true);
  assert.match(a.cover.url,/1234-M\.jpg/);
});
test('Explicit eBook mismatch is blocked',async()=>{
  const r=await findCatalogEditions({title:"Harry Potter and the Philosopher's Stone",author:'J. K. Rowling',bookFormat:'ebook'},mock);
  assert.equal(r.options[0].formatMatch,false);
});
test('Wrong author cannot receive an edition or cover',async()=>{
  const r=await findCatalogEditions({title:"Harry Potter and the Philosopher's Stone",author:'A Different Person',bookFormat:'physical'},mock);
  assert.deepEqual(r, {options:[],cover:null});
});
test('Wrong work ID on edition is rejected',async()=>{
  const wrong=async(url)=>{
    const response=await mock(url);
    if(String(url).includes('/books/OL200M.json')) return { ...response,json:async()=>({ ...bookA,works:[{key:'/works/OL999W'}] }) };
    return response;
  };
  const r=await findCatalogEditions({title:"Harry Potter and the Philosopher's Stone",author:'J. K. Rowling',bookFormat:'physical'},wrong);
  assert.ok(!r.options.some(x=>x.id==='ol-OL200M'));
});
test('Provider failure leaves research usable',async()=>{
  const r=await findCatalogEditions({title:'Book',author:'Author',bookFormat:'physical'},async()=>{ throw new Error('offline'); });
  assert.deepEqual(r,{options:[],cover:null});
});
