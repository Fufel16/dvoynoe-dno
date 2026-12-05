// База знаний музея «Двойное Дно» — VK Mini App
// Загружает knowledge.json

let knowledgeBase = [];
let currentCategory = 'all';
let currentQuery = '';

// Инициализация VK Bridge
if (typeof vkBridge !== 'undefined') {
  vkBridge.send('VKWebAppInit').then(() => {
    console.log('VK Bridge initialized');
  }).catch(err => console.warn('VK Bridge init failed', err));
}

async function loadData() {
  try {
    const response = await fetch('knowledge.json');
    knowledgeBase = await response.json();
    console.log(`Loaded ${knowledgeBase.length} entries`);
    renderCards();
  } catch (err) {
    console.error('Failed to load knowledge.json', err);
    document.getElementById('cards').innerHTML =
      '<div class="no-results">Ошибка загрузки базы данных. Проверьте файл knowledge.json</div>';
  }
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function highlightText(html, query) {
  if (!query.trim()) return html;
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return html.replace(regex, '<span class="highlight">$1</span>');
}

function textToHtml(text) {
  if (!text) return '';
  const paragraphs = text.split(/\n\s*\n/).filter(p => p.trim());
  return paragraphs.map(p => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
}

function getFilteredData() {
  const query = currentQuery.toLowerCase().trim();
  return knowledgeBase.filter(item => {
    const matchesCategory = currentCategory === 'all' || item.category === currentCategory;
    if (!matchesCategory) return false;
    if (!query) return true;
    const searchable = (
      (item.title || '') + ' ' +
      (item.category || '') + ' ' +
      (item.content || '') + ' ' +
      (item.tags || []).join(' ')
    ).toLowerCase();
    return searchable.includes(query);
  });
}

function getPreview(text, maxLen = 160) {
  if (!text) return '';
  const clean = text.replace(/\n/g, ' ').trim();
  return clean.length > maxLen ? clean.substring(0, maxLen) + '…' : clean;
}

function renderCards() {
  const container = document.getElementById('cards');
  const stats = document.getElementById('stats');
  const filtered = getFilteredData();

  stats.textContent = `Найдено: ${filtered.length} из ${knowledgeBase.length}`;

  if (filtered.length === 0) {
    container.innerHTML = '<div class="no-results">Ничего не найдено. Попробуйте другое слово или снимите фильтр.</div>';
    return;
  }

  container.innerHTML = filtered.map(item => {
    const titleHtml = highlightText(escapeHtml(item.title), currentQuery);
    const preview = getPreview(item.content);
    const previewHtml = highlightText(escapeHtml(preview), currentQuery);
    const catShort = (item.category || '').split(' ')[0];
    return `
      <article class="card" data-id="${item.id}">
        <div class="cat">${escapeHtml(catShort)}</div>
        <h3>${titleHtml}</h3>
        <div class="preview">${previewHtml}</div>
      </article>
    `;
  }).join('');

  document.querySelectorAll('.card').forEach(card => {
    card.addEventListener('click', () => openModal(card.dataset.id));
  });
}

function openModal(id) {
  const item = knowledgeBase.find(s => s.id === id);
  if (!item) return;

  document.getElementById('modalTitle').textContent = item.title || 'Без названия';
  document.getElementById('modalCategory').textContent = item.category || '';

  let bodyHtml = textToHtml(item.content);
  bodyHtml = highlightText(bodyHtml, currentQuery);
  document.getElementById('modalBody').innerHTML = bodyHtml;

  document.getElementById('modal').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  document.getElementById('modal').classList.remove('active');
  document.body.style.overflow = '';
}

function initFilters() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.category;
      renderCards();
    });
  });
}

function initSearch() {
  const input = document.getElementById('search');
  let timeout;
  input.addEventListener('input', () => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      currentQuery = input.value;
      renderCards();
    }, 250);
  });
}

function initModal() {
  document.getElementById('closeModal').addEventListener('click', closeModal);
  document.getElementById('modal').addEventListener('click', (e) => {
    if (e.target.id === 'modal') closeModal();
  });
}

// Запуск
document.addEventListener('DOMContentLoaded', async () => {
  initFilters();
  initSearch();
  initModal();
  await loadData();
});
