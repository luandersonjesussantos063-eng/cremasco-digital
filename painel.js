'use strict';

const pipeline = document.querySelector('#pipeline');
const metrics = document.querySelector('#metrics');
const search = document.querySelector('#board-search');
const sourceSelect = document.querySelector('#board-source');
const boardStatus = document.querySelector('#board-status');
const leadDialog = document.querySelector('#lead-dialog');
const leadForm = document.querySelector('#lead-form');
const stageSelect = document.querySelector('#lead-stage');
const leadFeedback = document.querySelector('#lead-feedback');
const followUp = document.querySelector('#lead-whatsapp');
const detailList = document.querySelector('#lead-details');
let leads = Cremasco.readLeads();
let activeId = null;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function boardMatch(lead) {
  const normalize = value => value.toLocaleLowerCase('pt-BR').normalize('NFD').replace(/\p{M}/gu, '');
  const content = normalize([lead.nome, lead.cidade, lead.tipo].join(' '));
  return content.includes(normalize(search.value.trim())) && (!sourceSelect.value || sourceSelect.value === lead.origem);
}

function formatDate(value) {
  const [year, month, day] = value.split('-');
  return [day, month, year].join('/');
}

function makeCard(lead) {
  const button = element('button', null, 'lead-card');
  button.type = 'button';
  button.dataset.leadId = lead.id;
  button.setAttribute('aria-haspopup', 'dialog');
  button.append(
    element('strong', lead.nome),
    element('span', lead.tipo, 'lead-type'),
    element('span', [lead.cidade, lead.area ? Number(lead.area).toLocaleString('pt-BR') + ' m²' : ''].filter(Boolean).join(' · '), 'lead-meta'),
    element('span', lead.origem, 'lead-origin')
  );
  if (lead.visita) button.append(element('span', 'Visita: ' + formatDate(lead.visita), 'lead-visit'));
  button.addEventListener('click', () => openLead(lead.id));
  return button;
}

function renderBoard() {
  const selected = sourceSelect.value;
  const sources = [...new Set(leads.map(lead => lead.origem).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  sourceSelect.replaceChildren(new Option('Todas as origens', ''), ...sources.map(source => new Option(source)));
  if (sources.includes(selected)) sourceSelect.value = selected;

  const visible = leads.filter(boardMatch);
  const stages = Cremasco.stages.map(stage => ({ stage, items: visible.filter(lead => lead.status === stage) }));
  pipeline.replaceChildren(...stages.map(({ stage, items }, index) => {
    const column = element('section', null, 'pipeline-column');
    const heading = element('h3');
    heading.append(element('span', stage), element('span', items.length, 'column-count'));
    heading.id = 'stage-' + index;
    column.setAttribute('aria-labelledby', heading.id);
    column.append(heading);
    if (!items.length) column.append(element('p', 'Sem pedidos nesta etapa.', 'column-empty'));
    else column.append(...items.map(makeCard));
    return column;
  }));

  const counts = [
    ['Total de pedidos', leads.length],
    ['Orçamentos enviados', leads.filter(lead => lead.status === 'Orçamento enviado').length],
    ['Visitas agendadas', leads.filter(lead => lead.status !== 'Contrato fechado' && lead.visita).length],
    ['Contratos fechados', leads.filter(lead => lead.status === 'Contrato fechado').length],
  ];
  metrics.replaceChildren(...counts.map(([label, count]) => {
    const metric = element('div', null, 'metric');
    metric.append(element('span', label), element('strong', count));
    return metric;
  }));
  boardStatus.textContent = visible.length + (visible.length === 1 ? ' pedido exibido.' : ' pedidos exibidos.');
}

function openLead(id) {
  const lead = leads.find(item => item.id === id);
  if (!lead) return;
  activeId = id;
  document.querySelector('#lead-title').textContent = lead.nome;
  document.querySelector('#lead-tag').textContent = lead.ficticio ? 'Contato ilustrativo' : 'Pedido do simulador';

  const data = [
    ['Cidade', lead.cidade], ['Tipo de projeto', lead.tipo],
    ['Área aproximada', lead.area && Number(lead.area).toLocaleString('pt-BR') + ' m²'],
    ['Terreno ou imóvel', lead.terreno], ['Acabamento', lead.acabamento],
    ['Origem', lead.origem], ['Campanha', lead.campanha], ['WhatsApp', lead.telefone], ['Detalhes', lead.detalhes],
  ].filter(([, value]) => value);
  detailList.replaceChildren(...data.map(([label, value]) => {
    const row = element('div');
    row.append(element('dt', label), element('dd', value));
    return row;
  }));

  stageSelect.value = lead.status;
  leadForm.elements.visita.value = lead.visita || '';
  leadForm.elements.anotacao.value = lead.anotacao || '';
  leadFeedback.textContent = '';
  followUp.hidden = !lead.telefone;
  if (lead.telefone) {
    followUp.href = Cremasco.whatsappUrl('55' + lead.telefone, 'Olá, ' + lead.nome + '! Aqui é da Cremasco. Estou entrando em contato sobre seu pedido de orçamento.');
  }
  if (!leadDialog.open) leadDialog.showModal();
}

stageSelect.replaceChildren(...Cremasco.stages.map(stage => new Option(stage)));
document.querySelector('#lead-close').addEventListener('click', () => leadDialog.close());
leadDialog.addEventListener('close', () => {
  [...pipeline.querySelectorAll('[data-lead-id]')].find(card => card.dataset.leadId === activeId)?.focus();
});

leadForm.addEventListener('submit', event => {
  event.preventDefault();
  const updates = Object.fromEntries(new FormData(leadForm));
  try {
    leads = Cremasco.saveLead({ id: activeId, ...updates });
    renderBoard();
    leadDialog.close();
    boardStatus.textContent = 'Pedido atualizado.';
  } catch {
    leadFeedback.textContent = 'O armazenamento local está indisponível. Tente novamente neste navegador.';
  }
});

search.addEventListener('input', renderBoard);
sourceSelect.addEventListener('change', renderBoard);
window.addEventListener('storage', event => {
  if (event.key !== Cremasco.leadKey) return;
  leads = Cremasco.readLeads();
  renderBoard();
});
renderBoard();
openLead(new URLSearchParams(location.search).get('pedido'));
