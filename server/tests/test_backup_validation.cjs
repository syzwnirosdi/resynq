const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const file = path.join(__dirname, '../../client/src/pages/Backup.jsx');
const code = fs.readFileSync(file, 'utf8');
const start = code.indexOf('  const validateForm =');
const end = code.indexOf('  /* =======================================================\n     SAVE', start);
if (start < 0 || end < 0) throw new Error('Validation function not found');
const part = code.slice(start, end);
const call = new Function('form', 'language', 'mode', part + '\nreturn validateForm(mode);');
const filled = {
  category: 'Non-Fiction', materialType: 'Physical Book', language: 'Bahasa Melayu',
  title: 'Sultan Muhammad Al-Fateh', author: 'Abdul Latip Talib',
  publicationYear: '2010', pageCount: '300', publisher: 'Example Publisher',
  summary: 'A valid reading summary', lesson: 'A valid lesson'
};
const validate = (part, mode='backup', lang='EN') => call({...filled, ...part}, lang, mode);

test('Draft accepts title and author with incomplete fields', () => {
  assert.equal(validate({category:'', materialType:'', language:'', publicationYear:'',pageCount:'',publisher:'', summary:'',lesson:''},'draft'),'');
});
test('Draft still requires title and author', () => {
  assert.match(validate({title:''}, 'draft'), /title and author/);
});
test('Save Backup requires publication year', () => {
  assert.match(validate({publicationYear:''}), /Publication year is required/);
});
test('Save Backup requires page count', () => {
  assert.match(validate({pageCount:''}), /Page count is required/);
});
test('Save Backup requires publisher', () => {
  assert.match(validate({publisher:'  '}), /Publisher is required/);
});
test('Save Backup requires full reflection', () => {
  assert.match(validate({lesson:''}), /Complete category/);
});
test('Invalid year rejected for drafts and backups', () => {
  assert.match(validate({publicationYear:'20a6'},'draft'), /4 digits/);
  assert.match(validate({publicationYear:'20a6'},'backup'), /4 digits/);
});
test('Page count must be a positive integer', () => {
  for(const v of ['-2','0','1.5','abc']) assert.match(validate({pageCount:v},'draft'), /positive whole number/);
});
test('Complete backup passes validation', () => {
  assert.equal(validate({}), '');
});
test('BM translation for missing year', () => {
  assert.match(validate({publicationYear:''},'backup','BM'), /tahun penerbitan/);
});
test('Save request remains DRAFT pending AINS completion', () => {
  assert.ok(code.includes('status:\n                    "DRAFT"'));
});
test('AI assistant is present, Smart Book assistant removed', () => {
  assert.ok(code.includes('<AIReadingAssistant'));
  assert.ok(!code.includes('SmartBookAssistant'));
});
