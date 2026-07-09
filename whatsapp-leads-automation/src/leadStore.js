const fs = require('fs');
const path = require('path');

function appendLead(leadsFile, lead) {
  fs.mkdirSync(path.dirname(leadsFile), { recursive: true });
  const record = { ...lead, capturedAt: new Date().toISOString() };
  fs.appendFileSync(leadsFile, JSON.stringify(record) + '\n', 'utf8');
  return record;
}

module.exports = { appendLead };
