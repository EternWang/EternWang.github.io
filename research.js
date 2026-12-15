const publications = document.querySelector('#papers-list');
if (publications) {
  const papers = [...publications.querySelectorAll('.paper')];
  const filters = document.querySelector('.views');
  const picker = document.querySelector('.topic select');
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
    if (image.dataset.srcset) image.srcset = image.dataset.srcset;
    image.src = image.dataset.src;
    delete image.dataset.src;
  }

  for (const link of thumbnails) {
    if (observer) observer.observe(link);
    else loadThumbnail(link);
  }
  window.addEventListener('beforeprint', () => thumbnails.forEach(loadThumbnail));

  function filterBy(topic) {
    picker.value = topic;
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
    picker.add(new Option(topic === all ? 'All topics' : topic, topic));
  }
  picker.addEventListener('change', () => filterBy(picker.value));
  picker.parentElement.hidden = false;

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
  const controls = document.createElement('div');
  controls.className = 'zoom-controls';
  const levels = ['Fit', '2×', 'Full size'].map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    if (index === 2) button.className = 'size-toggle';
    button.addEventListener('click', () => {
      const center = midpoint(zoom);
      const focus = index && !expanded() ? initialFocus : relativePoint(image, center);
      setLevel(index, focus);
    });
    controls.append(button);
    return button;
  });
  viewer.prepend(controls);
  const mobile = matchMedia('(max-width:740px), (pointer:coarse)');
  const pointers = new Map();
  let initialFocus, fitWidth, fullWidth, detailWidth, gesture, dragged;
  let preview, region;
  const expanded = () => zoom.getAttribute('aria-pressed') === 'true';
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

  function midpoint(element) {
    const box = element.getBoundingClientRect();
    return {x: box.left + box.width / 2, y: box.top + box.height / 2};
  }

  // Use the actual image rectangle, including any part cropped by its thumbnail.
  function relativePoint(element, point) {
    const box = element.getBoundingClientRect();
    return {
      x: box.width ? clamp((point.x - box.left) / box.width, 0, 1) : .5,
      y: box.height ? clamp((point.y - box.top) / box.height, 0, 1) : .5
    };
  }

  function showWidth(width, focus, target) {
    const enlarged = width > fitWidth + 1;
    zoom.setAttribute('aria-pressed', String(enlarged));
    zoom.setAttribute('aria-label', enlarged ? 'Fit to window' : 'Zoom in');
    image.style.width = enlarged ? width + 'px' : '';
    const level = !enlarged ? 0 : width === fullWidth ? 2 : width === detailWidth ? 1 : -1;
    levels.forEach((button, i) => button.setAttribute('aria-pressed', String(i === level)));
    if (!enlarged) return zoom.scrollTo(0, 0);
    const box = image.getBoundingClientRect();
    const anchor = target || midpoint(zoom);
    zoom.scrollBy(box.left + focus.x * box.width - anchor.x, box.top + focus.y * box.height - anchor.y);
  }

  function setLevel(index, focus) {
    if (!fitWidth) return;
    const width = [fitWidth, detailWidth, fullWidth][index];
    showWidth(width, focus);
  }

  function prepareImage() {
    if (!viewer.open || !image.naturalWidth) return;
    viewer.removeAttribute('aria-busy');
    zoom.setAttribute('aria-pressed', 'false');
    image.style.width = '';
    fitWidth = image.getBoundingClientRect().width;
    fullWidth = image.src.endsWith('.svg') ? 3000 : image.naturalWidth;
    initialFocus = {x:preview.x, y:preview.y};
    let fraction = preview.fraction;
    // EgoPass shows just the street scene, in pixels of the full two-panel figure.
    if (region) {
      const [x, y, w, h] = region;
      initialFocus.x = (x + preview.x * w) / image.naturalWidth;
      initialFocus.y = (y + preview.y * h) / image.naturalHeight;
      fraction *= w / image.naturalWidth;
    }
    // For a cropped panel, magnify the visible detail rather than showing it at thumbnail scale.
    const factor = mobile.matches ? Math.max(2, Math.round(2 / fraction)) : 2;
    detailWidth = Math.min(fullWidth, fitWidth * factor);
    levels[1].textContent = factor + '×';
    levels[1].hidden = detailWidth === fullWidth;
    const marker = frame.querySelector('.row-focus');
    if (marker) initialFocus.y = (marker.offsetTop + marker.offsetHeight / 2) / image.height;
    setLevel(mobile.matches ? 1 : 0, initialFocus);
  }
  image.addEventListener('load', prepareImage);
  window.addEventListener('resize', () => {
    if (viewer.open && fitWidth) prepareImage();
  });

  zoom.addEventListener('click', event => {
    if (dragged && event.detail) return;
    const point = event.detail ? relativePoint(image, {x:event.clientX, y:event.clientY}) : initialFocus;
    setLevel(expanded() ? 0 : mobile.matches ? 1 : 2, point);
  });
  zoom.addEventListener('keydown', event => {
    if (!expanded()) return;
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!move) return;
    event.preventDefault();
    zoom.scrollBy(move[0] * zoom.clientWidth / 4, move[1] * zoom.clientHeight / 4);
  });

  // One pointer pans. Two pointers scale around the image point under their midpoint.
  function measurePointers() {
    const [a,b] = pointers.values();
    return b ? {x:(a.x+b.x)/2, y:(a.y+b.y)/2, distance:Math.hypot(b.x-a.x, b.y-a.y)} : a;
  }
  function startGesture() {
    const center = measurePointers();
    gesture = {center, left:zoom.scrollLeft, top:zoom.scrollTop,
      width:image.getBoundingClientRect().width, focus:relativePoint(image, center)};
  }
  zoom.addEventListener('pointerdown', event => {
    if (!fitWidth || event.button !== 0 || pointers.size >= 2) return;
    dragged = pointers.size > 0;
    zoom.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, {x:event.clientX, y:event.clientY});
    startGesture();
  });
  zoom.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, {x:event.clientX, y:event.clientY});
    const point = measurePointers();
    if (pointers.size === 2) {
      const scale = point.distance / Math.max(1, gesture.center.distance);
      showWidth(clamp(gesture.width * scale, fitWidth, fullWidth), gesture.focus, point);
    } else {
      const dx = point.x - gesture.center.x, dy = point.y - gesture.center.y;
      if (Math.hypot(dx, dy) > 4) dragged = true;
      if (dragged) zoom.scrollTo(gesture.left - dx, gesture.top - dy);
    }
  });
  zoom.addEventListener('lostpointercapture', event => {
    if (pointers.delete(event.pointerId) && pointers.size) startGesture();
  });

  for (const link of document.querySelectorAll('.figure-link')) {
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const source = link.querySelector('img');
      const point = event.detail ? {x:event.clientX, y:event.clientY} : midpoint(link);
      preview = relativePoint(source, point);
      preview.fraction = Math.min(1, link.clientWidth / (source.width || 1));
      region = link.dataset.previewRegion?.split(' ').map(Number);
      if (region) {
        // The homepage trims the top of the street scene to 16:9.
        const visible = source.height / source.width * region[2] / region[3];
        preview.y = 1 - (1 - preview.y) * Math.min(1, visible);
      }
      frame.querySelector('.row-focus')?.remove();
      const highlight = link.querySelector('.row-focus:not([hidden])');
      if (highlight) frame.append(highlight.cloneNode(false));
      caption.textContent = link.dataset.caption || source.alt;
      if (highlight) {
        const select = link.closest('[data-reader]').querySelector('select');
        caption.textContent = select.selectedOptions[0].text + ' · ' + caption.textContent;
      }
      fitWidth = 0;
      viewer.setAttribute('aria-busy', 'true');
      viewer.showModal();
      viewer.scrollTop = 0;
      image.src = link.href;
    });
  }
  image.addEventListener('error', () => {
    if (!viewer.open) return;
    viewer.removeAttribute('aria-busy');
    caption.textContent = 'Could not load this figure. Close and try again.';
  });
  viewer.addEventListener('close', () => {
    if (viewer.open) return;
    pointers.clear();
    fitWidth = 0;
    image.removeAttribute('src');
    image.style.width = '';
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
