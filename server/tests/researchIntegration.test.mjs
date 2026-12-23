import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookResearchService } from '../bookResearchService.js';

const productUrl = 'https://www.e-sentral.com/book/info/275411/curi-curi-cinta';
const page = `<html><head><title>Curi Curi Cinta | Siti Rosmizah | E-Sentral</title><meta property="og:image" content="https://e-sentral-images.fra1.cdn.digitaloceanspaces.com/srpublicationsdnbhd/9789675822124-medium.jpg"></head><body><h2>Curi Curi Cinta</h2><p>Author: Siti Rosmizah</p></body></html>`;

function makeService({catalogPage = page, citationUrl = productUrl} = {}) {
  let apiCalls = 0;
  const discovery = { status: 'completed', output: [
    {type:'web_search_call', status:'completed'},
    {type:'message',content:[{type:'output_text',text:'STORY CONTENT: Intan Raihana faces the consequences of choices and conflicts with Daniel Hakim.',annotations:[{type:'url_citation', title:'Curi Curi Cinta | Siti Rosmizah | E-Sentral', url: citationUrl}]}]},
  ]};
  const metadata = Object.fromEntries(['publicationYear','publisher','pageCount','isbn'].map(x=>[x,{value:'',sourceUrl:'',evidence:'',editionConfirmed:false}]));
  const draft = {status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({
    identity_confirmed:true,evidence_level:'synopsis_only',
    summary:'Intan Raihana mengatur rancangan untuk menarik perhatian Daniel Hakim. Hubungan mereka menghadapi konflik sehingga sikap Intan mula berubah.',
    lesson:'Kita harus sedar bahawa sikap angkuh membawa kesan buruk terhadap hubungan dan kepercayaan.',reason:'',metadata,editions:[],
  })}]}]};
  const fetchFn = async()=>({ok:true,json:async()=>(++apiCalls === 1 ? discovery : draft)});
  const coverFetchFn = async url => {
    const u=String(url);
    if (u.startsWith('https://www.e-sentral.com/book/info/')) return {ok:true,headers:{get:()=> 'text/html'},text:async()=>catalogPage};
    return {ok:false,headers:{get:()=>null}};
  };
  return createBookResearchService({fetchFn,coverFetchFn,getKey:()=> 'mock-openai-key'});
}

test('Malaysian book story and separately matched cover returned in same research JSON',async()=>{
  const research=await makeService().research({title:'Curi Curi Cinta',author:'Siti Rosmizah',language:'Bahasa Melayu',materialType:'Buku Fizikal'});
  assert.equal(research.found,true);
  assert.match(research.summary,/Intan Raihana/);
  assert.ok(research.cover?.url.endsWith('9789675822124-medium.jpg'));
  assert.match(research.cover?.source,/eBook cover preview/);
  assert.ok(research.sources.some(x=>x.url===productUrl));
  assert.equal(research.metadataFound,false); // cover never changes edition details
});

test('cover lookup failures do not prevent summary/lesson',async()=>{
  const research=await makeService({catalogPage:'<html><title>Broken</title></html>'}).research({title:'Curi Curi Cinta',author:'Siti Rosmizah',language:'ms',materialType:'Buku Fizikal'});
  assert.equal(research.found,true);
  assert.ok(research.summary);
  assert.equal(research.cover?.url,undefined);
});
