let allCharacters = [];

async function fetchCharacters() {
  const res = await fetch("http://localhost:3000/api/characters");
  allCharacters = await res.json();
  renderCards(allCharacters);
}

function renderCards(characters) {
  const grid = document.getElementById("characterGrid");
  grid.innerHTML = "";

  if (characters.length === 0) {
    grid.innerHTML =
      '<p class="text-gray-400 col-span-3 text-center">No characters found.</p>';
    return;
  }

  characters.forEach((c) => {
    grid.innerHTML += `
      <div class="bg-gray-900 border border-gray-700 rounded-xl p-5 hover:border-yellow-500 transition">
        <div class="flex justify-between items-start">
          <h2 class="text-xl font-bold text-yellow-400">${c.name}</h2>
          <button onclick="deleteCharacter(${c.id})" class="text-gray-500 hover:text-red-400 text-sm transition">✕</button>
        </div>
        <p class="text-gray-400 text-sm mt-1">${c.species || "Unknown species"} · ${c.homeworld || "Unknown homeworld"}</p>
        <span class="inline-block mt-2 bg-gray-800 text-yellow-300 text-xs px-2 py-1 rounded-full">${c.affiliation || "No affiliation"}</span>
        <p class="text-gray-300 text-sm mt-3">${c.description || ""}</p>
      </div>
    `;
  });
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

  await fetch("http://localhost:3000/api/characters", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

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

function toggleForm() {
  const form = document.getElementById("addForm");
  form.classList.toggle("hidden");
}

// Search filter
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
