const state = {
  map: null, markers: [], stores: [], city: "", cityCenter: null,
  favorites: new Set(JSON.parse(localStorage.getItem("shoply-favorites") || "[]")),
  favoritesOnly: false
};

const $ = (id) => document.getElementById(id);
const categoryMeta = {
  "spożywcze": { icon: "🥦", color: "#3d9b70" },
  "odzież": { icon: "👕", color: "#8c78c5" },
  "drogerie": { icon: "🧴", color: "#d58b9b" },
  "elektronika": { icon: "💻", color: "#5e91c7" },
  "dom": { icon: "🏠", color: "#d59a4c" },
  "inne": { icon: "🛍️", color: "#89958d" }
};

function initMap() {
  state.map = L.map("map", { scrollWheelZoom: true }).setView([52.1, 19.4], 6);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
  }).addTo(state.map);
}

function classify(tags = {}) {
  const shop = (tags.shop || "").toLowerCase();
  if (["supermarket", "convenience", "greengrocer", "bakery", "butcher", "cheese", "deli", "seafood", "beverages"].includes(shop)) return "spożywcze";
  if (["clothes", "shoes", "fashion", "boutique", "bag", "jewelry", "watches"].includes(shop)) return "odzież";
  if (["chemist", "cosmetics", "perfumery", "hairdresser"].includes(shop)) return "drogerie";
  if (["electronics", "computer", "mobile_phone", "hifi", "radiotechnics"].includes(shop)) return "elektronika";
  if (["furniture", "hardware", "doityourself", "garden_centre", "houseware", "florist"].includes(shop)) return "dom";
  return "inne";
}

function readableAddress(tags) {
  const street = [tags["addr:street"], tags["addr:housenumber"]].filter(Boolean).join(" ");
  return [street, tags["addr:suburb"], tags["addr:city"]].filter(Boolean).join(", ") || "Adres niepodany w OpenStreetMap";
}

async function geocodeCity(city) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({ q: city, format: "jsonv2", limit: "1", addressdetails: "1" });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Nie udało się znaleźć miasta. Spróbuj ponownie.");
  const results = await response.json();
  if (!results.length) throw new Error("Nie znaleziono miasta. Sprawdź pisownię.");
  return results[0];
}

async function loadStores(city) {
  setStatus("Szukamy sklepów w mieście…");
  const place = await geocodeCity(city);
  const bounds = place.boundingbox.map(Number);
  const south = bounds[0], north = bounds[1], west = bounds[2], east = bounds[3];
  state.city = place.display_name.split(",")[0];
  state.cityCenter = [Number(place.lat), Number(place.lon)];
  $("city-label").textContent = state.city;
  state.map.fitBounds([[south, west], [north, east]], { padding: [20, 20] });

  const query = `[out:json][timeout:35];(node["shop"](${south},${west},${north},${east});way["shop"](${south},${west},${north},${east});relation["shop"](${south},${west},${north},${east}););out center tags;`;
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter"
  ];
  let data;
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint, { method: "POST", body: query });
      if (!response.ok) continue;
      data = await response.json();
      break;
    } catch (e) { /* spróbuj kolejny publiczny endpoint */ }
  }
  if (!data) throw new Error("Źródło danych jest chwilowo niedostępne. Spróbuj za moment.");
  const unique = new Map();
  for (const item of data.elements || []) {
    const lat = item.lat ?? item.center?.lat, lon = item.lon ?? item.center?.lon;
    if (lat == null || lon == null || !item.tags?.name) continue;
    const id = `${item.type}/${item.id}`;
    unique.set(id, {
      id, name: item.tags.name, category: classify(item.tags),
      address: readableAddress(item.tags), lat: Number(lat), lon: Number(lon),
      brand: item.tags.brand || ""
    });
  }
  state.stores = [...unique.values()];
  render();
  setStatus(state.stores.length
    ? `Załadowano ${state.stores.length} punktów. Możesz użyć wyszukiwarki i filtrów.`
    : "Nie znaleźliśmy nazwanych sklepów w tym obszarze. Spróbuj większego miasta.");
}

