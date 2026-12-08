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
