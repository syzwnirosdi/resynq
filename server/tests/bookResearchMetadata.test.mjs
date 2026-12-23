import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDraft, validISBN, createBookResearchService } from '../services/bookResearchService.js';

const URL = 'https://publisher.example/book-edition';
const quote = 'Arkitek Jalanan by Teme Abdullah was published by Iman Publication in 2017. This edition has 300 pages, ISBN 9780131103627.';
const sources = [{title:'Publisher catalogue',url:URL}];
const meta = {
  publicationYear: {value:'2017',sourceUrl:URL,evidence:quote,editionConfirmed:false},
  publisher: {value:'Iman Publication',sourceUrl:URL,evidence:quote,editionConfirmed:false},
  pageCount: {value:'300',sourceUrl:URL,evidence:quote,editionConfirmed:true},
  isbn: {value:'9780131103627',sourceUrl:URL,evidence:quote,editionConfirmed:true},
};
const data = (data) => ({status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(data)}]}]});
const draft = (metadata=meta, identity_confirmed=true, evidence_level='synopsis_only') => data({
  identity_confirmed,evidence_level,summary:'A description of the book.',
  lesson:'A possible takeaway.',reason:'Short publisher summary.',metadata,
});
const clone = x => structuredClone(x);

test('source-linked full matching edition metadata retained', () => {
  const v = parseDraft(draft(), quote, sources);
  assert.equal(v.found,true); assert.equal(v.metadataFound,true);
  assert.equal(v.metadata.publicationYear.value,'2017');
  assert.equal(v.metadata.publisher.value,'Iman Publication');
  assert.equal(v.metadata.pageCount.value,'300');
  assert.equal(v.metadata.isbn.value,'9780131103627');
});
test('no source citation -> never supply suggested metadata',()=>{
  const v=parseDraft(draft(),quote,[]); assert.equal(v.metadataFound,false);
});
test('fabricated source URL -> rejected',()=>{
  const m=clone(meta);m.publisher.sourceUrl='https://unknown.example/other';
  assert.equal(parseDraft(draft(m),quote,sources).metadata.publisher,null);
});
test('unquoted evidence -> rejected',()=>{
  const m=clone(meta);m.publisher.evidence='Publisher is Another Company';
  assert.equal(parseDraft(draft(m),quote,sources).metadata.publisher,null);
});
test('evidence without candidate value -> rejected',()=>{
  const m=clone(meta);m.publisher.value='Not A Publisher';
  assert.equal(parseDraft(draft(m),quote,sources).metadata.publisher,null);
});
test('pageCount and ISBN require same-edition evidence',()=>{
  const m=clone(meta);m.pageCount.editionConfirmed=false;m.isbn.editionConfirmed=false;
  const result=parseDraft(draft(m),quote,sources);
  assert.equal(result.metadata.pageCount,null);assert.equal(result.metadata.isbn,null);
  assert.ok(result.metadata.publicationYear);
});
test('invalid ISBN checksum rejected',()=>{
  assert.equal(validISBN('9780131103627'),true);
  assert.equal(validISBN('9780131103628'),false);
  const m=clone(meta);m.isbn.value='9780131103628';
  assert.equal(parseDraft(draft(m),quote+' 9780131103628',sources).metadata.isbn,null);
});
test('identity not confirmed -> metadata and summary unavailable',()=>{
  const result=parseDraft(draft(meta,false),quote,sources);
  assert.equal(result.metadataFound,false);assert.equal(result.found,false);
});
test('insufficient plot data can still yield bibliographic suggestions',()=>{
  const result=parseDraft(draft(meta,true,'insufficient'),quote,sources);
  assert.equal(result.found,false);assert.equal(result.metadataFound,true);
  assert.equal(result.summary,'');
});
test('out-of-range page count and year rejected',()=>{
  const m=clone(meta);
  m.pageCount.value='9000';m.publicationYear.value='1450';
  const result=parseDraft(draft(m),quote+' 9000 1450',sources);
  assert.equal(result.metadata.pageCount,null);assert.equal(result.metadata.publicationYear,null);
});
test('research request uses web_search and caches the combined output',async()=>{
  const discovery={status:'completed',output:[{type:'web_search_call',status:'completed'},
    {type:'message',content:[{type:'output_text',text:quote,annotations:[{type:'url_citation',title:'Publisher',url:URL}]}]}]};
  const outputs=[discovery,draft()];let count=0;const requests=[];
  const fetchFn=async (url,init)=>{count++;requests.push(JSON.parse(init.body));return {ok:true,json:async()=>outputs.shift()}};
  const service=createBookResearchService({fetchFn,getKey:()=> 'fake-test-key', now:()=>123456});
  const input={title:'Arkitek Jalanan',author:'Teme Abdullah',language:'ms'};
  const a=await service.research(input),b=await service.research(input);
  assert.equal(count,2);assert.equal(a.metadata.pageCount.value,'300');
  assert.equal(b.fromCache,true);
  assert.equal(requests[0].tools[0].type,'web_search');
  assert.ok(requests[1].text.format.schema.properties.metadata);
});
