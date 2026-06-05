let allCharacters = [];
let editingId = null;
let activeChatCharacterId = null;
let chatHistory = [];
let activeAffiliation = null;
let activeSeason = null;
let showFavoritesOnly = false;
let favorites = new Set(JSON.parse(localStorage.getItem("mando-favorites") || "[]"));

function saveFavorites() {
  localStorage.setItem("mando-favorites", JSON.stringify([...favorites]));
}

function toggleFavorite(id, e) {
  e.stopPropagation();
  if (favorites.has(id)) {
    favorites.delete(id);
  } else {
    favorites.add(id);
    showToast("⭐ Added to favorites!");
  }
  saveFavorites();
  applyFilters();
}

function renderSkeletons() {
  const grid = document.getElementById("characterGrid");
  grid.innerHTML = Array(6).fill(`
    <div class="bg-gray-900 border border-gray-700 rounded-xl p-5 animate-pulse">
      <div class="w-full h-48 bg-gray-800 rounded-lg mb-4"></div>
      <div class="h-5 bg-gray-700 rounded w-2/3 mb-3"></div>
      <div class="h-3 bg-gray-800 rounded w-full mb-2"></div>
      <div class="h-3 bg-gray-800 rounded w-4/5"></div>
    </div>`).join("");
}

async function fetchCharacters() {
  renderSkeletons();
  const res = await fetch("http://localhost:3000/api/characters");
  allCharacters = await res.json();
  buildAffiliationPills();
  applyFilters();
}

async function openModal(id) {
  // Use the cached list for an instant open, then refresh from the
  // single-character endpoint in case the data changed.
  let c = allCharacters.find((c) => c.id === id);
  if (c) populateModal(c);

  const modal = document.getElementById("detailModal");
  modal.classList.remove("hidden");

  try {
    const res = await fetch(`http://localhost:3000/api/characters/${id}`);
    if (res.ok) populateModal(await res.json());
  } catch (e) {
    // If the fetch fails we still show the cached data already rendered.
  }
}

function populateModal(c) {
  const img = document.getElementById("modalImage");
  if (c.image_url) {
    img.src = c.image_url;
    img.style.display = "";
  } else {
    img.style.display = "none";
  }
  document.getElementById("modalName").textContent = c.name;
  document.getElementById("modalAffiliation").textContent =
    c.affiliation || "No affiliation";
  document.getElementById("modalSpecies").textContent =
    c.species || "Unknown";
  document.getElementById("modalHomeworld").textContent =
    c.homeworld || "Unknown";
  document.getElementById("modalDescription").textContent =
    c.description || "No description available.";
  document.getElementById("chatCharName").textContent = c.name;

  // Season badges
  const seasonsList = c.seasons ? c.seasons.split(",").filter(Boolean) : [];
  const seasonColors = { "1": "bg-blue-900 text-blue-300 border-blue-700", "2": "bg-purple-900 text-purple-300 border-purple-700", "3": "bg-yellow-900 text-yellow-300 border-yellow-700" };
  document.getElementById("modalSeasons").innerHTML = seasonsList.length
    ? seasonsList.map(s => `<span class="text-xs font-bold px-2 py-1 rounded-full border ${seasonColors[s] || 'bg-gray-800 text-gray-400 border-gray-600'}">Season ${s}</span>`).join("")
    : "";

  // Threat level bar
  const level = c.threat_level ?? 5;
  const pct = (level / 10) * 100;
  const color = level >= 9 ? "#ef4444" : level >= 7 ? "#f97316" : level >= 5 ? "#facc15" : "#34d399";
  document.getElementById("modalThreatValue").textContent = `${level} / 10`;
  document.getElementById("modalThreatBar").style.width = `${pct}%`;
  document.getElementById("modalThreatBar").style.backgroundColor = color;

  // Reset chat when switching characters
  if (activeChatCharacterId !== c.id) {
    activeChatCharacterId = c.id;
    chatHistory = [];
    document.getElementById("chatMessages").innerHTML = "";
    document.getElementById("chatPanel").classList.add("hidden");
  }
}

function toggleChat() {
  document.getElementById("chatPanel").classList.toggle("hidden");
}

