# Two Sides — Romina Mir

Open `index.html` to preview. The site uses plain HTML and CSS and works from a GitHub Pages project subdirectory.

- Edit `research.html` for your professional profiles, publications, and robotics projects.
- Edit `creative.html` for the Creative Life landing page. Edit `travel.html`, `music.html`, `cooking.html`, and `painting.html` for the individual tracks.
- For each city, copy `travel/example-city/` to a new folder under `travel/`. Update its page title, city details, and photo captions. Add a link to the new folder's `index.html` in the destination list in `travel.html`.
- Put photos in `photos/`. Replace a placeholder figure with an image such as `<img class="photo" src="photos/studio.jpg" alt="A description of the photo">`. Use `../../photos/` from a city page.

For GitHub Pages, commit the contents of this folder at the repository root. Enable Pages in repository settings and select the root of the publishing branch.

## Travel map and journals

The new travel pages use the `travel-PLACE.html` naming pattern. Edit a page to add visit dates, stories, and photos. The earlier example remains available as a template. The destination list in `travel.html` drives the map. To add a destination, copy a journal page and add a link to the appropriate regional list in `travel.html` with its latitude and longitude in the existing `data-lat` and `data-lon` attributes. The map uses Leaflet and OpenStreetMap. The destination list works on its own if the map library is unavailable.

The Writing section lives in `research.html`. Keep each adapted post's original publication date and its direct LinkedIn link.

## Upload a city's photos and stories

Each city page reads its own folder. For Paris, use `photos/paris/`. The city page filename gives you the folder name: `travel-rio-de-janeiro.html` uses `photos/rio-de-janeiro/`.

1. In GitHub, open **Add file → Create new file**. Type `photos/paris/journal.json` as the filename to create the folder and file together.
2. Paste the template below and replace the example story, date, and captions. Use JSON double quotes and put blank lines inside a story as `\n\n`.
3. Open the new city folder on GitHub and choose **Add file → Upload files**. Upload the images using the exact filenames in the JSON. Photo and story arrays can contain any number of entries.

```json
{
  "cover": { "file": "cover.jpg", "alt": "Describe your cover photo" },
  "stories": [
    { "title": "A morning in Paris", "date": "May 2025", "text": "Write your travel story here." }
  ],
  "photos": [
    { "file": "seine.jpg", "alt": "Describe the image", "caption": "A walk along the Seine" }
  ]
}
```

Changes on the public GitHub repository are visible to visitors when GitHub Pages deploys. If you prefer to share the files in chat first, attach your images and notes together and label them by city and visit.
