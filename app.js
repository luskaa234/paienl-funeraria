const services = [
  ['Urna', 'Unidade funerária'],
  ['Velas', 'Pacote de velas'],
  ['Vestimenta masculina', 'Calça, camisa, meia e terno'],
  ['Vestimenta feminina', 'Mortalha, meia, véu e blazer'],
  ['Câmara ardente', 'Conjunto de castiçais'],
  ['Resgate', 'Remoção e transporte'],
  ['Entrega', 'Entrega de materiais'],
  ['Enterro', 'Serviço de sepultamento'],
  ['Traslado', 'Transporte intermunicipal'],
  ['Coroa de flores', 'Arranjo floral'],
  ['Aviso de falecimento', 'Publicação em redes sociais'],
  ['Ornamentação da urna', 'Higienização e acabamento externo'],
  ['Conservação do corpo', 'Tanatopraxia'],
  ['Kit café', 'Café, açúcar, leite, biscoitos e alimentos'],
  ['Cadeiras', 'Locação por unidade'],
  ['Tenda', 'Locação de estrutura']
];

const DRAFT_KEY = 'monteSinaiDraft';
const HISTORY_KEY = 'monteSinaiHistory';
const defaultServiceNames = new Set(services.map(([name]) => name));
let current = 1;
let activeRecordId = null;
const totalSteps = 7;
const list = document.getElementById('servicesList');
const tpl = document.getElementById('serviceTemplate');
const form = document.getElementById('funeralForm');
const appShell = document.querySelector('.app-shell');
const sidebarToggle = document.getElementById('sidebarToggle');
const mobileMenuToggle = document.getElementById('mobileMenuToggle');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
const historyPanel = document.getElementById('historyPanel');
const historyList = document.getElementById('historyList');
const documentType = document.getElementById('documentType');
const recordStatus = document.getElementById('recordStatus');

document.querySelectorAll('.step').forEach(step => {
  if (!step.title) step.title = step.textContent.trim().replace(/\s+/g, ' ');
});

function isMobileView() {
  return matchMedia('(max-width: 860px)').matches;
}

function setSidebarCollapsed(collapsed) {
  appShell.classList.toggle('sidebar-collapsed', collapsed);
  sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
  sidebarToggle.setAttribute('aria-label', collapsed ? 'Expandir menu' : 'Recuar menu');
  sidebarToggle.textContent = collapsed ? '>' : '<';
  localStorage.setItem('monteSinaiSidebarCollapsed', collapsed ? '1' : '0');
}

function openSidebar() {
  document.body.classList.add('sidebar-open');
  mobileMenuToggle.setAttribute('aria-expanded', 'true');
}

function closeSidebar() {
  document.body.classList.remove('sidebar-open');
  mobileMenuToggle.setAttribute('aria-expanded', 'false');
}

sidebarToggle.addEventListener('click', () => setSidebarCollapsed(!appShell.classList.contains('sidebar-collapsed')));
mobileMenuToggle.addEventListener('click', () => document.body.classList.contains('sidebar-open') ? closeSidebar() : openSidebar());
sidebarBackdrop.addEventListener('click', closeSidebar);
addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    closeSidebar();
    closeHistory();
  }
});
addEventListener('resize', () => {
  if (!isMobileView()) closeSidebar();
});
setSidebarCollapsed(localStorage.getItem('monteSinaiSidebarCollapsed') === '1');

function addService(name, desc, removable = false) {
  const node = tpl.content.firstElementChild.cloneNode(true);
  node.querySelector('.service-name').textContent = name;
  node.querySelector('.service-desc').textContent = desc;
  node.dataset.name = name;
  node.dataset.desc = desc;
  node.dataset.custom = removable ? '1' : '0';
  if (!removable) node.querySelector('.remove-service').style.visibility = 'hidden';
  node.querySelectorAll('input').forEach(input => input.addEventListener('input', calc));
  node.querySelector('.remove-service').onclick = () => {
    node.remove();
    calc();
  };
  list.appendChild(node);
  return node;
}

services.forEach(service => addService(...service));

document.getElementById('addCustom').onclick = () => {
  const name = prompt('Nome do item personalizado:');
  if (!name) return;
  addService(name.trim(), 'Item personalizado', true);
};

function money(value) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);
}

