// === CUFA'S CUP ===
// Carga dinámica de partidos, tablas y eliminatorias desde Google Sheets

const apiKey = "AIzaSyAxkU2HSkXipa5EzqRO81DFjIoTd-KRY7o";
const sheetId = "1jwbZduTFeHkDOO7uUOo4dhcQDbmoeFukQMDMY7bxs8g";
const range = "A:H";
const url = `https://sheets.googleapis.com/v4/spreadsheets/${sheetId}/values/${range}?key=${apiKey}`;

async function cargarDatos() {
  try {
    const res = await fetch(url);
    const data = await res.json();
    const filas = data.values.slice(1);

    if (document.getElementById("partidos")) mostrarPartidos(filas);
    if (document.getElementById("grupos-container")) mostrarTablas(filas);
    if (document.getElementById("bracket-container")) mostrarEliminatorias(filas);
  } catch (err) {
    console.error("Error al cargar datos:", err);
  }
}

/* ========= UTILIDAD ========= */
function slugify(name) {
  return name
    ? name.toString().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase().replace(/[^a-z0-9 ]+/g, "").trim().replace(/\s+/g, "-")
    : "";
}

/* ========= PARTIDOS ========= */
function mostrarPartidos(filas) {
  const container = document.getElementById("partidos");
  container.innerHTML = "";

  filas.forEach(f => {
    const [escenario, fecha, partido, eq1, g1, eq2, g2, grupo] = f;
    if (!eq1 && !eq2) return;

    const card = document.createElement("div");
    card.classList.add("partido-card");

    const escudo1 = `img/Escudos/${slugify(eq1)}.png`;
    const escudo2 = `img/Escudos/${slugify(eq2)}.png`;

    card.innerHTML = `
      <div class="meta-row">
        <div>Fecha: <strong>${fecha || "-"}</strong></div>
        <div>Grupo: <strong>${grupo?.toUpperCase() || "-"}</strong></div>
      </div>
      <div class="escenario-row">Escenario: <strong>${escenario || "-"}</strong></div>
      <div class="match-center">
        <img class="escudo" src="${escudo1}" alt="${eq1}" onerror="this.src='img/placeholder.png'">
        <div class="match-title">${partido || `${eq1} vs ${eq2}`}</div>
        <img class="escudo" src="${escudo2}" alt="${eq2}" onerror="this.src='img/placeholder.png'">
      </div>
      <div class="score-row">
        <div class="score-left">${g1 || "-"}</div>
        <div class="score-sep">-</div>
        <div class="score-right">${g2 || "-"}</div>
      </div>
    `;
    container.appendChild(card);
  });
}

