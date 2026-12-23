import test from 'node:test';
import assert from 'node:assert/strict';
import { coverFromGoogleVolumes, findGoogleBooksCover } from '../googleBooksCoverLookup.js';

const sample = {items:[
  {id:'bad', volumeInfo:{title:'Dr. Alpha Male 2', authors:['Anjell'], imageLinks:{thumbnail:'https://books.google.com/bad.jpg'}}},
  {id:'good',volumeInfo:{title:'Dr. Alpha Male',authors:['Anjell'],imageLinks:{thumbnail:'http://books.google.com/books/content?id=good&printsec=frontcover'},infoLink:'https://books.google.com/books?id=good'}},
]};

test('title and author exact matching rejects sequels and accepts matched book cover',()=>{
  const result=coverFromGoogleVolumes(sample,{title:'Dr Alpha Male',author:'Anjell'});
  assert.ok(result);
  assert.match(result.url,/https:\/\/books.google.com/);
  assert.ok(result.source.includes('preview'));
  assert.equal(result.isbn,undefined);
});
test('rejects wrong author and arbitrary third-party image servers',()=>{
  assert.equal(coverFromGoogleVolumes(sample,{title:'Dr Alpha Male',author:'David Arnold'}),null);
  assert.equal(coverFromGoogleVolumes({items:[{volumeInfo:{title:'Dr Alpha Male',authors:['Anjell'],imageLinks:{thumbnail:'https://evil.example.org/book.jpg'}}}]},{title:'Dr Alpha Male',author:'Anjell'}),null);
});
test('fetch function calls Google Books volumes endpoint once with title/author', async()=>{
  let called=0;
  const fetchFn=async(url)=>{called++; assert.match(url,/googleapis.com\/books\/v1\/volumes/); assert.match(decodeURIComponent(url),/inauthor:/); return {ok:true,json:async()=>sample};};
  const result=await findGoogleBooksCover({title:'Dr Alpha Male',author:'Anjell'},fetchFn);
  assert.equal(called,1); assert.ok(result);
});
test('provider 429 returns null instead of failing research',async()=>{
  const result=await findGoogleBooksCover({title:'Dr Alpha Male',author:'Anjell'},async()=>({ok:false,status:429}));
  assert.equal(result,null);
});
