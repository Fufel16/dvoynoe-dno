// База знаний музея «Двойное Дно» — улучшенный VK Mini App
// Включает поиск, теги, статистику ключевых слов и вопросы посетителей

let knowledgeBase = [];
let currentCategory = 'all';
let currentQuery = '';
let currentTag = null;

// Инициализация VK Bridge
if (typeof vkBridge !== 'undefined') {
  vkBridge.send('VKWebAppInit').then(() => {
    console.log('VK Bridge initialized');
  }).catch(err => console.warn('VK Bridge init failed', err));
}

// Потенциальные вопросы (можно дополнять)
const visitorQuestions = [
  {
    group: 'Дети (до 12 лет)',
    items: [
      'Почему деньги бывают поддельными?',
      'Как отличить настоящую монету от фальшивой?',
      'Кто такой фальшивомонетчик?',
      'Зачем на монетах делают гурт (ребристый край)?'
    ]
  },
  {
    group: 'Подростки (12–17 лет)',
    items: [
      'Почему Пётр I ввёл гурт на монетах?',
      'Можно ли подделать современные банкноты?',
      'Кто такой Виктор Баранов?',
      'Как работают водяные знаки?'
    ]
  },
  {
    group: 'Студенты и молодёжь (17–25)',
    items: [
      'Как работают современные мошенничества с переводами?',
      'Что такое цифровой рубль и чем он отличается?',
      'Как устроена защита банкнот (водяные знаки, орловский раскат)?',
      'Какие методы подделки используются сейчас?'
    ]
  },
  {
    group: 'Взрослые / семьи / коллекционеры',
    items: [
      'Сколько стоило производство монеты в разные эпохи?',
      'Какие самые известные подделки в истории России?',
      'Как отличить настоящую банкноту от фальшивой?',
      'Истории конкретных людей (Варнерке, Баттерворт, Боггс).'
    ]
  },
  {
    group: 'Школьники (организованные группы)',
    items: [
      'Почему люди подделывают деньги?',
      'Какие были самые древние фальшивые монеты?',
      'Как защищают деньги от подделок?'
    ]
  },
  {
    group: 'Научные сотрудники / маркетологи',
    items: [
      'Какие экономические последствия имели массовые подделки?',
      'Как менялась себестоимость производства денег?',
      'Какие истории лучше всего работают на экскурсии?'
    ]
  }
];

// Статическая статистика ключевых слов (из анализа базы)
const keywordStats = [
  { word: 'монеты / монет', freq: 273, note: 'Основная тема музея' },
  { word: 'банкноты / купюры', freq: 267, note: 'Бумажные деньги' },
  { word: 'деньги / денег', freq: 257, note: 'Общий термин' },
  { word: 'подделки', freq: 75, note: 'Ключевая тема' },
  { word: 'рублей', freq: 149, note: 'Российские денежные единицы' },
  { word: 'года / году', freq: 426, note: 'Исторические даты' },
  { word: 'орловский раскат', freq: 18, note: 'Технология защиты' },
  { word: 'гурт', freq: 22, note: 'Защита монет' },
  { word: 'Баранов', freq: 12, note: 'Известный фальшивомонетчик СССР' },
  { word: 'цифровой рубль', freq: 8, note: 'Современная тема' }
];

