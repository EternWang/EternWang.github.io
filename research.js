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
  const frame = document.createElement('span');
  frame.className = 'zoom-frame';
  frame.append(image);
  zoom.append(frame);
  const size = document.createElement('button');
  size.type = 'button';
  size.className = 'size-toggle';
  viewer.prepend(size);
  function centerSelection() {
    const marker = frame.querySelector('.row-focus');
    if (marker) zoom.scrollTop = marker.offsetTop + (marker.offsetHeight - zoom.clientHeight) / 2;
  }
  function setZoom(expanded) {
    size.textContent = expanded ? 'Fit to window' : 'Full size';
    zoom.setAttribute('aria-label', size.textContent);
    zoom.setAttribute('aria-pressed', String(expanded));
    zoom.scrollTo(0, 0);
    if (expanded) centerSelection();
  }
  const toggleZoom = () => setZoom(zoom.getAttribute('aria-pressed') !== 'true');
  zoom.addEventListener('click', toggleZoom);
  size.addEventListener('click', toggleZoom);
  image.addEventListener('load', centerSelection);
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
  viewer.addEventListener('close', () => image.removeAttribute('src'));
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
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
