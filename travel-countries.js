const mapElement = document.getElementById('travel-map');
const filters = document.getElementById('map-filters');
const picker = document.getElementById('country-picker');
const countrySelect = document.getElementById('travel-country');
const status = document.getElementById('country-status');

if (window.L && mapElement && filters && picker && countrySelect && status) {
  mapElement.hidden = false;
  filters.hidden = false;
  picker.hidden = false;
  status.hidden = false;

  const map = L.map(mapElement, { scrollWheelZoom: false, minZoom: 1, maxZoom: 15 });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 15,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map);

  const markers = L.layerGroup().addTo(map);
  const buttons = [...filters.querySelectorAll('button[data-region]')];
  const groups = [...document.querySelectorAll('[data-group]')];
  const countries = new Map();

  for (const group of groups) {
    for (const link of group.querySelectorAll('a[data-country]')) {
      const name = link.dataset.country;
      if (!countries.has(name)) {
        countries.set(name, { region: group.dataset.group, cities: [], journal: null });
      }
      const country = countries.get(name);
      const stop = { link, position: [Number(link.dataset.lat), Number(link.dataset.lon)] };
      if (link.dataset.kind === 'city') country.cities.push(stop);
      else country.journal = stop;
    }
  }

  for (const country of countries.values()) {
    const centerStops = country.cities.length ? country.cities : [country.journal];
    country.center = L.latLngBounds(centerStops.map(stop => stop.position)).getCenter();
  }

  const icon = L.divIcon({
    className: 'travel-pin',
    iconSize: [23, 23],
    iconAnchor: [11, 11]
  });

  let region = 'all';

  function addPin(position, label, select) {
    const marker = L.marker(position, { icon, title: label, alt: label, riseOnHover: true });
    marker.bindTooltip(label, { direction: 'top', offset: [0, -12] });
    marker.on('click', select);
    markers.addLayer(marker);
  }

  function updateList(name) {
    for (const group of groups) {
      let hasStops = false;
      for (const link of group.querySelectorAll('a[data-country]')) {
        const visible = name
          ? link.dataset.country === name
          : region === 'all' || group.dataset.group === region;
        link.closest('li').hidden = !visible;
        hasStops ||= visible;
      }
      group.hidden = !hasStops;
    }
  }

  function showCountries(nextRegion) {
    region = nextRegion;
    markers.clearLayers();
    countrySelect.length = 1;
    status.textContent = 'Choose a country on the map or from the list.';
    const points = [];

    for (const [name, country] of [...countries].sort(([a], [b]) => a.localeCompare(b))) {
      if (region !== 'all' && country.region !== region) continue;
      countrySelect.add(new Option(name, name));
      addPin(country.center, name, () => showCountry(name));
      points.push(country.center);
    }

    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.region === region));
    }
    updateList('');
    map.fitBounds(points, { padding: [28, 28], maxZoom: 5, animate: false });
  }

  function showCountry(name) {
    const country = countries.get(name);
    countrySelect.value = name;
    markers.clearLayers();
    updateList(name);

    for (const { link, position } of country.cities) {
      addPin(position, link.textContent, () => window.location.assign(link.href));
    }

    if (country.cities.length > 1) {
      map.fitBounds(country.cities.map(stop => stop.position), { padding: [50, 50], maxZoom: 10 });
    } else {
      const zoom = country.cities.length ? 10 : (name === 'Liechtenstein' ? 10 : 5);
      map.setView(country.center, zoom);
    }

    if (country.cities.length) {
      const count = country.cities.length;
      status.textContent = `${name} · ${count} ${count === 1 ? 'city' : 'cities'}`;
    } else {
      status.textContent = `${name} · City entries coming soon. `;
      const journal = document.createElement('a');
      journal.href = country.journal.link.href;
      journal.textContent = 'Open the country journal';
      status.append(journal);
    }
  }

  filters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-region]');
    if (button) showCountries(button.dataset.region);
  });

  countrySelect.addEventListener('change', () => {
    if (countrySelect.value) showCountry(countrySelect.value);
    else showCountries(region);
  });

  showCountries('all');
}