async function loadData() {
  try {
    const response = await fetch('knowledge.json');
    knowledgeBase = await response.json();
    console.log(`Loaded ${knowledgeBase.length} entries`);

    // Автоматически проставляем теги, если они пустые
    knowledgeBase.forEach(item => {
      if (!item.tags || item.tags.length === 0) {
        item.tags = [];
        const cat = (item.category || '').toLowerCase();
        const text = ((item.title || '') + ' ' + (item.content || '')).toLowerCase();

        // По категории
        if (cat.includes('людях') || cat.includes('люди')) item.tags.push('ЛЮДИ');
        if (cat.includes('деньгах') || cat.includes('деньги')) item.tags.push('ДЕНЬГИ');
        if (cat.includes('экскурсии') || cat.includes('сценария')) item.tags.push('ЭКСКУРСИЯ');
        if (cat.includes('термины')) item.tags.push('ТЕРМИНЫ');

        // По содержанию
        if (/эпох|древн|петр|ссср|импер|античност|XVIII|XIX|XX/.test(text)) item.tags.push('ЭПОХА');
        if (/подделк|фальш|метод/.test(text)) item.tags.push('МЕТОДЫ');
        if (/защит|гурт|водян|орловск|раскат/.test(text)) item.tags.push('ЗАЩИТА');
        if (/мошенничеств|обман|перевод|фейк|дропер/.test(text)) item.tags.push('МОШЕННИЧЕСТВО');
        if (/себестоим|инфляц|агрегат|экономик/.test(text)) item.tags.push('ЭКОНОМИКА');
        if (/экскурсовод|крючок|формулировк|рассказ/.test(text)) item.tags.push('ДЛЯ_ЭКСКУРСОВОДА');

        // Убираем дубликаты
        item.tags = [...new Set(item.tags)];
      }
    });

    renderCards();
    renderTags();
    renderKeywordStats();
    renderQuestions();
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
    if (currentTag && !(item.tags || []).includes(currentTag)) return false;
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
  const stats = document.getElementById('searchStats');
  const filtered = getFilteredData();

  stats.textContent = `Найдено: ${filtered.length} из ${knowledgeBase.length}` +
    (currentTag ? ` · тег: [${currentTag}]` : '');

  if (filtered.length === 0) {
    container.innerHTML = '<div class="no-results">Ничего не найдено. Попробуйте другое слово или снимите фильтр.</div>';
    return;
  }

  container.innerHTML = filtered.map(item => {
    const titleHtml = highlightText(escapeHtml(item.title), currentQuery);
    const preview = getPreview(item.content);
    const previewHtml = highlightText(escapeHtml(preview), currentQuery);
    const catShort = (item.category || '').split(' ')[0];
    const tagsHtml = (item.tags || []).slice(0, 3).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join(' ');
    return `
      <article class="card" data-id="${item.id}">
        <div class="cat">${escapeHtml(catShort)}</div>
        <h3>${titleHtml}</h3>
        <div class="preview">${previewHtml}</div>
        ${tagsHtml ? `<div style="margin-top:6px">${tagsHtml}</div>` : ''}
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

  const tagsContainer = document.getElementById('modalTags');
  tagsContainer.innerHTML = (item.tags || []).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join(' ');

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

function renderTags() {
  const cloud = document.getElementById('tagCloud');
  const info = document.getElementById('tagInfo');

  const recommendedTags = [
    'ЭПОХА', 'ЛЮДИ', 'ДЕНЬГИ', 'МЕТОДЫ', 'ЗАЩИТА',
    'МОШЕННИЧЕСТВО', 'ТЕРМИНЫ', 'ЭКСКУРСИЯ', 'ЭКОНОМИКА',
    'ДЛЯ_ЭКСКУРСОВОДА', 'ДЛЯ_АДМИНА', 'ЧАСТЫЙ_ВОПРОС',
    'ДЕТИ', 'ПОДРОСТКИ', 'ВЗРОСЛЫЕ', 'ШКОЛЬНИКИ', 'СТУДЕНТЫ', 'СЕМЬИ', 'КОЛЛЕКЦИОНЕРЫ'
  ];

  cloud.innerHTML = recommendedTags.map(tag =>
    `<button class="tag-btn" data-tag="${tag}">[${tag}]</button>`
  ).join('');

  cloud.querySelectorAll('.tag-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentTag = btn.dataset.tag;
      document.querySelectorAll('.tag-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      // Переключаемся на поиск и фильтруем
      document.querySelector('.tab[data-tab="search"]').click();
      currentCategory = 'all';
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      document.querySelector('.filter-btn[data-category="all"]').classList.add('active');
      renderCards();
    });
  });

  info.innerHTML = `
    <h3>Рекомендуемая система тегов</h3>
    <p><strong>Тематические:</strong> ЭПОХА, ЛЮДИ, ДЕНЬГИ, МЕТОДЫ, ЗАЩИТА, МОШЕННИЧЕСТВО, ТЕРМИНЫ, ЭКСКУРСИЯ, ЭКОНОМИКА.</p>
    <p><strong>Для ролей:</strong> ДЛЯ_ЭКСКУРСОВОДА (готовые формулировки), ДЛЯ_АДМИНА, ЧАСТЫЙ_ВОПРОС.</p>
    <p><strong>По аудитории:</strong> ДЕТИ, ПОДРОСТКИ, ВЗРОСЛЫЕ, ШКОЛЬНИКИ, СТУДЕНТЫ, СЕМЬИ, КОЛЛЕКЦИОНЕРЫ.</p>
    <p style="margin-top:12px; color:#666; font-size:13px;">
      Теги проставляются автоматически по категории и содержанию. 
      При клике на тег открывается поиск с фильтром. 
      Чтобы сбросить — выберите «Все» в категориях.
    </p>
  `;
}

function renderKeywordStats() {
  const table = document.getElementById('keywordTable');
  table.innerHTML = `
    <thead>
      <tr><th>Ключевое слово</th><th>Частота</th><th>Комментарий</th></tr>
    </thead>
    <tbody>
      ${keywordStats.map(s => `
        <tr>
          <td>${escapeHtml(s.word)}</td>
          <td>${s.freq}</td>
          <td>${escapeHtml(s.note)}</td>
        </tr>
      `).join('')}
    </tbody>
  `;
}

function renderQuestions() {
  const container = document.getElementById('questionsList');
  container.innerHTML = visitorQuestions.map(g => `
    <div class="question-group">
      <h3>${escapeHtml(g.group)}</h3>
      <ul>
        ${g.items.map(q => `<li>${escapeHtml(q)}</li>`).join('')}
      </ul>
    </div>
  `).join('');
}

function initTabs() {
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
    });
  });
}

function initFilters() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentCategory = btn.dataset.category;
      currentTag = null;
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
document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initFilters();
  initSearch();
  initModal();
  loadData();
});