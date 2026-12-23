import test from 'node:test';
import assert from 'node:assert/strict';
import { createBookResearchService } from '../bookResearchService.js';
const target='https://www.e-sentral.com/book/info/275411/Curi-Curi-Cinta';
const product=`<html><head><title>Curi Curi Cinta | Siti Rosmizah | E-Sentral</title>
<meta property="og:image" content="https://e-sentral-images.fra1.cdn.digitaloceanspaces.com/srpublicationsdnbhd/9789675822124-medium.jpg"></head>
<body><h2>Curi Curi Cinta</h2><p>Author: Siti Rosmizah</p></body></html>`;
const metadata=Object.fromEntries(['publicationYear','publisher','pageCount','isbn'].map(x=>[x,{value:'',sourceUrl:'',evidence:'',editionConfirmed:false}]));
const discovery={status:'completed',output:[{type:'web_search_call',status:'completed'},{type:'message',content:[{type:'output_text',text:'STORY CONTENT: Intan Raihana seeks Daniel Hakim and their relationship faces conflict.',annotations:[{type:'url_citation',title:'Plot synopsis',url:'https://example.org/synopsis'}]}]}]};
const draft={status:'completed',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify({identity_confirmed:true,evidence_level:'synopsis_only',summary:'Intan Raihana tries to win Daniel Hakim. Their relationship faces complications.',lesson:'Choices have consequences.',reason:'',metadata,editions:[]})}]}]};
const extra={status:'completed',output:[{type:'web_search_call',status:'completed'},{type:'message',content:[{type:'output_text',text:`Found matching book at ${target}`,annotations:[{type:'url_citation',title:'Curi Curi Cinta by Siti Rosmizah',url:target}]}]}]};
test('unrelated story citation still finds Malay cover via separate targeted book-catalogue search',async()=>{
  let calls=0;
  const fetchFn=async()=>({ok:true,json:async()=>([discovery,draft,extra][calls++]??extra)});
  const coverFetchFn=async url=>{
    if (String(url).includes('e-sentral.com/book/info/')) return {ok:true,headers:{get:()=> 'text/html'},text:async()=>product};
    return {ok:false,headers:{get:()=>null}};
  };
  const service=createBookResearchService({fetchFn,coverFetchFn,getKey:()=> 'mock-key'});
  const result=await service.research({title:'Curi Curi Cinta',author:'Siti Rosmizah',language:'Bahasa Melayu',materialType:'Buku Fizikal'});
  assert.equal(calls,3);
  assert.equal(result.found,true);
  assert.match(result.summary,/Intan Raihana/);
  assert.match(result.cover?.url||'',/9789675822124-medium.jpg/);
  assert.equal(result.metadataFound,false);
});
