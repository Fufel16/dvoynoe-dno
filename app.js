// База знаний музея «Двойное Дно» — VK Mini App
// Структура карточек по системе тегов (2026-12-09)
// Поле image: путь к файлу или URL. Пустая строка = без картинки.

let knowledgeBase = [];
let currentCategory = 'all';
let currentQuery = '';
let currentTag = null;

if (typeof vkBridge !== 'undefined') {
  vkBridge.send('VKWebAppInit').then(() => {
    console.log('VK Bridge initialized');
  }).catch(err => console.warn('VK Bridge init failed', err));
}

// Контролируемый словарь тегов (из 2_Система_тегов_проверено.xlsx)
const TAG_GROUPS = [
  { name: 'Тип объекта', values: ['монета', 'банкнота', 'денежный суррогат', 'документ'] },
  { name: 'Тема', values: ['история денег', 'фальшивомонетничество', 'финансовая безопасность', 'электронные деньги'] },
  { name: 'Признаки и технологии', values: ['водяной знак', 'гурт', 'орловский раскат'] },
  { name: 'Период', values: ['древность', 'Средние века', 'XVI–XVII века', 'XVIII век', 'XIX век', 'XX век', 'XXI век'] },
  { name: 'География', values: ['Россия', 'СССР', 'США'] },
  { name: 'Персона', values: ['Леон Варнерке', 'Исаак Ньютон', 'Виктор Баранов'] },
  { name: 'Тип материала', values: ['сценарий экскурсии', 'справочная статья', 'термин', 'иллюстрация'] },
  { name: 'Назначение', values: ['экскурсия', 'справка', 'ответ на вопрос'] },
  { name: 'Источник', values: ['Книга знаний музея', 'внешняя публикация', 'интервью'] }
];

