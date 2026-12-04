import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzeEmail } from './analyzer.mjs';

test('ordinary mail has no detected warning signs', () => {
  assert.deepEqual(analyzeEmail('Subject: Lunch\n\nSee you at noon.'), {
    level: 'low', findings: [], linkCount: 0,
  });
});

test('combines sender mismatch, urgency, and a password request', () => {
  const result = analyzeEmail(
    'From: Help <help@example.com>\r\nReply-To: reply@example.net\r\nSubject: Urgent\r\n\r\nVerify your password immediately.',
  );
  assert.equal(result.level, 'high');
  assert.equal(result.findings.length, 3);
});

test('reads folded authentication headers', () => {
  const result = analyzeEmail(
    'Authentication-Results: inbox.example;\n spf=pass; dmarc=fail\n\nHello.',
  );
  assert.equal(result.level, 'elevated');
  assert.match(result.findings[0].detail, /DMARC/);
  assert.doesNotMatch(result.findings[0].detail, /SPF/);
});

test('deduplicates links and checks their actual hostnames', () => {
  const result = analyzeEmail(
    'See https://example.com@192.0.2.1/path and (https://example.com@192.0.2.1/path).',
  );
  assert.equal(result.linkCount, 1);
  assert.equal(result.level, 'high');
  assert.equal(result.findings.length, 2);
});

test('treats malformed URLs as text', () => {
  assert.equal(analyzeEmail('Look at https://[broken and javascript:alert(1)').linkCount, 0);
});
