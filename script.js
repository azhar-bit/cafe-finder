let map = L.map('map').setView([20.5937, 78.9629], 5);
let routingControl;

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let userLocation = null;
map.locate({ setView: true, maxZoom: 13 });

map.on('locationfound', (e) => {
  userLocation = e.latlng;
  L.marker(userLocation).addTo(map).bindPopup("📍 You are here").openPopup();
});

map.on('locationerror', () => {
  alert("Could not access your location. You can still search manually!");
});

document.getElementById('searchBtn').addEventListener('click', async () => {
  const query = document.getElementById('locationInput').value.trim();
  if (!query) return alert("Please enter a city or area name!");

  const geoRes = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
  const geoData = await geoRes.json();
  if (!geoData.length) return alert("Location not found! Try another city.");

  const { lat, lon } = geoData[0];
  map.setView([lat, lon], 14);

  const overpassUrl = `https://overpass-api.de/api/interpreter?data=[out:json];node(around:1500,${lat},${lon})[amenity=cafe];out;`;
  const cafeRes = await fetch(overpassUrl);
  const cafeData = await cafeRes.json();

  map.eachLayer((layer) => {
    if (layer instanceof L.Marker && layer.getPopup()?.getContent() !== "📍 You are here") {
      map.removeLayer(layer);
    }
  });

  if (routingControl) {
    map.removeControl(routingControl);
    routingControl = null;
  }

  if (!cafeData.elements.length) {
    alert("No cafés found nearby!");
    return;
  }

  cafeData.elements.forEach(cafe => {
    if (cafe.lat && cafe.lon) {
      const name = cafe.tags.name || "Unnamed Café";
      const address = cafe.tags['addr:street'] || "No address available";

      const marker = L.marker([cafe.lat, cafe.lon]).addTo(map);
      marker.bindPopup(`
        <b>${name}</b><br>
        ${address}<br>
        <button onclick="getDirections(${cafe.lat}, ${cafe.lon})">Get Directions</button>
      `);
    }
  });
});

function getDirections(destLat, destLon) {
  if (!userLocation) {
    alert("User location not found. Allow location access and refresh the page.");
    return;
  }

  if (routingControl) map.removeControl(routingControl);

  routingControl = L.Routing.control({
    waypoints: [
      L.latLng(userLocation.lat, userLocation.lng),
      L.latLng(destLat, destLon)
    ],
    routeWhileDragging: false,
    showAlternatives: false,
    lineOptions: { styles: [{ color: '#8c5c45', opacity: 0.8, weight: 6 }] },
    createMarker: () => null
  }).addTo(map);
}