function calc() {
  let subtotal = 0;
  document.querySelectorAll('.service-row').forEach(row => {
    if (row.querySelector('.service-enabled').checked) {
      subtotal += (+row.querySelector('.service-qty').value || 0) * (+row.querySelector('.service-price').value || 0);
    }
  });
  const total = subtotal - (+discount.value || 0) + (+addition.value || 0);
  document.getElementById('subtotal').textContent = money(subtotal);
  document.getElementById('total').textContent = money(total);
}

document.getElementById('discount').addEventListener('input', calc);
document.getElementById('addition').addEventListener('input', calc);

function showStep(stepNumber) {
  current = Math.max(1, Math.min(totalSteps, stepNumber));
  document.querySelectorAll('.form-step').forEach(section => section.classList.toggle('active', +section.dataset.step === current));
  document.querySelectorAll('.step').forEach(step => step.classList.toggle('active', +step.dataset.step === current));
  const pct = (current / totalSteps) * 100;
  progressBar.style.width = `${pct}%`;
  progressBarMobile.style.width = `${pct}%`;
  mobileStep.textContent = `Etapa ${current} de ${totalSteps}`;
  prevBtn.style.visibility = current === 1 ? 'hidden' : 'visible';
  nextBtn.style.display = current === totalSteps ? 'none' : 'inline-block';
  if (isMobileView()) closeSidebar();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.querySelectorAll('.step').forEach(button => button.onclick = () => showStep(+button.dataset.step));
prevBtn.onclick = () => showStep(current - 1);
nextBtn.onclick = () => showStep(current + 1);

function setupSignature(id) {
  const canvas = document.getElementById(id);
  const ctx = canvas.getContext('2d');
  let drawing = false;
  function resize() {
    canvas.width = canvas.clientWidth * devicePixelRatio;
    canvas.height = canvas.clientHeight * devicePixelRatio;
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
  }
  resize();
  addEventListener('resize', resize);
  const pos = event => {
    const rect = canvas.getBoundingClientRect();
    const point = event.touches?.[0] || event;
    return { x: point.clientX - rect.left, y: point.clientY - rect.top };
  };
  const start = event => {
    drawing = true;
    const point = pos(event);
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    event.preventDefault();
  };
  const move = event => {
    if (!drawing) return;
    const point = pos(event);
    ctx.lineTo(point.x, point.y);
    ctx.stroke();
    event.preventDefault();
  };
  const end = () => drawing = false;
  canvas.addEventListener('pointerdown', start);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointerleave', end);
  return () => ctx.clearRect(0, 0, canvas.width, canvas.height);
}

const clearers = {
  sigContratante: setupSignature('sigContratante'),
  sigRepresentante: setupSignature('sigRepresentante')
};
document.querySelectorAll('[data-clear]').forEach(button => button.onclick = () => clearers[button.dataset.clear]());

function getHistory() {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY)) || [];
  } catch {
    return [];
  }
}

function setHistory(records) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(records.slice(0, 80)));
}

function collectFormData() {
  const data = Object.fromEntries(new FormData(form).entries());
  data.desconto = document.getElementById('discount').value || '0';
  data.acrescimo = document.getElementById('addition').value || '0';
  data.autoriza_tanato = document.getElementById('autorizaTanato').checked ? 'on' : '';
  data.services = [...document.querySelectorAll('.service-row')]
    .filter(row => row.querySelector('.service-enabled').checked)
    .map(row => ({
      name: row.dataset.name,
      desc: row.dataset.desc || 'Item personalizado',
      qty: row.querySelector('.service-qty').value,
      price: row.querySelector('.service-price').value
    }));
  return data;
}

function recordLabel(data) {
  return data.contratante_nome || data.falecido_nome || data.atendente || 'Sem nome informado';
}

function saveRecord(status = 'Rascunho', showMessage = true) {
  const data = collectFormData();
  const now = new Date().toISOString();
  const history = getHistory();
  const id = activeRecordId || `ms-${Date.now()}`;
  const existingIndex = history.findIndex(record => record.id === id);
  const record = {
    id,
    status,
    type: data.documento_tipo || 'Atendimento',
    title: recordLabel(data),
    total: document.getElementById('total').textContent,
    updatedAt: now,
    data
  };

  if (existingIndex >= 0) history.splice(existingIndex, 1);
  history.unshift(record);
  setHistory(history);
  activeRecordId = id;
  localStorage.setItem(DRAFT_KEY, JSON.stringify({ id, data }));
  recordStatus.textContent = `${status}: ${record.type}`;
  renderHistory();
  if (showMessage) alert(`${record.type} salvo no histórico deste dispositivo.`);
  return record;
}

