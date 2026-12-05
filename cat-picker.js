(() => {
  const dialog = el('cat-picker');
  const grid = el('cat-grid');
  const style = el('gallery-style');
  const mood = el('gallery-mood');
  const reset = el('clear-gallery');
  const cards = [];
  const quickPhotos = catLibrary.photos.slice(0, 4);
  const quickButtons = quickPhotos.map((photo, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'quick-cat';
    const image = document.createElement('img');
    image.alt = '';
    image.src = photo.image;
    button.title = photo.name;
    button.setAttribute('aria-label', '选用' + photo.name);
    button.setAttribute('aria-pressed', 'false');
    button.append(image);
    button.onclick = () => {
      const choice = quickPhotos[index];
      setBackground(choice.image, choice.name, choice);
    };
    el('quick-cats').append(button);
    return button;
  });
  el('collection-size').textContent = `全部 ${catLibrary.photos.length} 张`;
  el('photo-fields').addEventListener('photochange', () => {
    // Keep a cat chosen from the full library within reach for the next comparison.
    if (activeCat && !quickPhotos.includes(activeCat)) {
      const index = quickPhotos.length - 1;
      quickPhotos[index] = activeCat;
      quickButtons[index].firstElementChild.src = activeCat.image;
      quickButtons[index].title = activeCat.name;
      quickButtons[index].setAttribute('aria-label', '选用' + activeCat.name);
    }
    quickButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(quickPhotos[i] === activeCat)));
    el('upload-tile').classList.toggle('is-selected', !activeCat);
  });

  for (const name of catLibrary.styles) style.add(new Option(name, name));
  for (const name of catLibrary.moods) mood.add(new Option(name, name));

  function addCard(photo) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'cat-card';
    const image = document.createElement('img');
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    image.src = photo.image;
    const name = document.createElement('strong');
    name.textContent = photo.name;
    const tags = document.createElement('small');
    for (const label of [photo.style, ...photo.moods]) {
      if (tags.childNodes.length) tags.append(' · ');
      const tag = document.createElement('span');
      tag.textContent = label;
      tags.append(tag);
    }
    card.append(image, name, tags);
    card.onclick = () => {
      dialog.close();
      setBackground(photo.image, photo.name, photo);
    };
    grid.append(card);
    cards.push({card, photo});
  }

  function filterCards() {
    let matches = 0;
    const styleCounts = new Map();
    const moodCounts = new Map();
    for (const {card, photo} of cards) {
      const sameStyle = !style.value || photo.style === style.value;
      const sameMood = !mood.value || photo.moods.includes(mood.value);
      const visible = sameStyle && sameMood;
      if (sameMood) styleCounts.set(photo.style, (styleCounts.get(photo.style) || 0) + 1);
      if (sameStyle) {
        for (const tag of photo.moods) moodCounts.set(tag, (moodCounts.get(tag) || 0) + 1);
      }
      card.hidden = !visible;
      card.setAttribute('aria-pressed', String(activeCat === photo));
      if (visible) matches++;
    }
    showCounts(style, styleCounts);
    showCounts(mood, moodCounts);
    el('gallery-count').textContent = `${matches} / ${cards.length} 张`;
    el('gallery-empty').hidden = matches > 0;
    reset.hidden = !style.value && !mood.value;
    grid.parentElement.scrollTop = 0;
  }

  function showCounts(select, counts) {
    for (const option of select.options) {
      if (!option.value) continue;
      const count = counts.get(option.value) || 0;
      option.disabled = count === 0;
      option.textContent = `${option.value}（${count}）`;
    }
  }

  function openGallery() {
    if (locked) return;
    if (session) cancel();
    if (!cards.length) catLibrary.photos.forEach(addCard);
    filterCards();
    dialog.showModal();
  }
  el('open-gallery').onclick = el('more-cats').onclick = openGallery;
  style.onchange = mood.onchange = filterCards;
  reset.onclick = () => {
    style.value = mood.value = '';
    filterCards();
    style.focus();
  };
  el('close-gallery').onclick = () => dialog.close();

  const first = catLibrary.photos[0];
  setBackground(first.image, first.name, first);
})();