async function sendChat() {
  const input = document.getElementById("chatInput");
  const message = input.value.trim();
  if (!message) return;
  input.value = "";

  appendChatMessage("You", message, "user");
  const typingEl = appendChatMessage(
    activeChatCharacterId ? allCharacters.find(c => c.id === activeChatCharacterId)?.name : "...",
    "...",
    "char"
  );

  chatHistory.push({ role: "user", content: message });

  try {
    const res = await fetch("http://localhost:3000/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ characterId: activeChatCharacterId, message, history: chatHistory.slice(-10) }),
    });
    const { reply, error } = await res.json();
    typingEl.textContent = reply || error || "No response.";
    if (reply) chatHistory.push({ role: "assistant", content: reply });
  } catch {
    typingEl.textContent = "Connection error.";
  }
}

function appendChatMessage(name, text, type) {
  const box = document.getElementById("chatMessages");
  const el = document.createElement("div");
  el.className = type === "user"
    ? "self-end bg-yellow-500 text-black rounded-lg px-3 py-1 max-w-[80%]"
    : "self-start bg-gray-800 text-gray-200 rounded-lg px-3 py-1 max-w-[80%]";
  el.textContent = text;
  box.appendChild(el);
  box.scrollTop = box.scrollHeight;
  return el;
}

function closeModal() {
  document.getElementById("detailModal").classList.add("hidden");
}

function closeModalOnBackdrop(event) {
  // Only close when the click lands on the backdrop itself, not the card.
  if (event.target === event.currentTarget) closeModal();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeModal(); cancelDelete(); }
});

function renderCards(characters) {
  const grid = document.getElementById("characterGrid");
  grid.innerHTML = "";

  if (characters.length === 0) {
    grid.innerHTML =
      '<p class="text-gray-400 col-span-3 text-center">No characters found.</p>';
    return;
  }

  characters.forEach((c) => {
    const image = c.image_url
      ? `<img src="${c.image_url}" alt="${c.name}" class="w-full h-48 object-cover object-top rounded-lg mb-4" onerror="this.style.display='none'">`
      : `<div class="w-full h-48 bg-gray-800 rounded-lg mb-4 flex items-center justify-center text-gray-600 text-4xl">⚔️</div>`;

    const level = c.threat_level ?? 5;
    const pct = (level / 10) * 100;
    const barColor = level >= 9 ? "#ef4444" : level >= 7 ? "#f97316" : level >= 5 ? "#facc15" : "#34d399";
    const cardSeasons = c.seasons ? c.seasons.split(",").filter(Boolean) : [];
    const seasonBadges = cardSeasons.map(s => `<span class="text-xs px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700">S${s}</span>`).join("");

    const isFav = favorites.has(c.id);
    grid.innerHTML += `
      <div onclick="openModal(${c.id})" class="bg-gray-900 border ${isFav ? 'border-yellow-500' : 'border-gray-700'} rounded-xl p-5 hover:border-yellow-500 transition cursor-pointer relative">
        ${isFav ? '<div class="absolute top-3 left-3 text-yellow-400 text-lg leading-none">⭐</div>' : ''}
        ${image}
        <div class="flex justify-between items-start">
          <h2 class="text-xl font-bold text-yellow-400">${c.name}</h2>
          <div class="flex gap-2">
            <button onclick="toggleFavorite(${c.id}, event)" class="text-sm transition ${isFav ? 'text-yellow-400' : 'text-gray-600 hover:text-yellow-400'}" title="${isFav ? 'Remove from favorites' : 'Add to favorites'}">★</button>
            <button onclick="event.stopPropagation(); openEdit(${c.id})" class="text-gray-400 hover:text-yellow-400 text-sm transition">✏️</button>
            <button onclick="event.stopPropagation(); deleteCharacter(${c.id})" class="text-gray-400 hover:text-red-400 text-sm transition">✕</button>
          </div>
        </div>
        <p class="text-gray-400 text-sm mt-1">${c.species || "Unknown species"} · ${c.homeworld || "Unknown homeworld"}</p>
        <div class="flex items-center gap-2 mt-2 flex-wrap">
          <span class="bg-gray-800 text-yellow-300 text-xs px-2 py-1 rounded-full">${c.affiliation || "No affiliation"}</span>
          ${seasonBadges}
        </div>
        <p class="text-gray-300 text-sm mt-3 mb-3">${c.description || ""}</p>
        <div class="flex items-center gap-2 mt-auto">
          <div class="flex-1 bg-gray-800 rounded-full h-1.5">
            <div style="width:${pct}%;background:${barColor}" class="h-1.5 rounded-full"></div>
          </div>
          <span class="text-xs font-bold" style="color:${barColor}">⚡ ${level}</span>
        </div>
      </div>
    `;
  });
}

