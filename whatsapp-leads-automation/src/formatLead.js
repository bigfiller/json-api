function formatLead({ name, phone, message, source }) {
  const lines = [
    '📩 *New WhatsApp lead*',
    name ? `Name: ${name}` : null,
    phone ? `Phone: ${phone}` : null,
    source ? `Source: ${source}` : null,
    message ? `Message: ${message}` : null,
  ].filter(Boolean);
  return lines.join('\n');
}

module.exports = { formatLead };