function filteredStores() {
  const term = $("search-input").value.trim().toLocaleLowerCase("pl");
  const category = $("category-filter").value;
  return state.stores.filter(store => {
    const matchesText = !term || `${store.name} ${store.address} ${store.brand}`.toLocaleLowerCase("pl").includes(term);
    const matchesCategory = category === "all" || store.category === category;
    const matchesFavorites = !state.favoritesOnly || state.favorites.has(store.id);
    return matchesText && matchesCategory && matchesFavorites;
  });
}

function clearMarkers() {
  state.markers.forEach(marker => marker.remove());
  state.markers = [];
}

function render() {
  const stores = filteredStores();
  clearMarkers();
  const list = $("store-list");
  list.innerHTML = "";
  $("results-count").textContent = stores.length;
  $("stat-total").textContent = stores.length;
  $("stat-food").textContent = stores.filter(s => s.category === "spożywcze").length;
  $("stat-clothes").textContent = stores.filter(s => s.category === "odzież").length;
  $("stat-favorites").textContent = state.favorites.size;

  if (!stores.length) {
    list.innerHTML = '<div class="empty-state">Brak wyników. Zmień wyszukiwanie lub filtry.</div>';
    return;
  }
  const bounds = [];
  stores.forEach(store => {
    const meta = categoryMeta[store.category] || categoryMeta.inne;
    const marker = L.circleMarker([store.lat, store.lon], {
      radius: 7, color: "#fff", weight: 2, fillColor: meta.color, fillOpacity: .95
    }).addTo(state.map);
    marker.bindPopup(`<div class="popup-title">${escapeHTML(store.name)}</div><div class="popup-sub">${escapeHTML(store.category)} · ${escapeHTML(store.address)}</div>`);
    marker.on("click", () => highlightStore(store.id));
    state.markers.push(marker);
    bounds.push([store.lat, store.lon]);

    const item = document.createElement("article");
    item.className = "store-item";
    item.innerHTML = `<div class="store-icon">${meta.icon}</div><div class="store-info"><strong>${escapeHTML(store.name)}</strong><small>${escapeHTML(store.category)} · ${escapeHTML(store.address)}</small></div><button class="favorite-btn ${state.favorites.has(store.id) ? "active" : ""}" aria-label="Dodaj do ulubionych" title="Ulubione">${state.favorites.has(store.id) ? "♥" : "♡"}</button>`;
    item.addEventListener("click", () => {
      state.map.setView([store.lat, store.lon], 17);
      marker.openPopup();
    });
    item.querySelector("button").addEventListener("click", event => {
      event.stopPropagation();
      toggleFavorite(store.id);
    });
    list.appendChild(item);
  });
  if (bounds.length && !state.cityCenter) state.map.fitBounds(bounds, { padding: [25, 25], maxZoom: 15 });
}

function highlightStore(id) {
  const item = [...document.querySelectorAll(".store-item")].find(el => el.querySelector("strong")?.textContent && state.stores.find(s => s.id === id)?.name === el.querySelector("strong").textContent);
  if (item) item.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function toggleFavorite(id) {
  if (state.favorites.has(id)) state.favorites.delete(id);
  else state.favorites.add(id);
  localStorage.setItem("shoply-favorites", JSON.stringify([...state.favorites]));
  render();
}

function setStatus(message) { $("status-message").textContent = message; }
function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

async function searchCity(event) {
  event?.preventDefault();
  const city = $("city-input").value.trim();
  if (!city) return;
  $("city-label").textContent = "Ładowanie…";
  try {
    await loadStores(city);
  } catch (error) {
    setStatus(error.message || "Wystąpił błąd podczas pobierania danych.");
    $("city-label").textContent = "Nie udało się załadować";
  }
}

function setupEvents() {
  $("city-form").addEventListener("submit", searchCity);
  $("search-input").addEventListener("input", render);
  $("category-filter").addEventListener("change", render);
  $("favorites-toggle").addEventListener("click", () => {
    state.favoritesOnly = !state.favoritesOnly;
    $("favorites-toggle").setAttribute("aria-pressed", String(state.favoritesOnly));
    $("favorites-toggle").textContent = state.favoritesOnly ? "♥ Pokaż wszystkie" : "♡ Ulubione";
    render();
  });
  $("refresh-button").addEventListener("click", () => state.city ? loadStores(state.city) : setStatus("Najpierw wpisz miasto."));
}

initMap();
setupEvents();
// Pierwsze uruchomienie: automatycznie załaduj dane dla miasta startowego.
searchCity();
