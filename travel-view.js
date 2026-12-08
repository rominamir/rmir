const mapElement = document.getElementById('travel-map');
const filters = document.getElementById('map-filters');
const picker = document.getElementById('country-picker');
const countrySelect = document.getElementById('travel-country');
const status = document.getElementById('country-status');
const travel = document.getElementById('travel');
const selection = document.getElementById('atlas-selection');
const selectedName = document.getElementById('atlas-country-name');
const worldButton = document.getElementById('atlas-world');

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
      if (link.dataset.kind === 'country') country.journal = stop;
      else country.cities.push(stop);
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
  let selectedZoom = null;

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
    selectedZoom = null;
    travel.removeAttribute('data-country-selected');
    selection.hidden = true;
    filters.hidden = false;
    region = nextRegion;
    markers.clearLayers();
    countrySelect.length = 1;
    status.textContent = '';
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
    selectedZoom = null;
    travel.setAttribute('data-country-selected', '');
    filters.hidden = true;
    selectedName.textContent = name;
    selection.hidden = false;
    countrySelect.value = name;
    markers.clearLayers();
    updateList(name);

    for (const { link, position } of country.cities) {
      addPin(position, link.textContent, () => window.location.assign(link.href));
    }

    if (country.cities.length > 1) {
      map.fitBounds(country.cities.map(stop => stop.position), { padding: [60, 60], maxZoom: 10, animate: false });
    } else {
      const zoom = country.cities.length ? 10 : (name === 'Liechtenstein' ? 10 : 5);
      map.setView(country.center, zoom, { animate: false });
    }

    selectedZoom = map.getZoom();

    if (country.cities.length) {
      const count = country.cities.length;
      const hasRegionalStops = country.cities.some(stop => stop.link.dataset.kind === 'region');
      const label = hasRegionalStops ? 'stops' : (count === 1 ? 'city' : 'cities');
      status.textContent = `${name} · ${count} ${label}`;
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

  worldButton.addEventListener('click', () => {
    showCountries('all');
    countrySelect.focus();
  });

  map.on('zoomend', () => {
    if (selectedZoom === null) return;
    const zoom = map.getZoom();
    if (zoom < selectedZoom) showCountries('all');
    else selectedZoom = zoom;
  });

  showCountries('all');
}
