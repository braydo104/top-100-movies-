const IMAGE_BASE = "https://image.tmdb.org/t/p/w342";

function $(id) {
  return document.getElementById(id);
}

function setStatus(message, tone = "info") {
  const status = $("status");
  status.classList.remove("status--error", "status--ok");
  if (tone === "error") status.classList.add("status--error");
  if (tone === "ok") status.classList.add("status--ok");
  status.textContent = message;
}

function formatDate(d) {
  return d.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

function getQueryParams() {
  const params = new URLSearchParams(window.location.search);
  return {
    token: params.get("token"),
    key: params.get("key"),
    type: params.get("type"),
    region: params.get("region"),
    list: params.get("list"),
  };
}

function loadSavedCreds() {
  const savedType = localStorage.getItem("tmdb_credType") || "v4";
  const savedValue = localStorage.getItem("tmdb_credValue") || "";
  return { type: savedType, value: savedValue };
}

function loadSavedRegion() {
  return (localStorage.getItem("tmdb_region") || "US").toUpperCase();
}

function loadSavedListType() {
  return localStorage.getItem("tmdb_listType") || "top_rated";
}

function saveCreds(type, value) {
  localStorage.setItem("tmdb_credType", type);
  localStorage.setItem("tmdb_credValue", value);
}

function saveRegion(region) {
  localStorage.setItem("tmdb_region", region);
}

function saveListType(listType) {
  localStorage.setItem("tmdb_listType", listType);
}

function clearCreds() {
  localStorage.removeItem("tmdb_credType");
  localStorage.removeItem("tmdb_credValue");
}

function clearRegion() {
  localStorage.removeItem("tmdb_region");
}

function clearListType() {
  localStorage.removeItem("tmdb_listType");
}

async function fetchMoviesPage({ credType, credValue, listType, page, region }) {
  const endpoint = listType === "now_playing" ? "now_playing" : "top_rated";
  const url = new URL(`https://api.themoviedb.org/3/movie/${endpoint}`);
  url.searchParams.set("language", "en-US");
  url.searchParams.set("page", String(page));
  if (endpoint === "now_playing") url.searchParams.set("region", region);

  const headers = {};
  headers.Accept = "application/json";

  if (credType === "v3") {
    url.searchParams.set("api_key", credValue);
  } else {
    headers.Authorization = `Bearer ${credValue}`;
  }

  const res = await fetch(url.toString(), { headers });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`TMDB request failed (${res.status}). ${text}`.trim());
  }

  return res.json();
}

function normalizeMovie(movie, rank) {
  const year = movie.release_date ? String(movie.release_date).slice(0, 4) : "";
  return {
    rank,
    id: movie.id,
    title: movie.title || movie.name || "(Untitled)",
    year,
    rating: typeof movie.vote_average === "number" ? movie.vote_average.toFixed(1) : "—",
    votes: typeof movie.vote_count === "number" ? movie.vote_count : null,
    overview: movie.overview || "No description available.",
    posterPath: movie.poster_path || null,
  };
}

function renderMovies(movies) {
  const container = $("movies");
  container.innerHTML = "";

  const fragment = document.createDocumentFragment();

  for (const m of movies) {
    const card = document.createElement("article");
    card.className = "card";
    card.dataset.title = m.title.toLowerCase();

    const poster = document.createElement("div");
    poster.className = "poster";

    if (m.posterPath) {
      const img = document.createElement("img");
      img.alt = `${m.title} poster`;
      img.loading = "lazy";
      img.src = `${IMAGE_BASE}${m.posterPath}`;
      poster.appendChild(img);
    } else {
      poster.classList.add("poster--placeholder");
      poster.textContent = "No poster";
    }

    const meta = document.createElement("div");
    meta.className = "meta";

    const top = document.createElement("div");
    top.className = "meta__top";

    const rank = document.createElement("span");
    rank.className = "rank";
    rank.textContent = `#${m.rank}`;

    const name = document.createElement("h3");
    name.className = "name";
    name.textContent = m.year ? `${m.title} (${m.year})` : m.title;

    const details = document.createElement("div");
    details.className = "details";
    const votesPart = m.votes ? ` • ${m.votes.toLocaleString()} votes` : "";
    details.textContent = `Rating: ${m.rating}${votesPart}`;

    const overview = document.createElement("p");
    overview.className = "overview";
    overview.textContent = m.overview;

    top.append(rank, name);
    meta.append(top, details, overview);

    card.append(poster, meta);
    fragment.appendChild(card);
  }

  container.appendChild(fragment);
}

function applySearchFilter() {
  const query = $("search").value.trim().toLowerCase();
  const cards = document.querySelectorAll(".card");
  for (const card of cards) {
    const title = card.dataset.title || "";
    const visible = !query || title.includes(query);
    card.style.display = visible ? "grid" : "none";
  }
}

