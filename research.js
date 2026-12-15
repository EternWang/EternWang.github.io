const publications = document.querySelector('#papers-list');
if (publications) {
  const papers = [...publications.querySelectorAll('.paper')];
  const filters = document.querySelector('.views');
  const all = 'All';

  // Native lazy loading can fetch the entire list before the first scroll.
  // Observe the reserved frames so filters and direct links work in any order.
  const thumbnails = publications.querySelectorAll('.thumb');
  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) loadThumbnail(entry.target);
        }
      }, {rootMargin: '280px 0px'})
    : null;

  function loadThumbnail(link) {
    const image = link.querySelector('img[data-src]');
    observer?.unobserve(link);
    if (!image) return;
    image.src = image.dataset.src;
    delete image.dataset.src;
  }

  for (const link of thumbnails) {
    if (observer) observer.observe(link);
    else loadThumbnail(link);
  }
  window.addEventListener('beforeprint', () => thumbnails.forEach(loadThumbnail));

  function filterBy(topic) {
    for (const button of filters.children) {
      button.setAttribute('aria-pressed', String(button.textContent === topic));
    }
    let count = 0;
    for (const paper of papers) {
      paper.hidden = topic !== all && paper.dataset.topic !== topic;
      if (!paper.hidden) count++;
    }
    document.querySelector('#results').textContent = count + (count === 1 ? ' paper' : ' papers') + ' · ' + topic;
  }

  for (const topic of new Set([all, ...papers.map(p => p.dataset.topic)])) {
    const button = document.createElement('button');
    button.textContent = topic;
    button.setAttribute('aria-controls', 'papers-list');
    button.setAttribute('aria-pressed', String(topic === all));
    button.addEventListener('click', () => filterBy(topic));
    filters.append(button);
  }
  filters.hidden = false;

  // Keep direct links to individual papers usable after filtering the list.
  const links = [...document.querySelectorAll('.mast nav a')];
  const sections = links.map(link => document.querySelector(link.hash));
  let lastSection = -1;
  function markSection() {
    const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
    const current = bottom ? sections.length - 1 : sections.reduce((i, section, j) =>
      section.getBoundingClientRect().top <= 110 ? j : i, 0);
    if (current === lastSection) return;
    lastSection = current;
    links.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  window.addEventListener('scroll', markSection, {passive:true});
  window.addEventListener('resize', markSection);
  window.addEventListener('hashchange', () => {
    const target = document.getElementById(location.hash.slice(1));
    if (target?.matches('.paper[hidden]')) {
      filterBy(all);
      target.scrollIntoView();
    }
  });
  markSection();
}

const viewer = document.querySelector('#figure');
if (viewer?.showModal) {
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('figcaption');
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.className = 'zoom';
  image.replaceWith(zoom);
  const frame = document.createElement('span');
  frame.className = 'zoom-frame';
  frame.append(image);
  zoom.append(frame);
  const size = document.createElement('button');
  size.type = 'button';
  size.className = 'size-toggle';
  viewer.prepend(size);
  // Keep the tapped part of a figure in view, or follow the selected table row.
  let point = null;
  function positionImage() {
    if (!point || !image.naturalWidth) return;
    const marker = frame.querySelector('.row-focus');
    const y = marker ? marker.offsetTop + marker.offsetHeight / 2 : image.height * point.y;
    zoom.scrollTo(image.width * point.x - zoom.clientWidth / 2, y - zoom.clientHeight / 2);
  }
  function setZoom(expanded, event) {
    size.textContent = expanded ? 'Fit to window' : 'Full size';
    zoom.setAttribute('aria-label', size.textContent);
    if (expanded) {
      const box = image.getBoundingClientRect();
      point = event.currentTarget === zoom && event.detail && box.width && box.height
        ? { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }
        : { x: 0.5, y: 0.5 };
    } else {
      point = null;
    }
    zoom.setAttribute('aria-pressed', String(expanded));
    if (expanded) positionImage();
    else zoom.scrollTo(0, 0);
  }
  const toggleZoom = event => setZoom(!point, event);
  zoom.addEventListener('click', toggleZoom);
  size.addEventListener('click', toggleZoom);
  image.addEventListener('load', positionImage);
  zoom.addEventListener('keydown', event => {
    if (!point) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!move) return;
    event.preventDefault();
    zoom.scrollBy(move[0] * zoom.clientWidth / 4, move[1] * zoom.clientHeight / 4);
  });
  for (const link of document.querySelectorAll('.figure-link')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      frame.querySelector('.row-focus')?.remove();
      const highlight = link.querySelector('.row-focus:not([hidden])');
      if (highlight) frame.append(highlight.cloneNode(false));
      image.src = link.href;
      caption.textContent = link.dataset.caption || link.querySelector('img').alt;
      if (highlight) {
        const select = link.closest('[data-reader]').querySelector('select');
        caption.textContent = select.selectedOptions[0].text + ' · ' + caption.textContent;
      }
      setZoom(false);
      viewer.showModal();
      viewer.scrollTop = 0;
    });
  }
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    point = null;
    image.removeAttribute('src');
  });
  viewer.addEventListener('click', event => {
    if (event.target !== viewer) return;
    const bounds = viewer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
  });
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
    if (!panels[i].parentElement.hasAttribute('aria-live')) panels[i].setAttribute('aria-live', 'polite');
    button.setAttribute('aria-controls', id);
    button.addEventListener('click', () => select(i));
  });
  select(0);
});

// Equation 98. Read the values from the accessible payoff table itself.
const game = document.querySelector('[data-game]');
if (game) {
  const cells = [...game.querySelectorAll('tbody td')];
  const readout = game.querySelector('.readout');
  const buttons = cells.map((cell, i) => {
    const button = document.createElement('button');
    const a = Math.floor(i / 3);
    const b = i % 3;
    const value = cell.textContent;
    button.type = 'button';
    button.textContent = value;
    button.setAttribute('aria-label', 'Player A chooses ' + a + ', player B chooses ' + b + ', reward ' + value);
    button.setAttribute('aria-pressed', String(i === 0));
    button.addEventListener('click', () => {
      buttons.forEach(other => other.setAttribute('aria-pressed', String(button === other)));
      readout.querySelector('.label').textContent = 'Player A chooses ' + a + ' · Player B chooses ' + b;
      readout.querySelector('h3').textContent = 'Shared reward of ' + value;
      let explanation;
      if (a === 2 && b === 2) {
        explanation = 'Both players selected 2. This is the unique optimum. Either player moving away on their own would reduce the shared reward to zero.';
      } else if (a === 2 || b === 2) {
        const [first, second] = a === 2 ? ['A', 'B'] : ['B', 'A'];
        explanation = 'Player ' + second + ' can switch to 2 to reach the optimum of 1. Player ' + first + ' can also recover a reward of 0.9 by switching back to 0 or 1. The same zero reward can lead in either direction.';
      } else {
        explanation = 'Each player can switch between 0 and 1 without changing the reward. Switching to 2 alone drops the reward to zero. Both must choose 2 to earn 1.';
      }
      readout.querySelector('p:last-child').textContent = explanation;
    });
    cell.replaceChildren(button);
    return button;
  });
  game.querySelector('.hint').hidden = false;
}
