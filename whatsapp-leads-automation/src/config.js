require('dotenv').config();
const path = require('path');

const mode = process.env.MODE || 'cloud-api';

if (!['cloud-api', 'web-client'].includes(mode)) {
  throw new Error(`Invalid MODE "${mode}". Use "cloud-api" or "web-client".`);
}

const config = {
  mode,
  leadsFile: path.resolve(process.cwd(), process.env.LEADS_FILE || './data/leads.jsonl'),
  cloudApi: {
    token: process.env.WHATSAPP_TOKEN || '',
    phoneNumberId: process.env.PHONE_NUMBER_ID || '',
    verifyToken: process.env.VERIFY_TOKEN || '',
    appSecret: process.env.APP_SECRET || '',
    port: Number(process.env.PORT) || 3000,
    forwardNumbers: (process.env.FORWARD_NUMBERS || '')
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean),
  },
  webClient: {
    groupName: process.env.GROUP_NAME || '',
  },
};

function assertCloudApiConfig() {
  const missing = ['token', 'phoneNumberId', 'verifyToken']
    .filter((key) => !config.cloudApi[key]);
  if (missing.length) {
    throw new Error(
      `Missing required cloud-api env vars: ${missing.map((k) => k.toUpperCase()).join(', ')}. See .env.example.`
    );
  }
  if (config.cloudApi.forwardNumbers.length === 0) {
    console.warn('[config] FORWARD_NUMBERS is empty — leads will be captured but not forwarded to anyone.');
  }
}

function assertWebClientConfig() {
  if (!config.webClient.groupName) {
    throw new Error('Missing required web-client env var: GROUP_NAME. See .env.example.');
  }
}

module.exports = { config, assertCloudApiConfig, assertWebClientConfig };
