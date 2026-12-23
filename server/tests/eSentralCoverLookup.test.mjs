import test from 'node:test';
import assert from 'node:assert/strict';
import { extractESentralCover, findESentralCitedCover } from '../eSentralCoverLookup.js';

const example = `<html><head>
<title>Curi Curi Cinta | Siti Rosmizah | E-Sentral Ebook Portal</title>
<meta property="og:image" content="https://e-sentral-images.fra1.cdn.digitaloceanspaces.com/srpublicationsdnbhd/9789675822124-medium.jpg">
</head><body><h2>Curi Curi Cinta</h2><h3>Author</h3>Siti Rosmizah</body></html>`;
const sourceUrl = 'https://www.e-sentral.com/book/info/275411/curi-curi-cinta?utm_source=openai';

test('extract correct cited E-Sentral cover; never returns ebook metadata', () => {
  const cover = extractESentralCover(example, { title: 'Curi-Curi Cinta', author: 'Siti Rosmizah', sourceUrl });
  assert.ok(cover);
  assert.ok(cover.url.includes('9789675822124-medium.jpg'));
  assert.equal(cover.sourceUrl, 'https://www.e-sentral.com/book/info/275411/curi-curi-cinta');
  assert.equal('isbn' in cover, false);
  assert.match(cover.source, /eBook cover preview/i);
});

test('wrong author and wrong title are rejected', () => {
  assert.equal(extractESentralCover(example, { title: 'Curi-Curi Cinta', author: 'David Arnold', sourceUrl }), null);
  assert.equal(extractESentralCover(example, { title: '7 Hari Mencintaiku', author: 'Siti Rosmizah', sourceUrl }), null);
});

test('wrong domain or arbitrary URLs never requested', async () => {
  let calls = 0;
  const fetchFn = async () => { calls++; throw new Error('should not fetch'); };
  const result = await findESentralCitedCover({title: 'Curi Curi Cinta', author: 'Siti Rosmizah', sources:[
    {url:'https://other.example.com/book/info/275411'},
    {url:'https://www.e-sentral.com.evil.test/book/info/275411'},
    {url:'https://www.e-sentral.com/other/275411'},
  ]}, fetchFn);
  assert.equal(result, null); assert.equal(calls,0);
});

test('fetch matching cited product page as an optional cover lookup', async () => {
  let urls = [];
  const fetchFn = async url => {
    urls.push(url);
    return { ok:true, headers:{get:()=>null}, text:async()=>example };
  };
  const value = await findESentralCitedCover({ title: 'Curi Curi Cinta', author: 'Siti Rosmizah', sources:[
    {url:'https://www.e-sentral.com/book/info/275411/curi-curi-cinta'},
  ]},fetchFn);
  assert.equal(urls.length,1); assert.ok(value?.url.includes('9789675822124-medium.jpg'));
});

test('bad provider responses, missing image, and spoofed CDN are not accepted', async () => {
  const badImage = example.replace('e-sentral-images.fra1.cdn.digitaloceanspaces.com', 'attacker.example.org');
  assert.equal(extractESentralCover(badImage, {title:'Curi Curi Cinta',author:'Siti Rosmizah', sourceUrl}), null);
  const result = await findESentralCitedCover({title:'Curi Curi Cinta',author:'Siti Rosmizah',sources:[{url:sourceUrl}]},
    async()=>({ok:false,status:429,headers:{get:()=>null}}));
  assert.equal(result,null);
});

test('accept correct alt image when meta image is missing',()=>{
  const html=`<title>7 Hari Mencintaiku | Siti Rosmizah | E-Sentral</title>
    <h2>7 Hari Mencintaiku</h2><div>Author Siti Rosmizah</div>
    <img alt="7 Hari Mencintaiku" src="https://e-sentral-images.fra1.cdn.digitaloceanspaces.com/srpublicationsdnbhd/9789675822018-medium.jpg">`;
  const cover=extractESentralCover(html,{title:'7 Hari Mencintaiku', author:'Siti Rosmizah',sourceUrl:'https://www.e-sentral.com/book/info/278026/7-Hari-Mencintaiku'});
  assert.ok(cover?.url.includes('9789675822018'));
});


test('do not confuse a sequel with the first book', () => {
  const sequel=`<title>7 Hari Mencintaiku 2 | Siti Rosmizah | E-Sentral</title>
    <h2>7 Hari Mencintaiku 2</h2><p>Author Siti Rosmizah</p>
    <meta property="og:image" content="https://e-sentral-images.fra1.cdn.digitaloceanspaces.com/srpublicationsdnbhd/9789675822582-medium.jpg">`;
  assert.equal(extractESentralCover(sequel,{title:'7 Hari Mencintaiku',author:'Siti Rosmizah',sourceUrl:'https://www.e-sentral.com/book/info/315675/7-Hari-Mencintaiku-2'}),null);
});
