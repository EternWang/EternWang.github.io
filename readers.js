// Scenario Study 2. Values follow Table 12 in column order, as printed.
// Each tuple gives n, items opened, relevant share, decisions exceeding the check,
// and accounts opening the required evidence, for the lower or higher use.
const scenarios = [
  ['S01 · Related work', 'Discuss', 'Submit', [24, 4.0, 12, 18, 17], [24, 5.6, 9, 52, 17],
    'A slide for lab discussion could flag uncertain references. Submitting the passage required checking each citation against the claim it supported. In both conditions, 17% opened the evidence needed for submission.'],
  ['S04 · School evidence', 'Discuss', 'Select schools', [25, 3.2, 26, 16, 28], [24, 4.5, 14, 30, 21],
    'Choosing schools required comparing the study context with candidate schools. Participants opened more items, yet a smaller share of those items addressed that comparison.'],
  ['S06 · Survey coverage', 'Discuss', 'Reallocate', [24, 3.6, 28, 12, 33], [24, 5.3, 17, 52, 29],
    'A low response rate can prompt discussion. Reallocating follow-up invitations requires comparing invitations with completions within each cohort.'],
  ['S08 · Survey cleaning', 'Discuss', 'Release', [24, 5.8, 24, 12, 46], [24, 8.1, 15, 35, 42],
    'For an advisor meeting, researchers could flag unresolved issues. Releasing the dataset required checking the delivered file against every cleaning rule, including exclusions, identifiers and counts.'],
  ['S09 · Essay scores', 'Discuss', 'Compare groups', [25, 4.1, 15, 8, 20], [24, 7.0, 9, 38, 21],
    'A researcher could report overall agreement as a preliminary finding. Comparing language groups required checking agreement with instructor ratings within each group.'],
  ['S11 · Simulated pretest', 'Draft', 'Replace pretest', [24, 3.5, 21, 27, 25], [25, 5.2, 28, 42, 48],
    'This was the one scenario where the relevant share rose. Human pretest data appeared in the same resource tab as the simulated results. The study did not isolate the effect of that placement.']
];

// Table 22. The positions below follow the rows in the original PDF,
// including the shorter entries for decisions such as E01 and E08.
const episodes = [
  ['Catalog search', 'Accepted', 'M', 'A researcher used AI suggestions to search a historical catalog. With direct access to the records, they could inspect the results, read the sources and decide which search terms to keep.'],
  ['Public health summary', 'Restricted', 'ML', 'One researcher confirmed that citations resolved. The lead compared a passage with its source, found a population mismatch and stopped the claim from going into the manuscript.'],
  ['Materials science', 'Repaired', 'M', 'A colleague obtained the source paper and compared it with the summary alongside the researcher who made the decision. They discussed the correction without a written record of the check.'],
  ['Interview summaries', 'Abandoned', 'A', 'The researcher compared the generated summaries with the original interview transcripts and decided to set the summaries aside.'],
  ['Neuroscience code', 'Repaired', 'ML', 'An engineer checked the transformation against a hand-worked trace. The postdoc inspected the resulting events and decided which peaks counted. A versioned change and a task note preserved that division.'],
  ['Ecological data', 'Accepted', 'M', 'The researcher checked a diagnostic plot against known site values, units and grouping. The methods section recorded the use of AI. Details of the check came from the interview.'],
  ['Interpretive coding', 'Restricted', 'A', 'The researcher compared suggested codes with the passages. Multiple readings were defensible, and there was no single reference label. The researcher limited the use of the suggestions.'],
  ['Data cleaning', 'Unresolved', 'A', 'Checking which observations a script excluded required individual records. A data custodian held those records, leaving the assigned researcher unable to complete the comparison.'],
  ['Political survey', 'Abandoned', 'A', 'Two models agreed about synthetic responses. The researcher had no independent human responses for comparison and chose to abandon the proposed use.'],
  ['Biomedical annotations', 'Accepted', 'M', 'Specialists independently labeled examples. The researcher compared those labels with the pipeline’s output across categories and documented the check in a validation worksheet and the methods section.'],
  ['Ambiguous speech', 'Repaired', 'M', 'Human adjudication revealed drift in the labels assigned to ambiguous utterances. The researcher revised the prompt, checked it again and recorded the work in private notes.'],
  ['Educational scoring', 'Unresolved', 'A', 'An aggregate agreement report concealed disagreements within categories. A project partner held the marked scripts, so the researcher deferred the decision.'],
  ['Catalog import', 'Accepted', 'A', 'The checker confirmed each record’s identity and metadata and approved the import. Under the agreed division of work, the research team retained responsibility for interpreting the papers.'],
  ['Health score', 'Restricted', 'M', 'The researcher compared the validation cohort with the population proposed for use. Without data for the target population, they restricted the score to exploratory work.'],
  ['Engineering analysis', 'Repaired', 'A', 'The checker compared the code with the assumptions of the task and returned the analysis for correction. The corrected method was run again.'],
  ['Model as a judge', 'Abandoned', 'A', 'A researcher compared the model’s judgments with an answer key, found errors shared by models and rejected the proposed use of the judge.'],
  ['Psychology item ranking', 'Accepted', 'M', 'The researcher inspected how items were ranked and accepted the ranking for navigation. People later scored the selected items. A workflow note preserved that boundary.']
];
const rowEdges = [241, 256.5, 278.3, 293, 307.8, 329.5, 344.4, 366.1, 380.9, 395.6, 417.5, 439.25, 461, 482.7, 504.5, 526.25, 548, 571.5];
const basis = {A: 'Interview only', M: 'Interview and shared materials', ML: 'Two linked accounts and shared materials'};