function openEdit(id) {
  const c = allCharacters.find((c) => c.id === id);
  if (!c) return;
  editingId = id;
  document.getElementById("fname").value = c.name;
  document.getElementById("fspecies").value = c.species || "";
  document.getElementById("fhomeworld").value = c.homeworld || "";
  document.getElementById("faffiliation").value = c.affiliation || "";
  document.getElementById("fdescription").value = c.description || "";
  const t = c.threat_level ?? 5;
  document.getElementById("fthreat").value = t;
  document.getElementById("threatDisplay").textContent = t;
  const cs = c.seasons ? c.seasons.split(",") : [];
  document.getElementById("fseason1").checked = cs.includes("1");
  document.getElementById("fseason2").checked = cs.includes("2");
  document.getElementById("fseason3").checked = cs.includes("3");
  document.getElementById("formTitle").textContent = "Edit Character";
  document.getElementById("saveBtn").textContent = "Update Character";
  document.getElementById("addForm").classList.remove("hidden");
}

function toggleForm() {
  editingId = null;
  document.getElementById("fname").value = "";
  document.getElementById("fspecies").value = "";
  document.getElementById("fhomeworld").value = "";
  document.getElementById("faffiliation").value = "";
  document.getElementById("fdescription").value = "";
  document.getElementById("fthreat").value = 5;
  document.getElementById("threatDisplay").textContent = 5;
  document.getElementById("fseason1").checked = false;
  document.getElementById("fseason2").checked = false;
  document.getElementById("fseason3").checked = false;
  document.getElementById("formTitle").textContent = "Add New Character";
  document.getElementById("saveBtn").textContent = "Save Character";
  document.getElementById("addForm").classList.toggle("hidden");
}

async function addCharacter() {
  const body = {
    name: document.getElementById("fname").value,
    species: document.getElementById("fspecies").value,
    homeworld: document.getElementById("fhomeworld").value,
    affiliation: document.getElementById("faffiliation").value,
    description: document.getElementById("fdescription").value,
    threat_level: parseInt(document.getElementById("fthreat").value),
    seasons: [1, 2, 3].filter(n => document.getElementById(`fseason${n}`).checked),
  };

  if (!body.name) return alert("Name is required!");

  if (editingId) {
    await fetch(`http://localhost:3000/api/characters/${editingId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } else {
    await fetch("http://localhost:3000/api/characters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  toggleForm();
  fetchCharacters();
}

let pendingDeleteId = null;

function deleteCharacter(id) {
  const c = allCharacters.find((c) => c.id === id);
  if (!c) return;
  pendingDeleteId = id;
  document.getElementById("deleteCharName").textContent = c.name;
  document.getElementById("deleteModal").classList.remove("hidden");
}

function cancelDelete() {
  pendingDeleteId = null;
  document.getElementById("deleteModal").classList.add("hidden");
}

async function confirmDelete() {
  if (!pendingDeleteId) return;
  document.getElementById("deleteModal").classList.add("hidden");
  await fetch(`http://localhost:3000/api/characters/${pendingDeleteId}`, {
    method: "DELETE",
  });
  pendingDeleteId = null;
}

// ── Export ────────────────────────────────────────────────────────────────────

let lastFilteredChars = [];

