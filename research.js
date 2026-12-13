const list = document.querySelector('#papers-list');
if (list) {
  const publications = [...list.querySelectorAll('.paper')];
  const tools = document.querySelector('.pub-tools');
  const views = [...tools.querySelectorAll('[data-view]')];
  const expand = document.querySelector('#expand');
  const status = document.querySelector('#results');
  const notes = () => [...list.querySelectorAll('.paper:not([hidden]) details')];

  function sync() {
    const allOpen = notes().every(note => note.open);
    expand.textContent = allOpen ? 'Collapse summaries' : 'Expand summaries';
    expand.setAttribute('aria-pressed', String(allOpen));
  }

  function render(view) {
    views.forEach(control => control.setAttribute('aria-pressed', String(view === control.dataset.view)));
    list.querySelectorAll('.list-title').forEach(title => title.remove());
    const grouped = view === 'date' || view === 'topic';
    const groups = grouped ? [...new Set(publications.map(p => p.dataset[view]))] : [''];
    for (const group of groups) {
      if (grouped) {
        const heading = document.createElement('h3');
        heading.className = 'list-title';
        heading.textContent = group;
        list.append(heading);
      }
      publications.filter(item => !grouped || item.dataset[view] === group).forEach(item => {
        item.hidden = view === 'selected' && !item.hasAttribute('data-selected');
        list.append(item);
      });
    }
    status.textContent = notes().length + ' papers shown';
    sync();
  }
  views.forEach(button => button.addEventListener('click', () => render(button.dataset.view)));
  expand.addEventListener('click', () => {
    const open = !notes().every(note => note.open);
    notes().forEach(note => { note.open = open; });
    sync();
  });
  notes().forEach(note => note.addEventListener('toggle', sync));
  function showLinkedSummary() {
    const target = publications.find(item => '#' + item.id === location.hash);
    if (!target) return;
    if (target.hidden) render('all');
    target.querySelector('details').open = true;
    target.scrollIntoView();
  }
  window.addEventListener('hashchange', showLinkedSummary);
  tools.hidden = false;
  showLinkedSummary();
  sync();
}

// Six anonymized frames from Figure 3. Preserve an explicit pause across view changes.
const video = document.querySelector('.clip video');
if (video) {
  const button = document.querySelector('#play');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let enabled = !reduced.matches && !navigator.connection?.saveData;
  let visible = false;
  function syncClip() {
    button.classList.toggle('playing', !video.paused);
    button.setAttribute('aria-label', (video.paused ? 'Play' : 'Pause') + ' EgoPass preview');
  }
  function update() {
    if (enabled && visible && !document.hidden) {
      video.play().catch(syncClip);
    } else {
      video.pause();
    }
  }
  video.muted = true;
  video.addEventListener('play', syncClip);
  video.addEventListener('pause', syncClip);
  video.addEventListener('error', () => { button.hidden = true; });
  button.hidden = !!video.error;
  button.addEventListener('click', () => { enabled = video.paused; update(); });
  document.addEventListener('visibilitychange', update);
  reduced.addEventListener('change', () => { enabled = !reduced.matches; update(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries[entries.length - 1].isIntersecting;
      update();
    }, {threshold: 0.1}).observe(video);
  } else {
    visible = true;
    update();
  }
}

// The study steps and all results are readable in order without scripting.
document.querySelectorAll('[data-switch]').forEach(group => {
  const choices = group.querySelector('.choices');
  const buttons = [...choices.querySelectorAll('button')];
  const panels = [...group.querySelectorAll('[data-pane]')];
  if (!buttons.length || buttons.length !== panels.length) return;
  function select(index) {
    buttons.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(index === i));
      panels[i].hidden = index !== i;
    });
  }
  choices.hidden = false;
  buttons.forEach((button, i) => {
    const id = group.getAttribute('aria-labelledby') + '-' + i;
    panels[i].id = id;
    panels[i].setAttribute('aria-live', 'polite');
    button.setAttribute('aria-controls', id);
    button.addEventListener('click', () => select(i));
  });
  select(0);
});
