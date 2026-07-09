const test = require('node:test');
const assert = require('node:assert/strict');
const { extractLeadsFromWebhookBody } = require('../src/modes/cloudApi');

test('extracts a lead from a Cloud API webhook payload', () => {
  const body = {
    entry: [
      {
        changes: [
          {
            value: {
              contacts: [{ profile: { name: 'Jane Doe' }, wa_id: '15551234567' }],
              messages: [
                { from: '15551234567', type: 'text', text: { body: 'Hi, is this available?' } },
              ],
            },
          },
        ],
      },
    ],
  };
  const leads = extractLeadsFromWebhookBody(body);
  assert.equal(leads.length, 1);
  assert.deepEqual(leads[0], {
    name: 'Jane Doe',
    phone: '15551234567',
    message: 'Hi, is this available?',
    source: 'whatsapp-cloud-api',
  });
});

test('handles non-text messages and missing contact profile', () => {
  const body = {
    entry: [
      {
        changes: [
          {
            value: {
              contacts: [],
              messages: [{ from: '15559999999', type: 'image' }],
            },
          },
        ],
      },
    ],
  };
  const leads = extractLeadsFromWebhookBody(body);
  assert.equal(leads.length, 1);
  assert.equal(leads[0].name, null);
  assert.equal(leads[0].message, '[image message]');
});

test('returns no leads for status-only payloads', () => {
  const body = { entry: [{ changes: [{ value: { statuses: [{ id: 'abc' }] } }] }] };
  assert.deepEqual(extractLeadsFromWebhookBody(body), []);
});
