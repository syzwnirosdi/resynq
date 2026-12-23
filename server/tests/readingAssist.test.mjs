import test from "node:test";
import assert from "node:assert/strict";
import { createReadingAssistService, validateReadingInput, extractStructuredResult } from "../services/readingAssistService.js";

const input = {
  title: "Sultan Muhammad Al-Fateh: Penakluk Konstantinopel",
  author: "Abdul Latip Talib",
  notes: "Saya membaca tentang strategi dan perancangan Sultan Muhammad Al-Fateh. Saya belajar bahawa ilmu, ketekunan dan disiplin sangat penting untuk mencapai matlamat.",
  language: "ms",
};
function mockProvider(data = { summary: "Ringkasan berdasarkan nota bacaan.", lesson: "Saya belajar nilai ketekunan." }) {
  const calls = [];
  const fetchFn = async (url, request) => {
    calls.push({ url, request, body: JSON.parse(request.body) });
    return {
      ok: true, status: 200,
      json: async () => ({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify({ ...data, needs_more_notes: false }) }] }] }),
    };
  };
  return { fetchFn, calls };
}

test("accepts valid Malay student notes", () => assert.equal(validateReadingInput(input).language, "ms"));
test("accepts English book language", () => assert.equal(validateReadingInput({ ...input, language: "English" }).language, "en"));
test("refuses too-short notes", () => assert.throws(() => validateReadingInput({ ...input, notes: "Good book" }), /40 characters/));
test("refuses absent title", () => assert.throws(() => validateReadingInput({ ...input, title: "" }), /title/));
test("refuses unsupported language", () => assert.throws(() => validateReadingInput({ ...input, language: "zh" }), /Bahasa Melayu/));
test("fails safely if API key is absent", async () => {
  const service = createReadingAssistService({ getKey: () => "" });
  await assert.rejects(service.generate(input), (e) => e.status === 503);
});
test("returns both structured fields and never automatically stores notes", async () => {
  const fake = mockProvider();
  const service = createReadingAssistService({ fetchFn: fake.fetchFn, getKey: () => "fake-development-key" });
  const result = await service.generate(input);
  assert.equal(result.summary, "Ringkasan berdasarkan nota bacaan.");
  assert.equal(result.lesson, "Saya belajar nilai ketekunan.");
  assert.equal(fake.calls.length, 1);
  assert.equal(fake.calls[0].url, "https://api.openai.com/v1/responses");
  assert.equal(fake.calls[0].body.store, false);
  assert.equal(fake.calls[0].body.text.format.type, "json_schema");
  assert.equal(fake.calls[0].body.text.format.strict, true);
  assert.ok(!fake.calls[0].body.input.includes("@moe-dl.edu.my"));
});
test("refuses invalid structured JSON", () => assert.throws(() => extractStructuredResult({ output: [{ content: [{ type: "output_text", text: "not json" }] }] }), /invalid response/));
test("handles needs-more-notes flag", () => {
  const v = extractStructuredResult({ output: [{ content: [{ type: "output_text", text: JSON.stringify({ summary: "", lesson: "", needs_more_notes: true }) }] }] });
  assert.equal(v.needsMoreNotes, true);
});
test("propagates provider rate limit as status 429", async () => {
  const service = createReadingAssistService({ getKey: () => "fake", fetchFn: async () => ({ ok: false, status: 429 }) });
  await assert.rejects(service.generate(input), (e) => e.status === 429);
});
test("truncates outputs to Backup field size", () => {
  const x = extractStructuredResult({ output: [{ content: [{ type: "output_text", text: JSON.stringify({ summary: "a".repeat(2000), lesson: "b".repeat(2000), needs_more_notes: false }) }] }] });
  assert.equal(x.summary.length, 1000);
  assert.equal(x.lesson.length, 1000);
});
