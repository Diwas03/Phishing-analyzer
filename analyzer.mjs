const addressDomain = (value = '') =>
  value.match(/@([a-z0-9.-]+\.[a-z0-9-]+)(?=[>\s,;]|$)/i)?.[1].toLowerCase();

function parseMessage(message) {
  const normalized = message.replace(/\r\n?/g, '\n').trim();
  const separator = normalized.indexOf('\n\n');
  const headerBlock = separator === -1 ? normalized : normalized.slice(0, separator);
  const headers = new Map();
  let current;
  for (const line of headerBlock.split('\n')) {
    if (current && /^[ \t]/.test(line)) {
      headers.set(current, headers.get(current) + ' ' + line.trim());
      continue;
    }
    const header = line.match(/^([\w-]+):[ \t]*(.*)$/);
    if (!header) break;
    current = header[1].toLowerCase();
    headers.set(current, [headers.get(current), header[2]].filter(Boolean).join(' '));
  }
  const body = headers.size && separator !== -1 ? normalized.slice(separator + 2) : normalized;
  return { headers, body };
}

export function analyzeEmail(message) {
  const { headers, body } = parseMessage(message);
  const findings = [];
  const add = (title, detail, weight) => findings.push({ title, detail, weight });
  const from = addressDomain(headers.get('from'));
  const replyTo = addressDomain(headers.get('reply-to'));
  if (from && replyTo && from !== replyTo) {
    add('Different reply-to domain', `The sender uses ${from}, while replies go to ${replyTo}.`, 2);
  }
  const authentication = headers.get('authentication-results') ?? '';
  const failures = ['spf', 'dkim', 'dmarc'].filter(method =>
    new RegExp(`\\b${method}\\s*=\\s*fail\\b`, 'i').test(authentication));
  if (failures.length) {
    add('Reported authentication failure', `The pasted headers report failure for ${failures.join(', ').toUpperCase()}.`, 2);
  }

  const content = `${headers.get('subject') ?? ''}\n${body}`;
  if (/\b(urgent|act now|immediately|within 24 hours|final warning|account (?:will be )?suspend(?:ed)?|expires today)\b/i.test(content)) {
    add('Pressure or urgency', 'The message uses language that may rush you into taking action.', 1);
  }
  if (/\b(?:verify|confirm|enter|provide|send|share|reset)\b[^.!?\n]{0,60}\b(?:password|verification code|one[- ]time (?:code|password)|bank details|credit card|credentials|seed phrase)\b/i.test(content)) {
    add('Request involving sensitive information', 'The message asks you to verify, enter, send, or change sensitive information.', 3);
  }
  if (/\b(?:gift cards?|wire transfer|crypto(?:currency)? payment|new bank account)\b/i.test(content)) {
    add('Payment-related language', 'Independently confirm any payment or change in banking instructions.', 2);
  }

  const urls = new Set();
  for (const match of body.matchAll(/\bhttps?:\/\/[^\s<>"'`]+/gi)) {
    try {
      urls.add(new URL(match[0].replace(/[),.;!?\]]+$/, '')).href);
    } catch {
      // Ignore text that does not parse as a URL.
    }
  }

  const parsedUrls = [...urls].map(value => new URL(value));
  if (parsedUrls.some(url => url.username || url.password)) {
    add('Link includes user information', 'A link contains information before its actual hostname, which can make the destination misleading.', 3);
  }
  if (parsedUrls.some(url => /^\[|^\d+\.\d+\.\d+\.\d+$/.test(url.hostname))) {
    add('Link uses an IP address', 'At least one link points directly to an IP address.', 2);
  }
  if (parsedUrls.some(url => url.hostname.split('.').some(label => label.startsWith('xn--')))) {
    add('Internationalized hostname', 'Inspect the hostname carefully for letters that resemble those of a trusted domain.', 1);
  }
  if (parsedUrls.some(url => ['bit.ly', 'tinyurl.com', 't.co', 'ow.ly', 'is.gd'].includes(url.hostname))) {
    add('Shortened link', 'A short link hides its final destination.', 1);
  }

  findings.sort((a, b) => b.weight - a.weight);
  const score = findings.reduce((total, finding) => total + finding.weight, 0);
  const level = score >= 5 ? 'high' : score >= 2 ? 'elevated' : 'low';
  return { level, findings, linkCount: urls.size };
}