/* ========= TABLAS ========= */
function mostrarTablas(filas) {
  const container = document.getElementById("grupos-container");
  if (!container) return;
  container.innerHTML = "";

  const grupos = { A: {}, B: {}, C: {}, D: {} };

  // Extraer todos los jugadores aunque no hayan jugado
  filas.forEach(f => {
    const [ , , , eq1, , eq2, , grupo] = f;
    if (!grupo) return;
    const G = grupo.trim().toUpperCase();
    if (!grupos[G]) grupos[G] = {};
    if (eq1) grupos[G][eq1] ||= { pts: 0, pj: 0, gf: 0, gc: 0 };
    if (eq2) grupos[G][eq2] ||= { pts: 0, pj: 0, gf: 0, gc: 0 };
  });

  // Calcular puntajes
  filas.forEach(f => {
    const [ , , , eq1, g1, eq2, g2, grupo] = f;
    if (!grupo || g1 === "" || g2 === "") return;
    const G = grupo.trim().toUpperCase();
    const gl = parseInt(g1);
    const gv = parseInt(g2);
    grupos[G][eq1].pj++; grupos[G][eq2].pj++;
    grupos[G][eq1].gf += gl; grupos[G][eq1].gc += gv;
    grupos[G][eq2].gf += gv; grupos[G][eq2].gc += gl;

    if (gl > gv) grupos[G][eq1].pts += 3;
    else if (gl < gv) grupos[G][eq2].pts += 3;
    else grupos[G][eq1].pts++, grupos[G][eq2].pts++;
  });

  // Renderizar
  Object.keys(grupos).forEach(G => {
    const equipos = Object.entries(grupos[G]).map(([nombre, e]) => ({
      nombre,
      ...e,
      dg: e.gf - e.gc
    })).sort((a,b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf);

    const tablaHTML = `
      <div class="grupo-card">
        <div class="grupo-header"><h3>Grupo ${G}</h3></div>
        <div class="tabla-wrapper">
          <table>
            <thead>
              <tr>
                <th>Equipo</th>
                <th>PTS</th>
                <th>PJ</th>
                <th>GF</th>
                <th>GC</th>
                <th>DG</th>
              </tr>
            </thead>
            <tbody>
              ${equipos.map(e => `
                <tr>
                  <td class="equipo-name">${e.nombre}</td>
                  <td class="pts-col">${e.pts}</td>
                  <td>${e.pj}</td>
                  <td>${e.gf}</td>
                  <td>${e.gc}</td>
                  <td>${e.dg}</td>
                </tr>`).join("")}
            </tbody>
          </table>
        </div>
      </div>`;
    container.insertAdjacentHTML("beforeend", tablaHTML);
  });
}

/* ========= ELIMINATORIAS ========= */
function mostrarEliminatorias(filas) {
  const cont = document.getElementById("bracket-container");
  if (!cont) return;

  // Calcular punteros
  const grupos = { A: {}, B: {}, C: {}, D: {} };

  filas.forEach(f => {
    const [ , , , eq1, , eq2, , grupo] = f;
    if (!grupo) return;
    const G = grupo.trim().toUpperCase();
    if (!grupos[G]) grupos[G] = {};
    if (eq1) grupos[G][eq1] ||= { pts: 0, pj: 0, gf: 0, gc: 0 };
    if (eq2) grupos[G][eq2] ||= { pts: 0, pj: 0, gf: 0, gc: 0 };
  });

  filas.forEach(f => {
    const [ , , , eq1, g1, eq2, g2, grupo] = f;
    if (!grupo || g1 === "" || g2 === "") return;
    const G = grupo.trim().toUpperCase();
    const gl = parseInt(g1);
    const gv = parseInt(g2);
    grupos[G][eq1].pj++; grupos[G][eq2].pj++;
    grupos[G][eq1].gf += gl; grupos[G][eq1].gc += gv;
    grupos[G][eq2].gf += gv; grupos[G][eq2].gc += gl;
    if (gl > gv) grupos[G][eq1].pts += 3;
    else if (gl < gv) grupos[G][eq2].pts += 3;
    else grupos[G][eq1].pts++, grupos[G][eq2].pts++;
  });

  const punteros = {};
  Object.keys(grupos).forEach(G => {
    const equipos = Object.entries(grupos[G]).map(([nombre, e]) => ({
      nombre,
      pts: e.pts,
      pj: e.pj,
      gf: e.gf,
      gc: e.gc,
      dg: e.gf - e.gc
    })).sort((a,b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf);
    punteros[G] = equipos;
  });

  cont.innerHTML = `
    <h2>🏆 Formato de Brackets / Cuadro de Eliminatorias</h2>

    <div class="bracket">
      <div class="match"><div>${punteros.A?.[0]?.nombre || "1° Grupo A"}</div>
      <div class="vs">vs</div>
      <div>${punteros.B?.[1]?.nombre || "2° Grupo B"}</div></div>

      <div class="match"><div>${punteros.B?.[0]?.nombre || "1° Grupo B"}</div>
      <div class="vs">vs</div>
      <div>${punteros.A?.[1]?.nombre || "2° Grupo A"}</div></div>

      <div class="match"><div>${punteros.C?.[0]?.nombre || "1° Grupo C"}</div>
      <div class="vs">vs</div>
      <div>${punteros.D?.[1]?.nombre || "2° Grupo D"}</div></div>

      <div class="match"><div>${punteros.D?.[0]?.nombre || "1° Grupo D"}</div>
      <div class="vs">vs</div>
      <div>${punteros.C?.[1]?.nombre || "2° Grupo C"}</div></div>
    </div>
  `;
}

cargarDatos();
