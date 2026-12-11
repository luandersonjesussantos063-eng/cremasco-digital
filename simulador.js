'use strict';

const estimate = document.querySelector('#estimate-form');
const steps = [...estimate.querySelectorAll('[data-step]')];
const indicators = [...document.querySelectorAll('.wizard-progress li')];
const back = document.querySelector('#estimate-back');
const next = document.querySelector('#estimate-next');
const statusText = document.querySelector('#estimate-status');
const demoButton = document.querySelector('#estimate-demo');
const boardLink = document.querySelector('#open-demo-board');
const whatsapp = document.querySelector('#estimate-whatsapp');
const summary = document.querySelector('#estimate-summary');
const typeSelect = document.querySelector('#tipo-obra');
const terrain = document.querySelector('#terrain');
const finish = document.querySelector('#finish');
const finishLabel = document.querySelector('#finish-label');
const phone = estimate.elements.telefone;
const leadId = globalThis.crypto?.randomUUID?.() ?? ('pedido-' + Date.now());
let index = 0;
let currentLead;

const labels = { nome: 'Nome', telefone: 'WhatsApp', cidade: 'Cidade', tipo: 'Tipo de projeto', area: 'Área aproximada', terreno: 'Terreno ou imóvel', acabamento: 'Acabamento', detalhes: 'Informações adicionais' };
const terrainOptions = {
  construction: ['Já tenho o terreno', 'Estou negociando o terreno', 'Ainda não tenho terreno'],
  property: ['Imóvel próprio', 'Imóvel em negociação', 'Outra situação'],
  financing: ['Pesquisando opções', 'Já comecei a simular', 'Tenho crédito aprovado', 'A definir'],
};

function updateProjectQuestions() {
  const type = typeSelect.value;
  const construction = type.startsWith('Construção');
  const financing = type === 'Consultoria sobre financiamento';
  const needsFinish = construction || type === 'Reforma';
  const kind = financing ? 'financing' : construction ? 'construction' : 'property';
  const oldSelection = terrain.value;

  document.querySelector('#terrain-title').textContent = financing ? 'Etapa do financiamento' : construction ? 'Situação do terreno' : 'Situação do imóvel';
  terrain.replaceChildren(new Option('Selecione', ''), ...terrainOptions[kind].map(value => new Option(value)));
  if (terrainOptions[kind].includes(oldSelection)) terrain.value = oldSelection;

  finishLabel.hidden = !needsFinish;
  finish.disabled = !needsFinish;
  finish.required = needsFinish;
  if (!needsFinish) finish.value = '';
}

function readContactNumber() {
  const digits = phone.value.replace(/\D/g, '');
  return (digits.length === 12 || digits.length === 13) && digits.startsWith('55') ? digits.slice(2) : digits;
}

function collectLead() {
  const lead = Object.fromEntries([...new FormData(estimate)].map(([key, value]) => [key, value.trim()]));
  return { ...lead, telefone: readContactNumber(), ...Cremasco.source, id: leadId };
}

function collectEntries(lead) {
  return Object.entries(labels)
    .filter(([key]) => lead[key])
    .map(([key, label]) => [label, key === 'area' ? Number(lead[key]).toLocaleString('pt-BR') + ' m²' : lead[key]]);
}

function prepareSummary() {
  currentLead = collectLead();
  const entries = collectEntries(currentLead);
  summary.replaceChildren(...entries.map(([key, value]) => {
    const row = document.createElement('div');
    const title = document.createElement('dt');
    const detail = document.createElement('dd');
    title.textContent = key;
    detail.textContent = value;
    row.append(title, detail);
    return row;
  }));

  const message = ['Olá, equipe Cremasco! Gostaria de solicitar uma proposta.', ...entries.map(([key, value]) => key + ': ' + value)].join('\n');
  whatsapp.href = Cremasco.whatsappUrl(Cremasco.companyPhone, message);
}

function showStep(newIndex) {
  index = newIndex;
  const last = index === steps.length - 1;
  steps.forEach((step, position) => { step.hidden = index !== position; });
  indicators.forEach((indicator, position) => {
    if (position === index) indicator.setAttribute('aria-current', 'step');
    else indicator.removeAttribute('aria-current');
    indicator.classList.toggle('is-complete', position < index);
  });
  back.hidden = index === 0;
  next.hidden = last;
  whatsapp.hidden = !last;
  demoButton.hidden = !last;
  statusText.textContent = '';
  boardLink.hidden = true;
  if (last) prepareSummary();
  steps[index].querySelector('legend').focus();
}

typeSelect.addEventListener('change', updateProjectQuestions);
const preferred = new URLSearchParams(location.search).get('tipo');
if ([...typeSelect.options].some(option => option.value === preferred)) typeSelect.value = preferred;
updateProjectQuestions();

phone.addEventListener('input', () => phone.setCustomValidity(''));

estimate.addEventListener('submit', event => {
  event.preventDefault();
  if (index === steps.length - 1) return;
  if (index === 2 && phone.value) {
    const valid = /^[1-9][0-9]{9,10}$/.test(readContactNumber());
    phone.setCustomValidity(valid ? '' : 'Informe um número com DDD e 10 ou 11 dígitos.');
  }

  const fields = [...steps[index].querySelectorAll('input, select, textarea')];
  if (!fields.every(field => field.reportValidity())) return;
  showStep(index + 1);
});

back.addEventListener('click', () => showStep(index - 1));

demoButton.addEventListener('click', () => {
  try {
    Cremasco.saveLead(currentLead);
    statusText.textContent = 'Pedido salvo no painel deste navegador.';
    boardLink.href = 'painel.html?pedido=' + encodeURIComponent(leadId);
    boardLink.hidden = false;
  } catch {
    statusText.textContent = 'O armazenamento local está indisponível. Você pode continuar pelo WhatsApp.';
  }
});