function openHistory() {
  renderHistory();
  historyPanel.hidden = false;
}

function closeHistory() {
  historyPanel.hidden = true;
}

function formatDateTime(value) {
  if (!value) return '';
  return new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function renderHistory() {
  const records = getHistory();
  if (!records.length) {
    historyList.innerHTML = '<div class="history-empty">Nenhum atendimento ou orçamento salvo ainda.</div>';
    return;
  }
  historyList.innerHTML = records.map(record => `
    <article class="history-item">
      <div>
        <strong>${escapeHtml(record.title)}</strong>
        <span>${escapeHtml(record.type)} • ${escapeHtml(record.status)} • ${formatDateTime(record.updatedAt)}</span>
        <small>${escapeHtml(record.total || 'R$ 0,00')}</small>
      </div>
      <div class="history-actions">
        <button type="button" data-action="edit" data-id="${record.id}">Editar</button>
        <button type="button" data-action="print" data-id="${record.id}">Imprimir</button>
        <button type="button" data-action="delete" data-id="${record.id}">Excluir</button>
      </div>
    </article>
  `).join('');
}

function escapeHtml(value) {
  return String(value || '').replace(/[&<>"']/g, char => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  }[char]));
}

historyList.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const records = getHistory();
  const record = records.find(item => item.id === button.dataset.id);
  if (!record) return;

  if (button.dataset.action === 'delete') {
    if (!confirm('Excluir este registro do histórico?')) return;
    setHistory(records.filter(item => item.id !== record.id));
    if (activeRecordId === record.id) activeRecordId = null;
    renderHistory();
    return;
  }

  loadRecord(record);
  closeHistory();
  if (button.dataset.action === 'print') {
    syncPrintDocument();
    window.print();
  }
});

function resetServiceRows() {
  document.querySelectorAll('.service-row').forEach(row => {
    if (row.dataset.custom === '1') {
      row.remove();
      return;
    }
    row.querySelector('.service-enabled').checked = false;
    row.querySelector('.service-qty').value = '1';
    row.querySelector('.service-price').value = '0';
  });
}

function applyFormData(data = {}) {
  form.reset();
  resetServiceRows();
  document.querySelector('[name=data]').value = data.data || new Date().toISOString().slice(0, 10);
  document.querySelector('[name=hora]').value = data.hora || new Date().toTimeString().slice(0, 5);

  Object.entries(data).forEach(([name, value]) => {
    if (name === 'services') return;
    const elements = [...document.querySelectorAll(`[name="${name}"]`)];
    elements.forEach(element => {
      if (element.type === 'radio') {
        element.checked = element.value === value;
      } else if (element.type === 'checkbox') {
        element.checked = Boolean(value);
      } else {
        element.value = value ?? '';
      }
    });
  });

  document.getElementById('discount').value = data.desconto || '0';
  document.getElementById('addition').value = data.acrescimo || '0';
  (data.services || []).forEach(item => {
    let row = [...document.querySelectorAll('.service-row')].find(candidate => candidate.dataset.name === item.name);
    if (!row && !defaultServiceNames.has(item.name)) row = addService(item.name, item.desc || 'Item personalizado', true);
    if (!row) return;
    row.querySelector('.service-enabled').checked = true;
    row.querySelector('.service-qty').value = item.qty || '1';
    row.querySelector('.service-price').value = item.price || '0';
  });
  calc();
}

function loadRecord(record) {
  activeRecordId = record.id;
  applyFormData(record.data);
  recordStatus.textContent = `Editando: ${record.type}`;
  showStep(1);
}

function clearCurrentForm(type = 'Atendimento') {
  activeRecordId = null;
  localStorage.removeItem(DRAFT_KEY);
  applyFormData({ documento_tipo: type });
  documentType.value = type;
  recordStatus.textContent = type === 'Orçamento' ? 'Novo orçamento' : 'Em preenchimento';
  showStep(type === 'Orçamento' ? 4 : 1);
}

function saveDraft() {
  saveRecord('Rascunho');
}

document.getElementById('historyToggle').onclick = openHistory;
document.getElementById('historyClose').onclick = closeHistory;
historyPanel.addEventListener('click', event => {
  if (event.target === historyPanel) closeHistory();
});
document.getElementById('saveDraft').onclick = saveDraft;
document.getElementById('createBudget').onclick = () => clearCurrentForm('Orçamento');
document.getElementById('printForm').onclick = () => {
  saveRecord('Impresso', false);
  syncPrintDocument();
  window.print();
};
document.getElementById('finish').onclick = () => {
  saveRecord('Finalizado', false);
  syncPrintDocument();
  window.print();
};
document.getElementById('newForm').onclick = () => {
  if (confirm('Deseja limpar todos os campos?')) clearCurrentForm('Atendimento');
};

function fieldValue(name) {
  const checked = document.querySelector(`[name="${name}"]:checked`);
  if (checked && (checked.type === 'radio' || checked.type === 'checkbox')) return checked.value || (checked.checked ? 'Sim' : 'Não');
  const el = document.querySelector(`[name="${name}"]`);
  return el ? (el.value || '') : '';
}

function brDate(value) {
  if (!value) return '';
  const [year, month, day] = value.split('-');
  return year && month && day ? `${day}/${month}/${year}` : value;
}

function dateLong(value) {
  if (!value) return '_____ de __________________ de ______';
  const date = new Date(`${value}T12:00:00`);
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function syncPrintDocument() {
  document.querySelectorAll('[data-print]').forEach(el => {
    const name = el.dataset.print;
    let value = name === 'tanato_data_extenso' ? dateLong(fieldValue('tanato_data') || fieldValue('data')) : fieldValue(name);
    if (name.includes('data') && name !== 'tanato_data_extenso') value = brDate(value);
    el.textContent = value || '—';
  });

  const selected = [...document.querySelectorAll('.service-row')].filter(row => row.querySelector('.service-enabled').checked);
  const body = document.getElementById('printServicesBody');
  const maxRows = 9;
  body.innerHTML = '';
  selected.slice(0, maxRows).forEach(row => {
    const qty = +row.querySelector('.service-qty').value || 0;
    const price = +row.querySelector('.service-price').value || 0;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${qty}</td><td>UND</td><td>${escapeHtml(row.dataset.name)}</td><td>${money(qty * price)}</td>`;
    body.appendChild(tr);
  });
  if (selected.length > maxRows) {
    const hiddenCount = selected.length - maxRows;
    const tr = document.createElement('tr');
    tr.innerHTML = `<td></td><td></td><td>Demais itens selecionados: ${hiddenCount}</td><td>Inclusos no total</td>`;
    body.appendChild(tr);
  }
  const targetRows = selected.length > maxRows ? maxRows + 1 : maxRows;
  for (let index = body.children.length; index < targetRows; index++) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td>&nbsp;</td><td></td><td></td><td></td>';
    body.appendChild(tr);
  }

  let subtotalValue = 0;
  selected.forEach(row => subtotalValue += (+row.querySelector('.service-qty').value || 0) * (+row.querySelector('.service-price').value || 0));
  const disc = +document.getElementById('discount').value || 0;
  const add = +document.getElementById('addition').value || 0;
  document.getElementById('printSubtotal').textContent = money(subtotalValue);
  document.getElementById('printDiscount').textContent = money(disc);
  document.getElementById('printAddition').textContent = money(add);
  document.getElementById('printTotal').textContent = money(subtotalValue - disc + add);

  const type = fieldValue('documento_tipo') || 'Atendimento';
  document.getElementById('printDocumentTitle').textContent = type === 'Orçamento' ? 'ORÇAMENTO FUNERÁRIO' : 'ORDEM DE ATENDIMENTO FUNERÁRIO';
  document.getElementById('printTanatoPage').classList.toggle('is-disabled', type === 'Orçamento' || !document.getElementById('autorizaTanato').checked);
}

window.addEventListener('beforeprint', syncPrintDocument);

const now = new Date();
const saved = localStorage.getItem(DRAFT_KEY);
if (saved) {
  try {
    const draft = JSON.parse(saved);
    activeRecordId = draft.id || null;
    applyFormData(draft.data || draft);
    recordStatus.textContent = 'Rascunho recuperado';
  } catch {
    clearCurrentForm('Atendimento');
  }
} else {
  document.querySelector('[name=data]').value = now.toISOString().slice(0, 10);
  document.querySelector('[name=hora]').value = now.toTimeString().slice(0, 5);
}

showStep(1);
calc();
renderHistory();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
