const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
const menuIcon = menu.querySelector('use');
const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
const anchors = navLinks.map(link => ({
  link,
  section: document.querySelector(link.hash),
}));

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
  menuIcon.setAttribute('href', open ? '#i-close' : '#i-menu');
}

menu.addEventListener('click', () => {
  setMenu(menu.getAttribute('aria-expanded') !== 'true');
});

nav.addEventListener('click', event => {
  if (event.target.closest('a')) setMenu(false);
});

document.addEventListener('click', event => {
  if (!event.target.closest('.site-header')) setMenu(false);
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

window.matchMedia('(max-width: 960px)').addEventListener('change', () => setMenu(false));

const header = document.querySelector('.site-header');
let pendingFrame = 0;

function updateCurrentSection() {
  const offset = header.offsetHeight + 40;
  let current = anchors[0];
  for (const anchor of anchors) {
    if (anchor.section.getBoundingClientRect().top <= offset) current = anchor;
  }

  for (const { link } of anchors) {
    if (link === current.link) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
  pendingFrame = 0;
}

function scheduleSectionUpdate() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(updateCurrentSection);
}

window.addEventListener('scroll', scheduleSectionUpdate, { passive: true });
window.addEventListener('resize', scheduleSectionUpdate);
window.addEventListener('load', scheduleSectionUpdate);
scheduleSectionUpdate();

const filters = document.querySelectorAll('[data-filter]');
const cards = [...document.querySelectorAll('[data-category]')];
const filterStatus = document.querySelector('#filter-status');

for (const button of filters) {
  button.addEventListener('click', () => {
    for (const filter of filters) {
      filter.setAttribute('aria-pressed', String(filter === button));
    }

    const category = button.dataset.filter;
    for (const card of cards) {
      card.hidden = category !== 'todos' && card.dataset.category !== category;
    }

    const visible = cards.filter(card => !card.hidden).length;
    filterStatus.textContent = visible === 1 ? '1 projeto exibido.' : visible + ' projetos exibidos.';
  });
}

const dialog = document.querySelector('#projeto-detalhe');
const dialogImage = document.querySelector('#dialog-image');
const dialogCategory = document.querySelector('#dialog-category');
const dialogTitle = document.querySelector('#dialog-title');
const dialogDescription = document.querySelector('#dialog-description');
const projectDescriptions = {
  residencial: 'Um conceito de residência térrea com ambientes integrados, materiais naturais e aberturas amplas para o jardim.',
  comercial: 'Um conceito para café ou restaurante, com luz natural, integração entre salão e fachada e materiais adequados ao uso diário.',
};

for (const trigger of document.querySelectorAll('[data-project]')) {
  trigger.addEventListener('click', () => {
    const image = trigger.querySelector('img');
    dialogImage.src = image.getAttribute('src');
    dialogImage.alt = image.alt;
    dialogCategory.textContent = trigger.querySelector('.project-category').textContent + ' · Exemplo ilustrativo';
    dialogTitle.textContent = trigger.querySelector('.project-title').textContent;
    dialogDescription.textContent = projectDescriptions[trigger.dataset.project];
    dialog.showModal();
  });
}

dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());

dialog.addEventListener('click', event => {
  if (event.target !== dialog) return;
  const { top, right, bottom, left } = dialog.getBoundingClientRect();
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
    dialog.close();
  }
});

const form = document.querySelector('#orcamento');
const service = document.querySelector('#servico-desejado');
const fallback = document.querySelector('#form-fallback');
const whatsAppLink = fallback.querySelector('a');

for (const link of document.querySelectorAll('[data-service]')) {
  link.addEventListener('click', () => {
    service.value = link.dataset.service;
    fallback.hidden = true;
    if (dialog.open) dialog.close();
  });
}

form.addEventListener('input', () => { fallback.hidden = true; });

form.addEventListener('submit', event => {
  event.preventDefault();

  const fields = new FormData(form);
  const name = fields.get('nome').trim();
  const request = fields.get('mensagem').trim();
  const introduction = 'Olá, equipe Cremasco! Meu nome é ' + name + '. Gostaria de conversar sobre ' + fields.get('servico') + '.';
  const message = request ? introduction + '\n\n' + request : introduction;

  const url = new URL('https://wa.me/5519971276104');
  url.searchParams.set('text', message);
  whatsAppLink.href = url.href;
  fallback.hidden = false;
  whatsAppLink.click();
});
