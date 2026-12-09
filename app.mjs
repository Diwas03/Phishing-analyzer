const storageKey = 'risk-register.v1';
const sampleSetupKey = 'risk-register.sample-setup';
const get = (id) => document.getElementById(id);
const form = get('risk-form');
const editor = get('editor');
const fields = ['title', 'owner', 'category', 'description', 'likelihood', 'impact', 'status', 'due', 'mitigation'];
let risks = [];
let editingId;
let selectedCell;
let storageReadable = true;
let savedRegister;
let sampleSetupComplete;

try {
  savedRegister = localStorage.getItem(storageKey);
  sampleSetupComplete = localStorage.getItem(sampleSetupKey) === 'done';
  risks = JSON.parse(savedRegister ?? '[]');
  if (!Array.isArray(risks)) throw new Error('Invalid register');
} catch {
  storageReadable = false;
  risks = [];
  get('notice').textContent = 'Saved risks could not be loaded. Editing is unavailable to protect your saved data.';
  get('add').disabled = true;
}

const samples = [
  {
    id: 'sample-payment-outage',
    title: 'Payment provider outage',
    owner: 'Operations',
    category: 'Third-party services',
    description: 'A provider outage could prevent customers from completing purchases.',
    likelihood: '4',
    impact: '5',
    status: 'In progress',
    dueOffset: -7,
    mitigation: 'Set up failed-payment alerts and test a backup payment provider.',
  },
  {
    id: 'sample-delivery-delay',
    title: 'Supplier delivery delay',
    owner: 'Procurement',
    category: 'Supply chain',
    description: 'Late shipments could delay customer orders.',
    likelihood: '4',
    impact: '3',
    status: 'Open',
    dueOffset: 14,
    mitigation: 'Confirm lead times weekly and qualify a second supplier.',
  },
  {
    id: 'sample-staffing-gap',
    title: 'Support coverage gap',
    owner: 'Customer Support',
    category: 'Staffing',
    description: 'Overlapping leave could increase response times during peak hours.',
    likelihood: '3',
    impact: '3',
    status: 'Mitigated',
    dueOffset: 21,
    mitigation: 'Cross-train two teammates and publish a backup rota.',
  },
  {
    id: 'sample-reporting-error',
    title: 'Monthly reporting error',
    owner: 'Finance',
    category: 'Reporting',
    description: 'A manual spreadsheet update could result in inconsistent figures.',
    likelihood: '2',
    impact: '2',
    status: 'Closed',
    dueOffset: -14,
    mitigation: 'Automate the source import and reconcile totals before publication.',
  },
];

function rating(risk) {
  const score = Number(risk.likelihood) * Number(risk.impact);
  const severity = score >= 20 ? 'Critical' : score >= 12 ? 'High' : score >= 6 ? 'Medium' : 'Low';
  return { score, severity };
}

function isOpen(risk) {
  return risk.status === 'Open' || risk.status === 'In progress';
}

function localDate(offset = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offset);
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
}

function save(next, message) {
  if (!storageReadable) return false;
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    window.alert('This browser could not save the risk register. Your existing records were kept.');
    return false;
  }
  risks = next;
  get('notice').textContent = message;
  render();
  return true;
}

function visibleRisks() {
  const query = get('search').value.trim().toLowerCase();
  const status = get('status-filter').value;
  const severity = get('severity-filter').value;
  return risks.filter((risk) =>
    [risk.title, risk.owner, risk.category, risk.description, risk.mitigation].join(' ').toLowerCase().includes(query)
    && (!status || risk.status === status)
    && (!severity || rating(risk).severity === severity)
    && (!selectedCell || (Number(risk.likelihood) === selectedCell.likelihood && Number(risk.impact) === selectedCell.impact))
  ).sort((a, b) => rating(b).score - rating(a).score || a.title.localeCompare(b.title));
}

function appendText(parent, tag, text) {
  const element = document.createElement(tag);
  element.textContent = text;
  parent.append(element);
  return element;
}

