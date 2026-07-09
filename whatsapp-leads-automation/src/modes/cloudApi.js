const crypto = require('crypto');
const express = require('express');
const { config, assertCloudApiConfig } = require('../config');
const { appendLead } = require('../leadStore');
const { formatLead } = require('../formatLead');

const GRAPH_API_VERSION = 'v20.0';

function verifySignature(req, res, buf) {
  if (!config.cloudApi.appSecret) return; // signature check disabled if no secret configured
  const signature = req.get('x-hub-signature-256');
  if (!signature) {
    throw new Error('Missing x-hub-signature-256 header');
  }
  const expected = 'sha256=' + crypto
    .createHmac('sha256', config.cloudApi.appSecret)
    .update(buf)
    .digest('hex');
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new Error('Invalid webhook signature');
  }
}

async function sendCloudApiMessage(toNumber, text) {
  const url = `https://graph.facebook.com/${GRAPH_API_VERSION}/${config.cloudApi.phoneNumberId}/messages`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.cloudApi.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: toNumber,
      type: 'text',
      text: { body: text },
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Failed to send WhatsApp message to ${toNumber}: ${res.status} ${body}`);
  }
  return res.json();
}

function extractLeadsFromWebhookBody(body) {
  const leads = [];
  for (const entry of body.entry || []) {
    for (const change of entry.changes || []) {
      const value = change.value || {};
      const messages = value.messages || [];
      const contacts = value.contacts || [];
      for (const msg of messages) {
        const contact = contacts.find((c) => c.wa_id === msg.from);
        leads.push({
          name: contact?.profile?.name || null,
          phone: msg.from,
          message: msg.text?.body || `[${msg.type} message]`,
          source: 'whatsapp-cloud-api',
        });
      }
    }
  }
  return leads;
}

function createApp() {
  assertCloudApiConfig();
  const app = express();
  app.use(express.json({ verify: verifySignature }));

  app.get('/webhook', (req, res) => {
    const mode = req.query['hub.mode'];
    const token = req.query['hub.verify_token'];
    const challenge = req.query['hub.challenge'];
    if (mode === 'subscribe' && token === config.cloudApi.verifyToken) {
      return res.status(200).send(challenge);
    }
    return res.sendStatus(403);
  });

  app.post('/webhook', async (req, res) => {
    // Acknowledge immediately; WhatsApp expects a fast 200 response.
    res.sendStatus(200);
    try {
      const leads = extractLeadsFromWebhookBody(req.body);
      for (const lead of leads) {
        appendLead(config.leadsFile, lead);
        console.log(`[lead] captured from ${lead.phone}`);
        const text = formatLead(lead);
        await Promise.all(
          config.cloudApi.forwardNumbers.map((number) =>
            sendCloudApiMessage(number, text).catch((err) =>
              console.error(`[forward] ${err.message}`)
            )
          )
        );
      }
    } catch (err) {
      console.error('[webhook] error handling payload:', err.message);
    }
  });

  app.use((err, req, res, next) => {
    console.error('[webhook] rejected:', err.message);
    res.sendStatus(401);
  });

  return app;
}

function start() {
  const app = createApp();
  app.listen(config.cloudApi.port, () => {
    console.log(`[cloud-api] webhook server listening on port ${config.cloudApi.port}`);
    console.log(`[cloud-api] verify URL: GET /webhook, receive URL: POST /webhook`);
    if (config.cloudApi.forwardNumbers.length) {
      console.log(`[cloud-api] forwarding leads to: ${config.cloudApi.forwardNumbers.join(', ')}`);
    }
  });
}

module.exports = { start, createApp, extractLeadsFromWebhookBody };
