const qrcode = require('qrcode-terminal');
const { Client, LocalAuth } = require('whatsapp-web.js');
const { config, assertWebClientConfig } = require('../config');
const { appendLead } = require('../leadStore');
const { formatLead } = require('../formatLead');

function warnAboutRisk() {
  console.warn(
    '[web-client] EXPERIMENTAL MODE: this drives a real WhatsApp Web session ' +
      'through an unofficial library. It is NOT sanctioned by WhatsApp and can ' +
      'result in your number being banned. Use at your own risk, ideally with a ' +
      'number that is not business-critical.'
  );
}

async function findGroupChat(client, groupName) {
  const chats = await client.getChats();
  const group = chats.find((chat) => chat.isGroup && chat.name === groupName);
  if (!group) {
    throw new Error(
      `No group named "${groupName}" found among this account's chats. Check GROUP_NAME and that this number is a member of the group.`
    );
  }
  return group;
}

function start() {
  assertWebClientConfig();
  warnAboutRisk();

  const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: { args: ['--no-sandbox'] },
  });

  client.on('qr', (qr) => {
    console.log('[web-client] scan this QR code with WhatsApp Business (Linked Devices):');
    qrcode.generate(qr, { small: true });
  });

  client.on('ready', () => {
    console.log('[web-client] connected and ready.');
  });

  client.on('message', async (msg) => {
    try {
      const chat = await msg.getChat();
      // Only treat direct messages to this number as leads; ignore messages
      // already inside groups (including the forwarding target group itself).
      if (chat.isGroup) return;

      const contact = await msg.getContact();
      const lead = {
        name: contact.pushname || contact.name || null,
        phone: msg.from.replace('@c.us', ''),
        message: msg.body,
        source: 'whatsapp-web-client',
      };
      appendLead(config.leadsFile, lead);
      console.log(`[lead] captured from ${lead.phone}`);

      const group = await findGroupChat(client, config.webClient.groupName);
      await group.sendMessage(formatLead(lead));
    } catch (err) {
      console.error('[web-client] error handling message:', err.message);
    }
  });

  client.initialize();
  return client;
}

module.exports = { start };
