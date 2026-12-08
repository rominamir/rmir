const journal = document.querySelector('[data-journal]');
const assetDirectory = new URL(journal.dataset.journal, document.baseURI);

function getPhotoPath(filename) {
  if (typeof filename !== 'string' || !/^[\w.-]+\.(avif|gif|jpe?g|png|webp)$/i.test(filename)) return null;
  return new URL(filename, assetDirectory);
}

function makePhoto(photo) {
  const path = getPhotoPath(photo?.file);
  if (!path) return null;
  const image = document.createElement('img');
  image.src = path.href;
  image.alt = String(photo.alt || '');
  return image;
}

fetch(new URL('journal.json', assetDirectory))
  .then(response => response.ok ? response.json() : null)
  .then(data => {
    if (!data) return;
    const cover = makePhoto(data.cover);
    if (cover) journal.querySelector('.journal-cover').prepend(cover);

    if (Array.isArray(data.stories)) {
      const articles = data.stories.filter(story => typeof story?.text === 'string' && story.text.trim()).map(story => {
        const article = document.createElement('article');
        const heading = document.createElement('h3');
        heading.textContent = story.title || 'Travel notes';
        article.append(heading);
        if (story.date) {
          const date = document.createElement('p');
          date.className = 'label';
          date.textContent = story.date;
          article.append(date);
        }
        for (const section of story.text.trim().split(/\n\s*\n/)) {
          const p = document.createElement('p');
          p.textContent = section;
          article.append(p);
        }
        return article;
      });
      if (articles.length) journal.querySelector('.journal-stories').replaceChildren(...articles);
    }

    if (Array.isArray(data.photos)) {
      const figures = data.photos.flatMap(photo => {
        const image = makePhoto(photo);
        if (!image) return [];
        image.loading = 'lazy';
        const figure = document.createElement('figure');
        figure.append(image);
        if (photo.caption) {
          const caption = document.createElement('figcaption');
          caption.textContent = photo.caption;
          figure.append(caption);
        }
        return figure;
      });
      if (figures.length) journal.querySelector('.journal-gallery').replaceChildren(...figures);
    }
  })
  .catch(() => {});
