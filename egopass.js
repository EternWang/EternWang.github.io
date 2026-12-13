// The figure and reference remain available with scripting disabled.
const exercise = document.querySelector('.question');
const choices = [...exercise.querySelectorAll('.options button')];
const answer = exercise.querySelector('.explanation');
const hint = exercise.querySelector('.hint-text');
choices.forEach((button, i) => {
  button.addEventListener('click', () => {
    choices.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    hint.hidden = true;
    answer.querySelector('.answer-label').textContent = i === 3
      ? 'Your answer matches the reference · D'
      : 'You chose ' + 'ABCD'[i] + ' · Reference answer D';
    answer.hidden = false;
  });
});
exercise.querySelector('.answer-box').hidden = false;
answer.hidden = true;
hint.hidden = false;
