'use strict';

const Cremasco = (() => {
  const leadKey = 'cremasco-digital-propostas-v1';
  const sourceKey = 'cremasco-digital-origem-v1';
  const stages = ['Novo interessado', 'Orçamento enviado', 'Em negociação', 'Visita técnica', 'Contrato fechado'];
  const samples = [
    { id: 'demo-01', nome: 'Carla Mendes', cidade: 'Mococa', tipo: 'Construção residencial', area: '165', terreno: 'Já tenho o terreno', acabamento: 'Intermediário', origem: 'Google Ads', status: stages[0], detalhes: 'Projeto de casa térrea para um terreno de esquina.' },
    { id: 'demo-02', nome: 'Pedro Lima', cidade: 'São José do Rio Pardo', tipo: 'Reforma', area: '80', terreno: 'Imóvel próprio', acabamento: 'A definir', origem: 'Instagram', status: stages[0], detalhes: 'Reforma da cozinha e ampliação da área de serviço.' },
    { id: 'demo-03', nome: 'Renata Alves', cidade: 'Mococa', tipo: 'Regularização de imóvel', area: '112', terreno: 'Imóvel próprio', origem: 'Google Maps', status: stages[1], detalhes: 'Conferir documentação de uma ampliação antiga.' },
    { id: 'demo-04', nome: 'Bruno Castro', cidade: 'Mococa', tipo: 'Construção comercial', area: '215', terreno: 'Já tenho o terreno', acabamento: 'Intermediário', origem: 'Facebook', status: stages[2], detalhes: 'Ponto comercial com estacionamento frontal.' },
    { id: 'demo-05', nome: 'Mariana Costa', cidade: 'Mococa', tipo: 'Construção residencial', area: '190', terreno: 'Já tenho o terreno', acabamento: 'Alto padrão', origem: 'Indicação', status: stages[3], detalhes: 'Checar acesso e desnível do lote na visita.' },
    { id: 'demo-06', nome: 'André Souza', cidade: 'Mococa', tipo: 'Reforma', area: '60', terreno: 'Imóvel próprio', acabamento: 'Intermediário', origem: 'Instagram', status: stages[4], detalhes: 'Reforma da área social.' },
  ].map(lead => ({ ...lead, ficticio: true }));

  function readLeads() {
    try {
      const data = JSON.parse(localStorage.getItem(leadKey));
      if (Array.isArray(data) && data.every(lead => lead && typeof lead.id === 'string' && stages.includes(lead.status))) {
        return data;
      }
    } catch {
      // The demo can still display its examples when storage is unavailable.
    }
    return samples.map(lead => ({ ...lead }));
  }

  function saveLead(changes) {
    const leads = readLeads();
    const position = leads.findIndex(lead => lead.id === changes.id);
    if (position === -1) leads.unshift({ status: stages[0], ...changes });
    else leads[position] = { ...leads[position], ...changes };
    localStorage.setItem(leadKey, JSON.stringify(leads));
    return leads;
  }

  function attribution() {
    const query = new URLSearchParams(location.search);
    const source = (query.get('utm_source') || '').trim().toLowerCase();
    const medium = (query.get('utm_medium') || '').trim().toLowerCase();
    const campaign = (query.get('utm_campaign') || '').trim().slice(0, 80);
    const labels = {
      instagram: 'Instagram', ig: 'Instagram', facebook: 'Facebook', fb: 'Facebook',
      google_maps: 'Google Maps', maps: 'Google Maps', meta: 'Meta Ads', whatsapp: 'WhatsApp',
    };
    try {
      if (source) {
        const origem = source === 'google' ? (['cpc', 'paid', 'ppc'].includes(medium) ? 'Google Ads' : 'Google') : (Object.hasOwn(labels, source) ? labels[source] : source.slice(0, 50));
        const entry = { origem, campanha: campaign };
        sessionStorage.setItem(sourceKey, JSON.stringify(entry));
        return entry;
      }
      const saved = JSON.parse(sessionStorage.getItem(sourceKey));
      if (saved?.origem) return saved;
    } catch {
      // Attribution is optional when browser storage is disabled.
    }
    return { origem: 'Site', campanha: '' };
  }

  function whatsappUrl(phone, message) {
    const url = new URL('https://wa.me/' + phone);
    if (message) url.searchParams.set('text', message);
    return url.href;
  }

  return {
    readLeads, saveLead, stages, leadKey, whatsappUrl,
    source: attribution(),
    companyPhone: '5519971276104',
  };
})();
