import test from "node:test";
import assert from "node:assert/strict";
import { validateBookResearchInput, collectCitedSources, parseDraft, createBookResearchService } from "../services/bookResearchService.js";

const sample = { title: "Arkitek Jalanan", author: "Teme Abdullah", language: "ms" };
const exampleUrl = "https://example.org/books/arkitek-jalanan";
const goodDiscovery = {
  status: "completed",
  output: [
    { type: "web_search_call", status: "completed", action: { type: "search" } },
    { type: "message", content: [{ type: "output_text", text: "Publication year: 2017. Publisher says book describes a journey through architecture and study. The book and author are explicitly named. citepublisher", annotations: [
      { type: "url_citation", url: exampleUrl, title: "Publisher listing" },
    ] }] },
  ],
};
const draftObj = { metadata: { publicationYear: {value:"2017",sourceUrl:exampleUrl,evidence:"Publication year: 2017.",editionConfirmed:false} }, identity_confirmed: true, evidence_level: "synopsis_only", summary: "Cadangan rumusan berdasarkan sinopsis awam.", lesson: "Kita boleh mengambil iktibar tentang usaha.", reason: "Publisher synopsis only." };
const goodDraft = { status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(draftObj) }] }] };
function makeFetch(responses, trace) {
  return async (_url, req) => {
    trace.push(JSON.parse(req.body));
    const entry = responses[trace.length - 1];
    if (typeof entry === "number") return { ok: false, status: entry };
    return { ok: true, status: 200, json: async () => entry };
  };
}
test("Malay title+author works without any notes", () => assert.deepEqual(validateBookResearchInput(sample), { ...sample, bookFormat: "any" }));
test("English language normalized", () => assert.equal(validateBookResearchInput({ ...sample, language: "English" }).language, "en"));
test("requires author and book language", () => {
  assert.throws(() => validateBookResearchInput({ ...sample, author: "" }), /author/);
  assert.throws(() => validateBookResearchInput({ ...sample, language: "" }), /Bahasa Melayu/);
});
test("returns only actual HTTPS citation links", () => {
  const res = structuredClone(goodDiscovery);
  res.output[1].content[0].annotations.push({ type: "url_citation", url: "javascript:alert(1)", title: "Bad" });
  res.output[1].content[0].annotations.push({ type: "url_citation", url: exampleUrl, title: "Duplicate" });
  assert.deepEqual(collectCitedSources(res), [{ title: "Publisher listing", url: exampleUrl }]);
});
test("refuses fabricated summary without verified identity", () => {
  const noIdentity = structuredClone(goodDraft);
  noIdentity.output[0].content[0].text = JSON.stringify({ ...draftObj, identity_confirmed: false });
  const result = parseDraft(noIdentity);
  assert.equal(result.found, false);
  assert.equal(result.summary, "");
});
test("requires a web-search call and citation before generating any draft", async () => {
  const calls = [];
  const noCites = { status: "completed", output: [{ type: "web_search_call", status: "completed" }, { type: "message", content: [{ type: "output_text", text: "Some text" }] }] };
  const svc = createBookResearchService({ fetchFn: makeFetch([noCites], calls), getKey: () => "test" });
  const value = await svc.research(sample);
  assert.equal(value.found, false);
  assert.equal(calls.length, 1);
});
test("uses required live web search first, then grounded schema model", async () => {
  const calls = [];
  const svc = createBookResearchService({ fetchFn: makeFetch([goodDiscovery, goodDraft], calls), getKey: () => "test", getResearchModel: () => "gpt-4.1-mini", getDraftModel: () => "gpt-4o-mini" });
  const result = await svc.research(sample);
  assert.equal(result.found, true);
  assert.equal(result.evidenceLevel, "synopsis_only");
  assert.equal(result.summary, draftObj.summary);
  assert.equal(result.sources[0].url, exampleUrl);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].tool_choice, "required");
  assert.equal(calls[0].tools[0].type, "web_search");
  assert.equal(calls[0].store, false);
  assert.equal(calls[1].text.format.type, "json_schema");
  assert.ok(!JSON.stringify(calls[0]).includes("studentEmail"));
});
test("caches successful researched book (avoids additional paid calls)", async () => {
  const calls = [];
  const svc = createBookResearchService({ fetchFn: makeFetch([goodDiscovery, goodDraft], calls), getKey: () => "test" });
  await svc.research(sample);
  const firstCallCount = calls.length;
  assert.ok(firstCallCount >= 2);
  const again = await svc.research(sample);
  assert.equal(calls.length, firstCallCount);
  assert.equal(again.fromCache, true);
});
test("API key missing results in 503", async () => {
  const svc = createBookResearchService({ getKey: () => "" });
  await assert.rejects(svc.research(sample), (e) => e.status === 503);
});
test("rate limit errors propagated without a second call", async () => {
  const calls = [];
  const svc = createBookResearchService({ fetchFn: makeFetch([429], calls), getKey: () => "test" });
  await assert.rejects(svc.research(sample), (e) => e.status === 429);
  assert.equal(calls.length, 1);
});
test("insufficient description returns no ready-to-apply draft", async () => {
  const calls = [];
  const insufficient = structuredClone(goodDraft);
  insufficient.output[0].content[0].text = JSON.stringify({ ...draftObj, evidence_level: "insufficient", summary: "", lesson: "" });
  const svc = createBookResearchService({ fetchFn: makeFetch([goodDiscovery, insufficient], calls), getKey: () => "test" });
  const result = await svc.research(sample);
  assert.equal(result.found, false);
  assert.equal(result.summary, "");
});
test("invalid provider JSON output is rejected", () => {
  assert.throws(() => parseDraft({ status: "completed", output: [{ content: [{ type: "output_text", text: "broken" }] }] }), /unreadable/);
});
