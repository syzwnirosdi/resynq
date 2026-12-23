import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookResearchService } from '../bookResearchService.js';

const title = "Harry Potter and the Philosopher's Stone";
const author = 'J. K. Rowling';
const source = 'https://example.org/book-synopsis';
const empty = { value:'', sourceUrl:'', evidence:'', editionConfirmed:false };
const draft = {
  identity_confirmed:true, evidence_level:'synopsis_only',
  summary:'Harry learns he is a wizard and goes to Hogwarts, where he investigates the Philosopher’s Stone.',
  lesson:'Harry’s friends help him face a difficult challenge.', reason:'',
  metadata:{publicationYear:empty, publisher:empty, pageCount:empty, isbn:empty}, editions:[],
};
function researchMock(_url, request) {
  const body=JSON.parse(request.body);
  const isSearch=Array.isArray(body.tools);
  const data=isSearch ? {
    status:'completed', output:[{type:'web_search_call',status:'completed'}, {
      type:'message',content:[{type:'output_text',
        text:'STORY CONTENT: Harry learns he is a wizard. He goes to Hogwarts and encounters challenges.',
        annotations:[{type:'url_citation',url:source,title:'Publisher synopsis'}],
      }],
    }],
  } : {status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(draft)}]}]};
  return Promise.resolve({ok:true,status:200,json:async()=>data});
}
function bookMock(url){
  const target=String(url);
  const data = target.includes('search.json') ? {
    docs:[{key:'/works/OL555W', title, author_name:[author], edition_key:['OL666M'], cover_i:987654}],
  } : target.includes('OL666M.json') ? {
    title, works:[{key:'/works/OL555W'}], publish_date:'1997',
    physical_format:'Hardcover', publishers:['Bloomsbury'], number_of_pages:223,
    isbn_13:['9780747532699'], covers:[987654],
  } : null;
  return Promise.resolve({ok:!!data,url:target,json:async()=>data});
}
test('OpenAI plot + Open Library edition returned separately',async()=>{
  const service=createBookResearchService({fetchFn:researchMock,coverFetchFn:bookMock,getKey:()=> 'unit-test-key'});
  const r=await service.research({title,author,language:'English',materialType:'Buku Fizikal'});
  assert.equal(r.found,true);
  assert.match(r.summary,/wizard/);
  assert.equal(r.metadataFound,true);
  assert.equal(r.editionOptions.length,1);
  assert.equal(r.editionOptions[0].formatMatch,true);
  assert.equal(r.metadata.publicationYear.value,'1997');
  assert.equal(r.metadata.pageCount.value,'223');
  assert.equal(r.metadata.publisher.value,'Bloomsbury');
  assert.match(r.cover.url,/987654-M\.jpg/);
  const again=await service.research({title,author,language:'English',materialType:'Buku Fizikal'});
  assert.equal(again.fromCache,true);
});
