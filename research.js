const list = document.querySelector('#papers-list');
if (list) {
  const papers = [...list.querySelectorAll('.paper')];
  const views = [...document.querySelectorAll('[data-view]')];
  const topics = [...new Set(papers.map(paper => paper.dataset.topic))];
  for (const button of views) {
    button.addEventListener('click', () => {
      if (button.getAttribute('aria-pressed') === 'true') return;
      views.forEach(view => view.setAttribute('aria-pressed', String(view === button)));
      const grouped = button.dataset.view === 'topic';
      list.querySelectorAll('.list-title').forEach(heading => heading.remove());
      if (grouped) {
        for (const topic of topics) {
          const heading = document.createElement('h3');
          heading.className = 'list-title';
          heading.textContent = topic;
          list.append(heading, ...papers.filter(paper => paper.dataset.topic === topic));
        }
      } else {
        list.append(...papers);
      }
      document.querySelector('#results').textContent = grouped ? 'Six papers grouped by topic' : 'All papers';
    });
  }
  document.querySelector('.pub-tools').hidden = false;
}

const viewer = document.querySelector('#figure');
if (viewer?.showModal) {
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('figcaption');
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.className = 'zoom';
  image.replaceWith(zoom);
  zoom.append(image);
  function setZoom(expanded) {
    zoom.setAttribute('aria-label', expanded ? 'Fit image to window' : 'View at full size');
    zoom.setAttribute('aria-pressed', String(expanded));
    zoom.scrollTo(0, 0);
  }
  zoom.addEventListener('click', () => setZoom(zoom.getAttribute('aria-pressed') !== 'true'));
  for (const link of document.querySelectorAll('.figure-link')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      image.src = link.href;
      caption.textContent = link.dataset.caption || link.querySelector('img').alt;
      setZoom(false);
      viewer.showModal();
    });
  }
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
}

// Play the source clip only while it is visible. Keep a manual pause across view changes.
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