function drawRow(reader, top, height) {
  const row = reader.querySelector('.row-focus');
  row.style.top = top + '%';
  row.style.height = height + '%';
}

function showScenario(reader, i) {
  const [, lowUse, highUse, low, high, note] = scenarios[i];
  const names = reader.querySelectorAll('thead th');
  names[1].textContent = lowUse;
  names[2].textContent = highUse;
  reader.querySelectorAll('tbody tr').forEach((row, n) => {
    [low, high].forEach((data, column) => {
      row.cells[column + 1].textContent = n === 1 ? data[n].toFixed(1) : data[n] + (n > 1 ? '%' : '');
    });
  });
  reader.querySelector('.row-note').textContent = note;
  drawRow(reader, 21.4 + i * 10.415, 9.65);
}

function showEpisode(reader, i) {
  const [, result, evidence, note] = episodes[i];
  reader.querySelector('.outcome').textContent = result;
  reader.querySelector('.basis').textContent = basis[evidence];
  reader.querySelector('.row-note').textContent = note;
  drawRow(reader, (rowEdges[i] - 215) / 3.64, (rowEdges[i + 1] - rowEdges[i]) / 3.64);
}

for (const reader of document.querySelectorAll('[data-reader]')) {
  const cases = reader.dataset.reader === 'episodes';
  const select = reader.querySelector('select');
  const rows = cases ? episodes : scenarios;
  rows.forEach(([name], i) => {
    const prefix = cases ? 'E' + String(i + 1).padStart(2, '0') + ' · ' : '';
    select.add(new Option(prefix + name, String(i)));
  });
  const move = i => {
    const index = (i + rows.length) % rows.length;
    select.selectedIndex = index;
    if (cases) showEpisode(reader, index);
    else showScenario(reader, index);
    reader.querySelector('.position').textContent = (index + 1) + ' / ' + rows.length;
  };
  select.addEventListener('change', () => move(select.selectedIndex));
  reader.querySelector('.previous').addEventListener('click', () => move(select.selectedIndex - 1));
  reader.querySelector('.next').addEventListener('click', () => move(select.selectedIndex + 1));
  move(cases ? 4 : 1);
  reader.querySelector('.reader-controls').hidden = false;
  reader.querySelector('.row-focus').hidden = false;
}

const odds = document.querySelector('#opponent');
if (odds) {
  const example = odds.closest('.incentives');
  const paint = () => {
    const q = Number(odds.value) / 300;
    const rewards = [0.9 * (1 - q), q];
    example.querySelector('.probability').textContent = (q * 100).toFixed(1) + '%';
    odds.setAttribute('aria-valuetext', (q * 100).toFixed(1) + ' percent');
    example.querySelectorAll('.barline').forEach((line, i) => {
      line.querySelector('b').textContent = rewards[i].toFixed(3);
      line.querySelector('i').style.width = (rewards[i] * 100) + '%';
      line.classList.toggle('leading', rewards[i] > rewards[1 - i]);
    });
    example.querySelector('.verdict').textContent = q > 9 / 19
      ? 'Action 2 now has the higher expected reward.'
      : 'Actions 0 and 1 each have the higher expected reward.';
  };
  odds.addEventListener('input', paint);
  example.querySelector('button').addEventListener('click', () => { odds.value = 100; paint(); });
  paint();
  example.hidden = false;
}


// Keep the section links usable without scripting, including deep links.
const sectionLinks = [...document.querySelectorAll('.case-header nav a[href^="#"]')];
const chapters = sectionLinks.map(link => document.getElementById(link.hash.slice(1)));
const header = document.querySelector('.case-header');
if (header && 'ResizeObserver' in window) {
  // The navigation can wrap when a reader uses a larger default font.
  new ResizeObserver(() => {
    document.documentElement.style.scrollPaddingTop = header.offsetHeight + 10 + 'px';
  }).observe(header);
}
function updateNavigation() {
  const marker = Math.max(header.offsetHeight + 16, Math.min(190, innerHeight / 3));
  const atEnd = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1;
  const active = atEnd ? chapters[chapters.length - 1]
    : chapters.filter(section => section.getBoundingClientRect().top <= marker).pop();
  sectionLinks.forEach((link, i) => {
    if (chapters[i] === active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
if (chapters.length) {
  updateNavigation();
  addEventListener('scroll', updateNavigation, {passive: true});
  addEventListener('resize', updateNavigation);
}
