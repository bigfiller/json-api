const test = require('node:test');
const assert = require('node:assert/strict');
const { formatLead } = require('../src/formatLead');

test('formats a full lead', () => {
  const text = formatLead({
    name: 'Jane Doe',
    phone: '15551234567',
    message: 'Interested in your product',
    source: 'whatsapp-cloud-api',
  });
  assert.match(text, /Jane Doe/);
  assert.match(text, /15551234567/);
  assert.match(text, /Interested in your product/);
  assert.match(text, /whatsapp-cloud-api/);
});

test('omits missing fields', () => {
  const text = formatLead({ phone: '15551234567', message: 'Hi' });
  assert.doesNotMatch(text, /Name:/);
  assert.match(text, /Phone: 15551234567/);
});
