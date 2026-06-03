let allCharacters = [];
let editingId = null;

async function fetchCharacters() {
  const res = await fetch("http://localhost:3000/api/characters");
  allCharacters = await res.json();
  renderCards(allCharacters);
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
}

function closeModal() {
  document.getElementById("detailModal").classList.add("hidden");
}

function closeModalOnBackdrop(event) {
  // Only close when the click lands on the backdrop itself, not the card.
  if (event.target === event.currentTarget) closeModal();
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeModal();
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

    grid.innerHTML += `
      <div onclick="openModal(${c.id})" class="bg-gray-900 border border-gray-700 rounded-xl p-5 hover:border-yellow-500 transition cursor-pointer">
        ${image}
        <div class="flex justify-between items-start">
          <h2 class="text-xl font-bold text-yellow-400">${c.name}</h2>
          <div class="flex gap-2">
            <button onclick="event.stopPropagation(); openEdit(${c.id})" class="text-gray-400 hover:text-yellow-400 text-sm transition">✏️</button>
            <button onclick="event.stopPropagation(); deleteCharacter(${c.id})" class="text-gray-400 hover:text-red-400 text-sm transition">✕</button>
          </div>
        </div>
        <p class="text-gray-400 text-sm mt-1">${c.species || "Unknown species"} · ${c.homeworld || "Unknown homeworld"}</p>
        <span class="inline-block mt-2 bg-gray-800 text-yellow-300 text-xs px-2 py-1 rounded-full">${c.affiliation || "No affiliation"}</span>
        <p class="text-gray-300 text-sm mt-3">${c.description || ""}</p>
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

async function deleteCharacter(id) {
  if (!confirm("Delete this character?")) return;
  await fetch(`http://localhost:3000/api/characters/${id}`, {
    method: "DELETE",
  });
  fetchCharacters();
}

document.addEventListener("DOMContentLoaded", () => {
  fetchCharacters();
  document.getElementById("searchInput").addEventListener("input", (e) => {
    const query = e.target.value.toLowerCase();
    const filtered = allCharacters.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        (c.affiliation && c.affiliation.toLowerCase().includes(query)) ||
        (c.species && c.species.toLowerCase().includes(query)),
    );
    renderCards(filtered);
  });
});
