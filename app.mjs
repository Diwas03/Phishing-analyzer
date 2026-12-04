import { analyzeEmail } from './analyzer.mjs';

const form = document.querySelector('#form');
const email = document.querySelector('#email');
const report = document.querySelector('#report');

const example = `From: Support <support@example.com>
Reply-To: help@example.net
Subject: Urgent: confirm your account

Act now to verify your password within 24 hours.
https://example.org/account`;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function clearReport() {
  const empty = element('div', '', 'empty');
  const icon = element('span', '◎');
  icon.setAttribute('aria-hidden', 'true');
  empty.append(icon, element('p', 'Paste an email to see its warning signs here.'));
  report.replaceChildren(empty);
}

function render({ level, findings, linkCount }) {
  const labels = { high: 'High concern', elevated: 'Elevated concern', low: 'Low concern' };
  const summary = element('div', '', 'summary');
  summary.dataset.level = level;
  const count = `${linkCount} ${linkCount === 1 ? 'link' : 'links'} found. No links were opened.`;
  summary.append(element('h3', labels[level]), element('p', count));
  report.replaceChildren(summary);
  if (findings.length === 0) {
    summary.append(element('p', 'No common warning signs detected. This does not verify the sender or guarantee the email is safe.'));
    return;
  }
  const list = element('ul', '', 'findings');
  for (const { title, detail } of findings) {
    const item = element('li', '', 'finding');
    item.append(element('strong', title), element('p', detail));
    list.append(item);
  }
  report.append(list);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  if (!email.value.trim()) {
    email.setCustomValidity('Paste an email to analyze.');
    email.reportValidity();
    return;
  }
  render(analyzeEmail(email.value));
});

email.addEventListener('input', () => {
  email.setCustomValidity('');
  if (!report.querySelector('.empty')) clearReport();
});

form.addEventListener('reset', () => {
  email.setCustomValidity('');
  clearReport();
});

document.querySelector('#sample').addEventListener('click', () => {
  email.value = example;
  email.setCustomValidity('');
  form.requestSubmit();
});
