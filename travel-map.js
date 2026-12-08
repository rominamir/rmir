const mapElement = document.getElementById('travel-map');
const filters = document.getElementById('map-filters');

if (window.L && mapElement && filters) {
  mapElement.hidden = false;
  filters.hidden = false;

  const map = L.map(mapElement, { scrollWheelZoom: false, minZoom: 1, maxZoom: 15 });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 15,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
  }).addTo(map);

  const markerLayer = L.layerGroup().addTo(map);
  const groups = [...document.querySelectorAll('[data-group]')];
  const buttons = [...filters.querySelectorAll('button')];

  function showRegion(region) {
    markerLayer.clearLayers();
    const points = [];

    for (const group of groups) {
      group.hidden = region !== 'all' && group.dataset.group !== region;
      if (group.hidden) continue;

      for (const link of group.querySelectorAll('a[data-lat]')) {
        const position = [Number(link.dataset.lat), Number(link.dataset.lon)];
        const name = link.textContent;
        const icon = L.divIcon({
          className: 'travel-pin',
          iconSize: [23, 23],
          iconAnchor: [11, 11]
        });
        const marker = L.marker(position, { icon, title: name, alt: name, riseOnHover: true });
        marker.bindTooltip(name, { direction: 'top', offset: [0, -12] });
        marker.on('click', () => window.location.assign(link.href));
        marker.addTo(markerLayer);
        points.push(position);
      }
    }

    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.region === region));
    }

    map.fitBounds(points, { padding: [24, 24], maxZoom: 5, animate: false });
  }

  filters.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-region]');
    if (button) showRegion(button.dataset.region);
  });

  showRegion('all');
}