async function loadTop100({ credType, credValue }) {
  const region = readRegionFromUI();
  const listType = readListTypeFromUI();
  const label = listType === "now_playing" ? `in theaters (${region})` : "top rated (all time)";
  setStatus(`Loading top 100 ${label}…`);

  const pages = [1, 2, 3, 4, 5];
  const results = await Promise.all(
    pages.map((page) => fetchMoviesPage({ credType, credValue, listType, page, region }))
  );

  const moviesRaw = results.flatMap((r) => (Array.isArray(r.results) ? r.results : []));
  const top100 = moviesRaw.slice(0, 100).map((m, idx) => normalizeMovie(m, idx + 1));

  renderMovies(top100);
  if (top100.length < 100) {
    setStatus(`Showing ${top100.length} movies (TMDB returned fewer than 100 for ${label}).`, "ok");
  } else {
    setStatus(`Showing ${top100.length} movies: ${label}.`, "ok");
  }
}

function readRegionFromUI() {
  const raw = $("region").value.trim().toUpperCase();
  return raw || "US";
}

function readListTypeFromUI() {
  return $("listType").value;
}

function readCredsFromUI() {
  const credType = $("credType").value;
  const credValue = $("apiKey").value.trim();
  return { credType, credValue };
}

function setCredsUI({ credType, credValue }) {
  $("credType").value = credType;
  $("apiKey").value = credValue;
}

function setRegionUI(region) {
  $("region").value = (region || "US").toUpperCase();
}

function setListTypeUI(listType) {
  $("listType").value = listType === "now_playing" ? "now_playing" : "top_rated";
}

function pickCredsFromUrlOrStorage() {
  const qp = getQueryParams();
  const saved = loadSavedCreds();

  if (qp.token) return { type: "v4", value: qp.token };
  if (qp.key) return { type: "v3", value: qp.key };

  if (qp.type === "v3" || qp.type === "v4") {
    return { type: qp.type, value: saved.value };
  }

  return saved;
}

function pickRegionFromUrlOrStorage() {
  const qp = getQueryParams();
  if (qp.region) return qp.region.trim().toUpperCase();
  return loadSavedRegion();
}

function pickListTypeFromUrlOrStorage() {
  const qp = getQueryParams();
  if (qp.list) return qp.list.trim().toLowerCase();
  return loadSavedListType();
}

function validateListType(listType) {
  if (listType !== "top_rated" && listType !== "now_playing") {
    throw new Error("Invalid list type.");
  }
}

function validateRegion(region) {
  if (!region) throw new Error("Missing region.");
  if (!/^[A-Z]{2}$/.test(region)) {
    throw new Error("Region must be a 2-letter country code (example: US, GB, CA).");
  }
}

function validateCreds({ credType, credValue }) {
  if (!credValue) {
    throw new Error("Missing TMDB credential. Paste a token/key first.");
  }
  if (credType !== "v3" && credType !== "v4") {
    throw new Error("Invalid credential type.");
  }
}

function main() {
  $("today").textContent = formatDate(new Date());

  const initial = pickCredsFromUrlOrStorage();
  const initialRegion = pickRegionFromUrlOrStorage();
  const initialListType = pickListTypeFromUrlOrStorage();
  setCredsUI({ credType: initial.type, credValue: initial.value });
  setRegionUI(initialRegion);
  setListTypeUI(initialListType);

  $("search").addEventListener("input", applySearchFilter);

  $("clearBtn").addEventListener("click", () => {
    clearCreds();
    clearRegion();
    clearListType();
    setCredsUI({ credType: "v4", credValue: "" });
    setRegionUI("US");
    setListTypeUI("top_rated");
    setStatus("Saved settings cleared.");
    $("movies").innerHTML = "";
  });

  $("loadBtn").addEventListener("click", async () => {
    try {
      const { credType, credValue } = readCredsFromUI();
      const region = readRegionFromUI();
      const listType = readListTypeFromUI();
      validateListType(listType);
      validateRegion(region);
      validateCreds({ credType, credValue });
      saveCreds(credType, credValue);
      saveRegion(region);
      saveListType(listType);
      await loadTop100({ credType, credValue });
      applySearchFilter();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatus(`${msg} (Check your credential type and try again.)`, "error");
    }
  });

  // Auto-load if creds exist
  if (initial.value) {
    setStatus("Saved credential found. Loading…");
    loadTop100({ credType: initial.type, credValue: initial.value }).catch((err) => {
      setStatus(err instanceof Error ? err.message : String(err), "error");
    });
  } else {
    setStatus("Paste a TMDB credential, pick a list, then click Load Top 100.");
  }
}

main();