// 71 потенциальный вопрос (из 3_Вопросы_посетителей_проверено.xlsx)
const visitorQuestions = [
  {"age":"7–11 лет","activity":"Школьники","question":"Почему деньги бывают фальшивыми?","search_tags":"фальшивомонетничество","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"7–11 лет","activity":"Школьники","question":"Что такое аверс и реверс?","search_tags":"монета; аверс; реверс","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"7–11 лет","activity":"Школьники","question":"Зачем людям понадобились деньги?","search_tags":"история денег","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"7–11 лет","activity":"Школьники","question":"Можно ли было расплачиваться какао-бобами?","search_tags":"товарные деньги; какао-бобы","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"7–11 лет","activity":"Школьники","question":"Почему монеты бывают разного цвета?","search_tags":"монета; металлы","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"7–11 лет","activity":"Школьники","question":"Что такое гурт монеты?","search_tags":"монета; гурт","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"7–11 лет","activity":"Школьники","question":"Почему на монетах изображают гербы?","search_tags":"монета; герб","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"7–11 лет","activity":"Школьники","question":"Что такое банкнота?","search_tags":"банкнота","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"7–11 лет","activity":"Школьники","question":"Зачем на деньгах пишут цифры?","search_tags":"номинал","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"7–11 лет","activity":"Школьники","question":"Чем копия отличается от подделки?","search_tags":"копия; подделка","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"12–17 лет","activity":"Школьники","question":"Зачем на банкнотах водяные знаки?","search_tags":"банкнота; защита","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"12–17 лет","activity":"Школьники","question":"Почему раньше деньги делали из металла?","search_tags":"история денег; монета","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"12–17 лет","activity":"Школьники","question":"Что такое проволочные деньги?","search_tags":"проволочные деньги","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"12–17 лет","activity":"Школьники","question":"Когда появились первые бумажные деньги России?","search_tags":"ассигнация; Россия","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"12–17 лет","activity":"Школьники","question":"Почему Исаак Ньютон связан с историей денег?","search_tags":"Исаак Ньютон; гурт","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"12–17 лет","activity":"Школьники","question":"Что означает слово «гиперинфляция»?","search_tags":"гиперинфляция","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"12–17 лет","activity":"Школьники","question":"Как появились банковские карты?","search_tags":"банковские карты","section":"О деньгах — Электронные деньги"},
  {"age":"12–17 лет","activity":"Школьники","question":"Чем криптовалюты отличаются от обычных денег?","search_tags":"криптовалюта","section":"О деньгах — Электронные деньги"},
  {"age":"12–17 лет","activity":"Школьники","question":"Как распознать подозрительное сообщение от мошенника?","search_tags":"мошенничество; безопасность","section":"О людях — Интересные истории / истории подделок"},
  {"age":"12–17 лет","activity":"Школьники","question":"Почему художник Джей Эс Джи Боггс рисовал деньги?","search_tags":"Боггс; искусство","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Чем электронные деньги отличаются от безналичных платежей?","search_tags":"электронные деньги","section":"О деньгах — Электронные деньги"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Что такое денежные агрегаты?","search_tags":"денежные агрегаты","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Что входит в себестоимость денежного обращения?","search_tags":"себестоимость; наличные деньги","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Почему монеты остаются востребованными?","search_tags":"монета; наличные деньги","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Как развивались безналичные расчёты?","search_tags":"безналичные платежи","section":"О деньгах — Электронные деньги"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Как интернет повлиял на развитие электронных денег?","search_tags":"интернет; электронные деньги","section":"О деньгах — Электронные деньги"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Что такое масштаб цен?","search_tags":"масштаб цен; номинал","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Как связаны криптография и блокчейн?","search_tags":"криптография; блокчейн","section":"О деньгах — Электронные деньги"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Какую роль играют денежные суррогаты?","search_tags":"денежные суррогаты","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Студенты","question":"Как гиперинфляция влияет на покупательную способность?","search_tags":"гиперинфляция","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Предприниматели и бухгалтеры","question":"Как проверить реквизиты контрагента перед оплатой?","search_tags":"реквизиты; финансовая безопасность","section":"О людях — Интересные истории / истории подделок"},
  {"age":"18+ (ориентир)","activity":"Предприниматели и бухгалтеры","question":"Как распознать поддельный счёт?","search_tags":"фейковые счета","section":"О людях — Интересные истории / истории подделок"},
  {"age":"18+ (ориентир)","activity":"Предприниматели и бухгалтеры","question":"Как проверить сообщение якобы от руководителя?","search_tags":"поддельный аккаунт; безопасность","section":"О людях — Интересные истории / истории подделок"},
  {"age":"18+ (ориентир)","activity":"Предприниматели и бухгалтеры","question":"Как снизить риск мошенничества при закупках?","search_tags":"лжезакупки; безопасность","section":"О людях — Интересные истории / истории подделок"},
  {"age":"18+ (ориентир)","activity":"Предприниматели и бухгалтеры","question":"Как распознать подозрительное предложение контракта?","search_tags":"лжеконтракты","section":"О людях — Интересные истории / истории подделок"},
  {"age":"18+ (ориентир)","activity":"Предприниматели и бухгалтеры","question":"Какие примеры мошенничества с бизнесом приведены в книге знаний?","search_tags":"риски; безопасность","section":"О людях — Интересные истории / истории подделок"},
  {"age":"18+ (ориентир)","activity":"Работающие посетители","question":"Почему изготовление наличных денег требует затрат?","search_tags":"себестоимость; наличные деньги","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Работающие посетители","question":"Как проверить подлинность банкноты?","search_tags":"банкнота; защита","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Работающие посетители","question":"Как защититься от телефонного мошенничества?","search_tags":"телефонное мошенничество","section":"О людях — Интересные истории / истории подделок"},
  {"age":"18+ (ориентир)","activity":"Работающие посетители","question":"Чем контрафакт отличается от реплики?","search_tags":"контрафакт; реплика","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Работающие посетители","question":"Как менялись способы оплаты с появлением компьютеров?","search_tags":"электронные платежи","section":"О деньгах — Электронные деньги"},
  {"age":"18+ (ориентир)","activity":"Работающие посетители","question":"Почему наличные деньги не исчезли?","search_tags":"наличные деньги","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Работающие посетители","question":"Какие расходы связаны с обращением монет?","search_tags":"монета; себестоимость","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Работники финансовой сферы","question":"Какие защитные признаки денежных знаков описаны в музее?","search_tags":"защита; банкнота","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Работники финансовой сферы","question":"Что такое орловский раскат?","search_tags":"орловский раскат; защита","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"18+ (ориентир)","activity":"Работники финансовой сферы","question":"Какую роль играют монетные дворы?","search_tags":"монетный двор","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Работники финансовой сферы","question":"Чем банкнота отличается от ассигнации?","search_tags":"банкнота; ассигнация","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"18+ (ориентир)","activity":"Работники финансовой сферы","question":"Что такое клише в контексте изготовления денежных знаков?","search_tags":"клише; банкнота","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"Взрослые; возраст не фиксирован","activity":"Пенсионеры","question":"Как менялись российские денежные знаки?","search_tags":"история денег; Россия","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"Взрослые; возраст не фиксирован","activity":"Пенсионеры","question":"Какие денежные знаки выпускались в СССР?","search_tags":"СССР; история денег","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"Взрослые; возраст не фиксирован","activity":"Пенсионеры","question":"Кем был Виктор Баранов?","search_tags":"Виктор Баранов","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"Взрослые; возраст не фиксирован","activity":"Пенсионеры","question":"Как появились банкоматы?","search_tags":"банкоматы","section":"О деньгах — Электронные деньги"},
  {"age":"Взрослые; возраст не фиксирован","activity":"Пенсионеры","question":"Почему нельзя доверять звонку только из-за знакомого номера?","search_tags":"телефонное мошенничество","section":"О людях — Интересные истории / истории подделок"},
  {"age":"Взрослые; возраст не фиксирован","activity":"Пенсионеры","question":"Чем ассигнации отличались от современных купюр?","search_tags":"ассигнация; банкнота","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"18+ (ориентир)","activity":"Коллекционеры","question":"Чем интересен Константиновский рубль?","search_tags":"монета; Константиновский рубль","section":"О деньгах — Интересные деньги"},
  {"age":"18+ (ориентир)","activity":"Коллекционеры","question":"Что известно о Сестрорецком рубле?","search_tags":"Сестрорецкий рубль","section":"О деньгах — Интересные деньги"},
  {"age":"18+ (ориентир)","activity":"Коллекционеры","question":"Что такое уральские платы?","search_tags":"уральские платы","section":"О деньгах — Интересные деньги"},
  {"age":"18+ (ориентир)","activity":"Коллекционеры","question":"Чем выделяется сибирская монета?","search_tags":"сибирская монета","section":"О деньгах — Интересные деньги"},
  {"age":"18+ (ориентир)","activity":"Коллекционеры","question":"Что означает монетная стопа?","search_tags":"монетная стопа","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Коллекционеры","question":"Чем боны отличаются от обычных денег?","search_tags":"бона","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"18+ (ориентир)","activity":"Коллекционеры","question":"Какова история рубля Трубецкого?","search_tags":"рубль Трубецкого","section":"О деньгах — Интересные деньги"},
  {"age":"18+ (ориентир)","activity":"Преподаватели","question":"Какие материалы подходят для объяснения истории платежей?","search_tags":"электронные деньги; история денег","section":"О деньгах — Электронные деньги"},
  {"age":"18+ (ориентир)","activity":"Преподаватели","question":"Какие примеры помогут объяснить товарные деньги?","search_tags":"товарные деньги","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Преподаватели","question":"Какие материалы помогут объяснить инфляцию?","search_tags":"гиперинфляция","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Преподаватели","question":"Какие музейные истории подходят для обсуждения финансовой безопасности?","search_tags":"финансовая безопасность","section":"О людях — Интересные истории / истории подделок"},
  {"age":"18+ (ориентир)","activity":"Преподаватели","question":"Какие произведения литературы и кино упоминают фальшивомонетчиков?","search_tags":"литература; кино","section":"О деньгах / О людях (уточнить по поиску)"},
  {"age":"18+ (ориентир)","activity":"Экскурсоводы","question":"Как связать экспонат с историей Леона Варнерке?","search_tags":"экскурсия; Леон Варнерке","section":"Вариант сценария экскурсии в 1 зале"},
  {"age":"18+ (ориентир)","activity":"Экскурсоводы","question":"Как объяснить детям различие между подлинником и копией?","search_tags":"экскурсия; копия","section":"Вариант сценария экскурсии в 1 зале"},
  {"age":"18+ (ориентир)","activity":"Экскурсоводы","question":"Какие экспонаты иллюстрируют историю защиты денег?","search_tags":"экспонаты; защита","section":"Вариант сценария экскурсии в 1 зале"},
  {"age":"18+ (ориентир)","activity":"Экскурсоводы","question":"Как связать рассказ о гурте с историей Ньютона?","search_tags":"гурт; Исаак Ньютон","section":"Термины и определения / Элементы банкнот и монет"},
  {"age":"18+ (ориентир)","activity":"Экскурсоводы","question":"Какие истории связаны с Нижним Новгородом?","search_tags":"Нижний Новгород; история","section":"О деньгах / О людях (уточнить по поиску)"}
];

async function loadData() {
  try {
    const response = await fetch('knowledge.json');
    knowledgeBase = await response.json();
    console.log(`Loaded ${knowledgeBase.length} cards`);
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
    const matchesCategory = currentCategory === 'all' || item.rubric === currentCategory;
    if (!matchesCategory) return false;
    if (currentTag && !(item.tags || []).includes(currentTag)) return false;
    if (!query) return true;
    const searchable = (
      (item.title || '') + ' ' +
      (item.rubric || '') + ' ' +
      (item.short_text || '') + ' ' +
      (item.full_text || '') + ' ' +
      (item.tags || []).join(' ') + ' ' +
      (item.search_synonyms || []).join(' ')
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
    (currentTag ? ` · тег: ${currentTag}` : '');

  if (filtered.length === 0) {
    container.innerHTML = '<div class="no-results">Ничего не найдено. Попробуйте другое слово или снимите фильтр.</div>';
    return;
  }

  container.innerHTML = filtered.map(item => {
    const titleHtml = highlightText(escapeHtml(item.title), currentQuery);
    const preview = getPreview(item.short_text || item.full_text);
    const previewHtml = highlightText(escapeHtml(preview), currentQuery);
    const catShort = (item.rubric || '').split(' ')[0];
    const imageHtml = item.image
      ? `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="card-image">`
      : '';
    return `
      <article class="card" data-id="${item.id}">
        ${imageHtml}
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
  document.getElementById('modalCategory').textContent = item.rubric || '';

  const tagsContainer = document.getElementById('modalTags');
  tagsContainer.innerHTML = (item.tags || []).map(t => `<span class="tag-chip">${escapeHtml(t)}</span>`).join(' ');

  let bodyHtml = '';
  if (item.image) {
    bodyHtml += `<img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.title)}" class="modal-image">`;
  }
  bodyHtml += textToHtml(item.full_text || item.short_text || '');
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

  // Collect all unique tags actually used + controlled vocabulary
  const used = new Set();
  knowledgeBase.forEach(item => (item.tags || []).forEach(t => used.add(t)));
  const allTags = Array.from(used).sort((a, b) => a.localeCompare(b, 'ru'));

  cloud.innerHTML = allTags.map(tag =>
    `<button class="tag-btn" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`
  ).join('');

  cloud.querySelectorAll('.tag-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentTag = btn.dataset.tag;
      document.querySelectorAll('.tag-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.querySelector('.tab[data-tab="search"]').click();
      currentCategory = 'all';
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      document.querySelector('.filter-btn[data-category="all"]').classList.add('active');
      renderCards();
    });
  });

  info.innerHTML = TAG_GROUPS.map(g =>
    `<h3>${escapeHtml(g.name)}</h3><p>${g.values.map(v => escapeHtml(v)).join('; ')}</p>`
  ).join('');
}

function renderKeywordStats() {
  // Simple frequency from tags
  const freq = {};
  knowledgeBase.forEach(item => {
    (item.tags || []).forEach(t => {
      freq[t] = (freq[t] || 0) + 1;
    });
  });
  const sorted = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 20);

  const table = document.getElementById('keywordTable');
  table.innerHTML = `
    <thead>
      <tr><th>Тег</th><th>Частота</th></tr>
    </thead>
    <tbody>
      ${sorted.map(([tag, count]) => `
        <tr>
          <td>${escapeHtml(tag)}</td>
          <td>${count}</td>
        </tr>
      `).join('')}
    </tbody>
  `;
}

function renderQuestions() {
  const container = document.getElementById('questionsList');
  // Group by age + activity
  const groups = {};
  visitorQuestions.forEach(q => {
    const key = `${q.age} · ${q.activity}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(q);
  });

  container.innerHTML = Object.entries(groups).map(([group, items]) => `
    <div class="question-group">
      <h3>${escapeHtml(group)}</h3>
      <ul>
        ${items.map(q => `
          <li>
            ${escapeHtml(q.question)}
            <div class="question-meta">Метки: ${escapeHtml(q.search_tags)} · ${escapeHtml(q.section)}</div>
          </li>
        `).join('')}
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

document.addEventListener('DOMContentLoaded', () => {
  initTabs();
  initFilters();
  initSearch();
  initModal();
  loadData();
});