const matrixCells = [];
const matrix = get('matrix');
appendText(matrix, 'span', 'Impact →').className = 'matrix-axis';
appendText(matrix, 'span', 'Likelihood ↓');
for (let impact = 1; impact <= 5; impact++) {
  appendText(matrix, 'span', impact);
}
for (let likelihood = 5; likelihood >= 1; likelihood--) {
  appendText(matrix, 'span', likelihood);
  for (let impact = 1; impact <= 5; impact++) {
    const severity = rating({ likelihood, impact }).severity;
    const button = appendText(matrix, 'button', '');
    button.className = `risk-color ${severity.toLowerCase()}`;
    const cell = { likelihood, impact, severity, button };
    button.onclick = () => {
      selectedCell = selectedCell === cell ? undefined : cell;
      get('severity-filter').value = '';
      render();
    };
    matrixCells.push(cell);
  }
}

const severityBars = ['Critical', 'High', 'Medium', 'Low'].map((severity) => {
  const button = appendText(get('severity-chart'), 'button', '');
  button.className = 'severity-row';
  appendText(button, 'span', severity);
  const track = appendText(button, 'span', '');
  track.className = 'severity-track';
  track.setAttribute('aria-hidden', 'true');
  const bar = appendText(track, 'span', '');
  bar.className = `severity-bar ${severity.toLowerCase()}`;
  const count = appendText(button, 'strong', '');
  button.onclick = () => {
    const filter = get('severity-filter');
    filter.value = filter.value === severity ? '' : severity;
    selectedCell = undefined;
    render();
  };
  return { severity, button, bar, count };
});

function renderVisuals() {
  const cellCounts = new Map();
  const severityCounts = new Map();
  for (const risk of risks) {
    const key = `${risk.likelihood},${risk.impact}`;
    const { severity } = rating(risk);
    cellCounts.set(key, (cellCounts.get(key) ?? 0) + 1);
    severityCounts.set(severity, (severityCounts.get(severity) ?? 0) + 1);
  }

  for (const cell of matrixCells) {
    const { likelihood, impact, severity, button } = cell;
    const count = cellCounts.get(`${likelihood},${impact}`) ?? 0;
    const label = `Likelihood ${likelihood}, impact ${impact}, ${severity}: ${count} ${count === 1 ? 'risk' : 'risks'}`;
    button.textContent = count || '–';
    button.title = label;
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(selectedCell === cell));
  }

  for (const { severity, button, bar, count } of severityBars) {
    const total = severityCounts.get(severity) ?? 0;
    count.textContent = total;
    bar.style.width = `${risks.length ? total / risks.length * 100 : 0}%`;
    button.setAttribute('aria-pressed', String(get('severity-filter').value === severity));
  }

  const clear = get('clear-matrix');
  clear.hidden = !selectedCell;
  if (selectedCell) clear.textContent = `Clear matrix filter (${selectedCell.likelihood} × ${selectedCell.impact})`;
}

get('clear-matrix').onclick = () => {
  selectedCell = undefined;
  render();
  get('search').focus();
};

function render() {
  const open = risks.filter(isOpen);
  const today = localDate();
  get('total').textContent = risks.length;
  get('open').textContent = open.length;
  get('high').textContent = open.filter((risk) => rating(risk).score >= 12).length;
  get('overdue').textContent = open.filter((risk) => risk.due && risk.due < today).length;
  get('samples').disabled = !storageReadable || samples.every((sample) => risks.some((risk) => risk.id === sample.id));
  get('export').disabled = risks.length === 0;
  renderVisuals();
  const visible = visibleRisks();
  get('count').textContent = `${visible.length} of ${risks.length} risks`;
  get('empty').hidden = visible.length > 0;
  get('empty').textContent = risks.length ? 'No risks match your filters.' : 'Your register is empty. Add a risk to get started.';
  const rows = get('rows');
  rows.replaceChildren();

  for (const risk of visible) {
    const row = rows.insertRow();
    const title = row.insertCell();
    appendText(title, 'strong', risk.title);
    if (samples.some((sample) => sample.id === risk.id)) appendText(title, 'small', 'Sample risk');
    if (risk.category) appendText(title, 'small', risk.category);
    row.insertCell().textContent = risk.owner || 'Unassigned';
    const { score, severity } = rating(risk);
    appendText(row.insertCell(), 'span', `${severity} · ${score}`).className = `badge ${severity.toLowerCase()}`;
    row.insertCell().textContent = risk.status;
    const due = row.insertCell();
    due.textContent = risk.due || '—';
    if (isOpen(risk) && risk.due && risk.due < today) appendText(due, 'small', 'Overdue');
    const actions = row.insertCell();
    const edit = appendText(actions, 'button', 'Edit');
    edit.className = 'secondary';
    edit.setAttribute('aria-label', `Edit ${risk.title}`);
    edit.onclick = () => openEditor(risk);
    const remove = appendText(actions, 'button', 'Delete');
    remove.className = 'secondary';
    remove.setAttribute('aria-label', `Delete ${risk.title}`);
    remove.onclick = () => {
      if (window.confirm(`Delete “${risk.title}”?`)) {
        save(risks.filter((item) => item.id !== risk.id), 'Risk deleted.');
      }
    };
  }
}

