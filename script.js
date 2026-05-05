
const places = [
  { name: "Charminar", lat: 17.3616, lng: 78.4747, category: "tourist" },
  { name: "General Bazar", lat: 17.4399, lng: 78.4983, category: "shopping" },
  { name: "Chilkur Temple", lat: 17.3587, lng: 78.2988, category: "temple" },
  { name: "Tank Bund", lat: 17.4239, lng: 78.4738, category: "tourist" },
  { name: "NTR Garden", lat: 17.4126, lng: 78.4682, category: "park" },
  { name: "Salar Jung Museum", lat: 17.3713, lng: 78.4804, category: "tourist" },
  { name: "Golconda Fort", lat: 17.3833, lng: 78.4011, category: "tourist" },
  { name: "Hussain Sagar", lat: 17.4239, lng: 78.4738, category: "tourist" },
  { name: "Birla Mandir", lat: 17.4062, lng: 78.4691, category: "temple" },
  { name: "Ramoji Film City", lat: 17.2543, lng: 78.6808, category: "tourist" }
];

let map, currentMarker, destinationMarker, routingControl;
let currentLocation = null;
let selectedDestination = null;
let travelMode = "car";

function loadMap() {
  map = L.map("map").setView([17.385, 78.4867], 12);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png").addTo(map);
  renderDestinations(places);
}

function getCurrentLocation() {
  document.getElementById("locationLoader").classList.remove("d-none");

  navigator.geolocation.getCurrentPosition(
    (position) => {
      currentLocation = [position.coords.latitude, position.coords.longitude];
      if (currentMarker) map.removeLayer(currentMarker);
      currentMarker = L.marker(currentLocation).addTo(map).bindPopup("You are here");
      map.setView(currentLocation, 14);
      document.getElementById("locationLoader").classList.add("d-none");
    },
    () => {
      alert("Location permission denied.");
      document.getElementById("locationLoader").classList.add("d-none");
    }
  );
}

function renderDestinations(data) {
  const container = document.getElementById("destinationList");
  container.innerHTML = "";

  data.forEach(place => {
    const btn = document.createElement("button");
    btn.className = "btn btn-outline-primary w-100 mb-2 destination-btn";
    btn.innerHTML = `${place.name} ❤️`;
    btn.onclick = () => selectDestination(place);
    container.appendChild(btn);
  });
}

function selectDestination(place) {
  if (!currentLocation) return alert("Get your location first.");
  selectedDestination = place;

  if (destinationMarker) map.removeLayer(destinationMarker);
  destinationMarker = L.marker([place.lat, place.lng]).addTo(map).bindPopup(place.name);

  calculateRoute();
  saveRecentSearch(place.name);
  fetchWeather(place.lat, place.lng);
  showNearbySuggestions(place.name);
}

function calculateRoute() {
  if (routingControl) map.removeControl(routingControl);

  routingControl = L.Routing.control({
    waypoints: [
      L.latLng(currentLocation[0], currentLocation[1]),
      L.latLng(selectedDestination.lat, selectedDestination.lng)
    ],
    routeWhileDragging: false
  }).addTo(map);

  routingControl.on("routesfound", function(e) {
    const route = e.routes[0];
    const distance = (route.summary.totalDistance / 1000).toFixed(2);
    const time = Math.round(route.summary.totalTime / 60);
    const arrival = new Date(Date.now() + route.summary.totalTime * 1000).toLocaleTimeString();

    document.getElementById("routeInfo").innerHTML = `
      From: Current Location <br>
      To: ${selectedDestination.name} <br>
      Mode: ${travelMode} <br>
      Distance: ${distance} KM <br>
      ETA: ${time} mins <br>
      Arrival: ${arrival}
    `;

    saveRouteHistory(selectedDestination.name, distance, time);
  });
}

function changeTravelMode(mode) {
  travelMode = mode;
  document.querySelectorAll(".mode-btn").forEach(btn => btn.classList.remove("active"));
  document.querySelector(`[data-mode='${mode}']`).classList.add("active");
  if (selectedDestination) calculateRoute();
}

function resetRoute() {
  if (routingControl) map.removeControl(routingControl);
  if (destinationMarker) map.removeLayer(destinationMarker);
  document.getElementById("routeInfo").innerText = "No route selected.";
}

function searchDestination(query) {
  const filtered = places.filter(p => p.name.toLowerCase().includes(query.toLowerCase()));
  renderDestinations(filtered);
}

function saveFavorites(place) {
  let favs = JSON.parse(localStorage.getItem("favorites")) || [];
  if (!favs.includes(place)) favs.push(place);
  localStorage.setItem("favorites", JSON.stringify(favs));
}

function saveRecentSearch(place) {
  let recents = JSON.parse(localStorage.getItem("recent")) || [];
  recents.unshift(place);
  localStorage.setItem("recent", JSON.stringify(recents.slice(0, 5)));
  loadRecentSearches();
}

function loadRecentSearches() {
  const recents = JSON.parse(localStorage.getItem("recent")) || [];
  document.getElementById("recentList").innerHTML = recents.map(r => `<span class='badge bg-secondary m-1'>${r}</span>`).join("");
}

function saveRouteHistory(place, distance, time) {
  let history = JSON.parse(localStorage.getItem("history")) || [];
  history.unshift({ place, distance, time });
  localStorage.setItem("history", JSON.stringify(history.slice(0, 10)));
  loadRouteHistory();
}

function loadRouteHistory() {
  const history = JSON.parse(localStorage.getItem("history")) || [];
  document.getElementById("historyList").innerHTML = history.map(h => `
    <div class='card p-2 mb-2'>${h.place} - ${h.distance}km - ${h.time} mins</div>
  `).join("");
}

function shareRoute() {
  if (!selectedDestination) return;
  const link = `https://www.google.com/maps/dir/?api=1&destination=${selectedDestination.lat},${selectedDestination.lng}`;
  navigator.clipboard.writeText(link);
  alert("Route link copied!");
}

function fetchWeather(lat, lng) {
  fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`)
    .then(res => res.json())
    .then(data => {
      document.getElementById("weatherInfo").innerHTML = `
        <strong>Weather:</strong> ${data.current_weather.temperature}°C
      `;
    });
}

function showNearbySuggestions(placeName) {
  const suggestions = {
    Charminar: ["Mecca Masjid", "Laad Bazaar"]
  };

  document.getElementById("nearbySuggestions").innerHTML =
    `<strong>Nearby:</strong> ${(suggestions[placeName] || []).join(", ")}`;
}

function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

document.addEventListener("DOMContentLoaded", () => {
  loadMap();
  loadRecentSearches();
  loadRouteHistory();

  document.getElementById("getLocationBtn").addEventListener("click", getCurrentLocation);
  document.getElementById("resetBtn").addEventListener("click", resetRoute);
  document.getElementById("shareBtn").addEventListener("click", shareRoute);

  document.getElementById("searchInput").addEventListener(
    "input",
    debounce((e) => searchDestination(e.target.value), 300)
  );

  document.querySelectorAll(".mode-btn").forEach(btn => {
    btn.addEventListener("click", () => changeTravelMode(btn.dataset.mode));
  });

  document.getElementById("darkModeToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark-mode");
    localStorage.setItem("darkMode", document.body.classList.contains("dark-mode"));
  });

  if (localStorage.getItem("darkMode") === "true") {
    document.body.classList.add("dark-mode");
  }
});