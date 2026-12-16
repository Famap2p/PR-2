const form = document.forms[0];
const queryField = form.querySelector('input');
const submit = form.querySelector('[type=submit]');
const history = document.getElementById('history');
const output = document.getElementById('results');
const notice = document.getElementById('error');
const load = document.getElementById('status');
const memory = 'tv-recent-v2';
let recent = [];
try { recent = JSON.parse(localStorage.getItem(memory)) ?? []; } catch {}

function historyItems() {
  const buttons = recent.map(term => {
    const control = document.createElement('button');
    control.textContent = term;
    control.value = term;
    return control;
  });
  history.replaceChildren(...buttons);
}

function buildRow({ show }) {
  const panel = document.createElement('article');
  const title = document.createElement('h3');
  title.textContent = show.name;
  const fields = document.createElement('dl');
  for (const [label, value] of [
    ['Первый эфир', show.premiered || 'нет сведений'], ['Жанр', show.genres.join(', ') || 'не указан'],
    ['Статус', show.status], ['Рейтинг', show.rating.average ?? 'без оценки']
  ]) {
    const key = document.createElement('dt');
    const description = document.createElement('dd');
    key.textContent = label;
    description.textContent = value;
    fields.append(key, description);
  }
  panel.append(title, fields);
  return panel;
}

form.onsubmit = async event => {
  event.preventDefault();
  const term = queryField.value.trim();
  if (!term || submit.disabled) return;
  submit.disabled = true;
  load.textContent = 'Загрузка...';
  notice.textContent = '';
  output.replaceChildren();
  try {
    const reply = await fetch('https://api.tvmaze.com/search/shows?q=' + encodeURIComponent(term));
    if (!reply.ok) throw new Error('TVmaze HTTP ' + reply.status);
    const shows = (await reply.json()).slice(0, 5);
    if (shows.length === 0) {
      notice.textContent = 'По этому названию ничего не найдено.';
      return;
    }
    output.append(...shows.map(buildRow));
    const earlier = recent.findIndex(item => item.toLowerCase() === term.toLowerCase());
    if (earlier >= 0) recent.splice(earlier, 1);
    recent.unshift(term);
    recent.length = Math.min(recent.length, 5);
    localStorage.setItem(memory, JSON.stringify(recent));
    historyItems();
  } catch (reason) { notice.textContent = reason.message; }
  finally {
    load.textContent = '';
    submit.disabled = false;
  }
};
history.onclick = ({ target }) => {
  const saved = target.closest('button');
  if (saved) {
    queryField.value = saved.value;
    form.requestSubmit();
  }
};
document.getElementById('clear').onclick = () => {
  recent = [];
  localStorage.removeItem(memory);
  historyItems();
};
historyItems();