function updateScore() {
  const { score, severity } = rating(Object.fromEntries(new FormData(form)));
  get('score').textContent = `Risk score: ${score} / 25 · ${severity}`;
}

function openEditor(risk) {
  editingId = risk?.id;
  form.reset();
  form.elements.namedItem('title').setCustomValidity('');
  get('editor-title').textContent = risk ? 'Edit risk' : 'Add risk';
  if (risk) {
    for (const field of fields) form.elements.namedItem(field).value = risk[field];
  }
  updateScore();
  editor.showModal();
  form.elements.namedItem('title').focus();
}

function csvCell(value) {
  const text = String(value ?? '');
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

function missingSamples() {
  return samples
    .filter((sample) => !risks.some((risk) => risk.id === sample.id))
    .map(({ dueOffset, ...risk }) => ({ ...risk, due: localDate(dueOffset) }));
}

get('samples').onclick = () => {
  const additions = missingSamples();
  if (additions.length && save([...risks, ...additions], 'Sample risks added.')) {
    selectedCell = undefined;
    for (const id of ['search', 'status-filter', 'severity-filter']) get(id).value = '';
    render();
  }
};

get('add').onclick = () => openEditor();
get('cancel').onclick = () => editor.close();
form.addEventListener('input', () => {
  form.elements.namedItem('title').setCustomValidity('');
  updateScore();
});
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const risk = Object.fromEntries([...new FormData(form)].map(([key, value]) => [key, value.trim()]));
  if (!risk.title) {
    const title = form.elements.namedItem('title');
    title.setCustomValidity('Enter a risk title.');
    title.reportValidity();
    return;
  }
  risk.id = editingId ?? crypto.randomUUID();
  const next = editingId ? risks.map((item) => item.id === editingId ? risk : item) : [...risks, risk];
  if (save(next, editingId ? 'Risk updated.' : 'Risk added.')) editor.close();
});

for (const id of ['search', 'status-filter']) get(id).addEventListener('input', render);
get('severity-filter').addEventListener('input', () => {
  selectedCell = undefined;
  render();
});
get('export').onclick = () => {
  const rows = [['Title', 'Owner', 'Category', 'Description', 'Likelihood', 'Impact', 'Score', 'Severity', 'Status', 'Due date', 'Mitigation']];
  for (const risk of risks) {
    const { score, severity } = rating(risk);
    rows.push([risk.title, risk.owner, risk.category, risk.description, risk.likelihood, risk.impact, score, severity, risk.status, risk.due, risk.mitigation]);
  }
  const csv = rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `risk-register-${localDate()}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
function initializeSamples() {
  if (!storageReadable || sampleSetupComplete) return false;

  const additions = missingSamples();
  // An empty saved register or an existing sample means the user already managed samples.
  const shouldSeed = savedRegister === null || (risks.length > 0 && additions.length === samples.length);
  const seeded = shouldSeed && save([...risks, ...additions], 'Four sample risks added. You can edit or delete them.');
  if (seeded || !shouldSeed) {
    try {
      localStorage.setItem(sampleSetupKey, 'done');
    } catch {
      get('notice').textContent = 'This browser could not remember that sample setup is complete.';
    }
  }
  return seeded;
}

if (!initializeSamples()) render();