function exportJSON() {
  if (!lastFilteredChars.length) return showToast("Nothing to export!");
  const data = JSON.stringify(lastFilteredChars, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mandalorian-characters-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast(`Exported ${lastFilteredChars.length} character${lastFilteredChars.length !== 1 ? "s" : ""}!`);
}

function printCards() {
  if (!lastFilteredChars.length) return showToast("Nothing to print!");

  const seasonColors = { "1": "#3b82f6", "2": "#a78bfa", "3": "#facc15" };
  const threatColor = (l) => l >= 9 ? "#ef4444" : l >= 7 ? "#f97316" : l >= 5 ? "#facc15" : "#34d399";

  const cards = lastFilteredChars.map(c => {
    const level = c.threat_level ?? 5;
    const pct = (level / 10) * 100;
    const color = threatColor(level);
    const seasons = c.seasons ? c.seasons.split(",").filter(Boolean) : [];
    const seasonBadges = seasons.map(s =>
      `<span style="background:#1f2937;color:${seasonColors[s] || '#9ca3af'};border:1px solid;padding:2px 6px;border-radius:999px;font-size:10px;font-weight:700;">S${s}</span>`
    ).join(" ");

    const imgSrc = c.image_url
      ? (c.image_url.startsWith("/") ? `http://localhost:3000${c.image_url}` : c.image_url)
      : "";

    return `
      <div style="background:#111827;border:1px solid #374151;border-radius:12px;overflow:hidden;break-inside:avoid;page-break-inside:avoid;">
        ${imgSrc ? `<img src="${imgSrc}" style="width:100%;height:160px;object-fit:cover;object-position:top;" onerror="this.style.display='none'">` : `<div style="width:100%;height:160px;background:#1f2937;display:flex;align-items:center;justify-content:center;font-size:32px;">⚔️</div>`}
        <div style="padding:14px;">
          <p style="color:#facc15;font-weight:700;font-size:15px;margin:0 0 4px;">${c.name}</p>
          <p style="color:#9ca3af;font-size:11px;margin:0 0 6px;">${c.species || "Unknown"} · ${c.homeworld || "Unknown"}</p>
          <p style="color:#fde68a;font-size:10px;background:#1f2937;padding:2px 8px;border-radius:999px;display:inline-block;margin-bottom:8px;">${c.affiliation || "No affiliation"}</p>
          ${seasonBadges ? `<div style="margin-bottom:8px;">${seasonBadges}</div>` : ""}
          <div style="display:flex;align-items:center;gap:8px;">
            <div style="flex:1;background:#374151;border-radius:999px;height:6px;">
              <div style="width:${pct}%;background:${color};height:6px;border-radius:999px;"></div>
            </div>
            <span style="color:${color};font-size:11px;font-weight:700;">⚡${level}</span>
          </div>
        </div>
      </div>`;
  }).join("");

  const win = window.open("", "_blank");
  win.document.write(`<!doctype html><html><head><title>Mandalorian Roster</title>
    <style>
      body { margin: 0; padding: 20px; background: #030712; font-family: sans-serif; }
      h1 { color: #facc15; text-align: center; letter-spacing: 4px; margin-bottom: 20px; }
      .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
      @media print {
        body { background: white; }
        h1 { color: #000; }
        @page { margin: 1cm; }
      }
    </style></head>
    <body>
      <h1>⚔️ THE MANDALORIAN — ROSTER</h1>
      <div class="grid">${cards}</div>
      <script>window.onload = () => { window.print(); }<\/script>
    </body></html>`);
  win.document.close();
}

function showToast(msg) {
  const t = document.createElement("div");
  t.className = "fixed bottom-6 right-6 bg-yellow-500 text-black font-bold px-5 py-3 rounded-xl shadow-xl z-50 text-sm transition";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

function buildAffiliationPills() {
  const affiliations = [...new Set(
    allCharacters.map(c => c.affiliation).filter(Boolean)
  )].sort();

  const favCount = [...favorites].filter(id => allCharacters.find(c => c.id === id)).length;

  const container = document.getElementById("affiliationFilters");
  container.innerHTML = `
    <button onclick="setAffiliation(null)" id="pill-all"
      class="px-3 py-1 rounded-full text-xs font-semibold border transition ${activeAffiliation === null && !showFavoritesOnly ? 'bg-yellow-500 text-black border-yellow-500' : 'bg-gray-800 text-gray-400 border-gray-600 hover:border-yellow-500 hover:text-yellow-400'}">
      All
    </button>
    <button onclick="toggleFavoritesFilter()"
      class="px-3 py-1 rounded-full text-xs font-semibold border transition ${showFavoritesOnly ? 'bg-yellow-500 text-black border-yellow-500' : 'bg-gray-800 text-gray-400 border-gray-600 hover:border-yellow-500 hover:text-yellow-400'}">
      ⭐ Favorites${favCount ? ` (${favCount})` : ""}
    </button>` +
    affiliations.map(a => `
    <button onclick="setAffiliation('${a.replace(/'/g, "\\'")}')" id="pill-${a}"
      class="px-3 py-1 rounded-full text-xs font-semibold border transition ${activeAffiliation === a ? 'bg-yellow-500 text-black border-yellow-500' : 'bg-gray-800 text-gray-400 border-gray-600 hover:border-yellow-500 hover:text-yellow-400'}">
      ${a}
    </button>`).join("");
}

function toggleFavoritesFilter() {
  showFavoritesOnly = !showFavoritesOnly;
  activeAffiliation = null;
  buildAffiliationPills();
  applyFilters();
}

function setAffiliation(aff) {
  activeAffiliation = aff;
  showFavoritesOnly = false;
  buildAffiliationPills();
  applyFilters();
}

function setSeason(s) {
  activeSeason = s;
  [null, 1, 2, 3].forEach(n => {
    const btn = document.getElementById(n === null ? "season-all" : `season-${n}`);
    if (!btn) return;
    const active = activeSeason === n;
    btn.className = `px-3 py-1 rounded-full text-xs font-semibold border transition ${active ? "bg-yellow-500 text-black border-yellow-500" : "bg-gray-800 text-gray-400 border-gray-600 hover:border-yellow-500 hover:text-yellow-400"}`;
  });
  applyFilters();
}

function applyFilters() {
  const q = document.getElementById("searchInput").value.toLowerCase();
  const sort = document.getElementById("sortSelect").value;

  let result = allCharacters.filter(c => {
    const matchesSearch = !q ||
      c.name.toLowerCase().includes(q) ||
      (c.affiliation && c.affiliation.toLowerCase().includes(q)) ||
      (c.species && c.species.toLowerCase().includes(q)) ||
      (c.homeworld && c.homeworld.toLowerCase().includes(q));
    const matchesAff = !activeAffiliation || c.affiliation === activeAffiliation;
    const matchesSeason = !activeSeason ||
      (c.seasons && c.seasons.split(",").includes(String(activeSeason)));
    const matchesFav = !showFavoritesOnly || favorites.has(c.id);
    return matchesSearch && matchesAff && matchesSeason && matchesFav;
  });

  result.sort((a, b) => {
    // Favorites always float to the top
    const aFav = favorites.has(a.id) ? 0 : 1;
    const bFav = favorites.has(b.id) ? 0 : 1;
    if (aFav !== bFav) return aFav - bFav;
    if (sort === "threat-desc") return (b.threat_level ?? 5) - (a.threat_level ?? 5);
    if (sort === "threat-asc")  return (a.threat_level ?? 5) - (b.threat_level ?? 5);
    if (sort === "name-asc")    return a.name.localeCompare(b.name);
    if (sort === "name-desc")   return b.name.localeCompare(a.name);
    return 0;
  });

  lastFilteredChars = result;
  const countEl = document.getElementById("resultCount");
  if (countEl) {
    countEl.textContent = result.length === allCharacters.length
      ? `${allCharacters.length} characters`
      : `${result.length} of ${allCharacters.length} characters`;
  }
  renderCards(result);
}

document.addEventListener("DOMContentLoaded", () => {
  fetchCharacters();

  document.getElementById("searchInput").addEventListener("input", applyFilters);

  // Pre-filter by homeworld if arriving from galaxy map
  const hw = new URLSearchParams(window.location.search).get("homeworld");
  if (hw) {
    document.getElementById("searchInput").value = hw;
    const origFetch = fetchCharacters;
    fetchCharacters = async () => { await origFetch(); applyFilters(); };
  }

  // Real-time Socket.io updates
  const socket = io("http://localhost:3000");

  socket.on("character:added", (char) => {
    allCharacters.push(char);
    buildAffiliationPills();
    applyFilters();
    showToast(`${char.name} joined the galaxy!`);
  });

  socket.on("character:updated", (char) => {
    const idx = allCharacters.findIndex((c) => c.id === char.id);
    if (idx !== -1) allCharacters[idx] = char;
    buildAffiliationPills();
    applyFilters();
    showToast(`${char.name} updated.`);
  });

  socket.on("character:deleted", ({ id }) => {
    allCharacters = allCharacters.filter((c) => c.id !== id);
    buildAffiliationPills();
    applyFilters();
    showToast("Character removed.");
  });
});
