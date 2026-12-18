/* ==========================================
   WORLD OS - WORLD DATABASE V7
   ========================================== */

const contenedor = document.getElementById("globo");
const resultado = document.getElementById("resultado");
const busqueda = document.getElementById("busqueda");

let planeta = null;
let basePaises = [];
let paisSeleccionado = null;

let favoritos = JSON.parse(
  localStorage.getItem("worldOS_favoritos") || "[]"
);

// ==========================================
// REGIONES EN ESPAÑOL
// ==========================================

const regionesES = {
  Africa: "África",
  Americas: "América",
  Asia: "Asia",
  Europe: "Europa",
  Oceania: "Oceanía",
  Antarctic: "Antártida"
};

// ==========================================
// ALIAS DE PAÍSES
// ==========================================

const alias = {
  "usa": "US",
  "eeuu": "US",
  "ee uu": "US",
  "estados unidos": "US",
  "estados unidos de america": "US",
  "united states": "US",
  "united states of america": "US",
  "uk": "GB",
  "inglaterra": "GB",
  "reino unido": "GB",
  "united kingdom": "GB",
  "holanda": "NL",
  "paises bajos": "NL",
  "japon": "JP",
  "alemania": "DE",
  "espana": "ES",
  "brasil": "BR",
  "rusia": "RU",
  "corea del sur": "KR",
  "corea del norte": "KP",
  "chequia": "CZ",
  "vaticano": "VA",
  "india": "IN",
  "bolivia": "BO",
  "francia": "FR",
  "italia": "IT",
  "mexico": "MX",
  "nueva zelanda": "NZ",
  "sudafrica": "ZA",
  "emiratos arabes unidos": "AE",
  "republica dominicana": "DO",
  "republica checa": "CZ",
  "moldavia": "MD",
  "esuatini": "SZ",
  "macedonia": "MK",
  "birmania": "MM",
  "myanmar": "MM",
  "cabo verde": "CV",
  "islas marshall": "MH",
  "san marino": "SM",
  "liechtenstein": "LI",
  "monaco": "MC",
  "andorra": "AD",
  "nauru": "NR",
  "tuvalu": "TV",
  "palaos": "PW",
  "kiribati": "KI"
};

// ==========================================
// NORMALIZAR TEXTO
// ==========================================

function normalizar(texto) {
  return String(texto || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[.,]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

// ==========================================
// BANDERA EMOJI
// ==========================================

function banderaEmoji(iso) {
  if (!iso || iso.length !== 2) return "🌍";

  return [...iso.toUpperCase()].map(letra =>
    String.fromCodePoint(127397 + letra.charCodeAt(0))
  ).join("");
}

// ==========================================
// CARGAR BASE MUNDIAL
// ==========================================

async function cargarPaises() {
  resultado.innerHTML = `
    <div class="country-card">
      <h2>🌎 Conectando con WORLD DATABASE...</h2>
      <p>Cargando información mundial.</p>
    </div>
  `;

  try {
    const respuesta = await fetch(
      "https://countries.dev/countries?full=true"
    );

    if (!respuesta.ok) {
      throw new Error("Servidor respondió: " + respuesta.status);
    }

    const datos = await respuesta.json();

    if (!Array.isArray(datos)) {
      throw new Error("Formato de datos inesperado");
    }

    basePaises = datos.map(p => {
      // Monedas
      let monedas = [];

      if (Array.isArray(p.currencies)) {
        monedas = p.currencies;
      } else if (p.currencies && typeof p.currencies === "object") {
        monedas = Object.entries(p.currencies).map(([codigo, valor]) => {
          if (typeof valor === "object" && valor !== null) {
            return { code: codigo, ...valor };
          }
          return { code: codigo, name: String(valor) };
        });
      }

      const monedaTexto = monedas.length
        ? monedas.map(m => {
            const codigo = m.code || "";
            const nombre = m.name || "Moneda";
            const simbolo = m.symbol || "";

            return `${nombre} (${codigo}) ${simbolo}`;
          }).join(" / ")
        : "No registrada";

      // Prefijos telefónicos
      const prefijos = Array.isArray(p.callingCodes)
        ? p.callingCodes
        : [];

      const telefono = prefijos.length
        ? prefijos.map(x => "+" + String(x).replace(/^\+/, "")).join(" / ")
        : "No registrado";

      // Zonas horarias
      const zonas = Array.isArray(p.timezones)
        ? p.timezones
        : [];

      // Bandera
      const imagenBandera =
        p.flags?.svg ||
        p.flags?.png ||
        "";

      // Traducciones alternativas
      const traducciones = p.translations || {};

      const nombresAlternativos = [
        p.name,
        p.nativeName,
        ...(p.altSpellings || []),
        ...Object.values(traducciones).flatMap(t => {
          if (typeof t === "string") return [t];
          if (t && typeof t === "object") {
            return Object.values(t).filter(x => typeof x === "string");
          }
          return [];
        })
      ].filter(Boolean);

      return {
        nombre: p.name || "Sin nombre",
        iso: String(p.alpha2Code || "").toUpperCase(),
        iso3: String(p.alpha3Code || "").toUpperCase(),
        numeroISO: String(p.numericCode || "").padStart(3, "0"),
        nombresAlternativos,
        capital: p.capital || "No registrada",
        region: regionesES[p.region] || p.region || "No registrada",
        subregion: p.subregion || "",
        moneda: monedaTexto,
        telefono,
        zonas,
        bandera: imagenBandera,
        emoji: p.flag || banderaEmoji(p.alpha2Code || ""),
        poblacion: Number(p.population) || null,
        coordenadas: Array.isArray(p.latlng) ? p.latlng : []
      };
    }).filter(p => p.iso.length === 2);

    basePaises.sort((a, b) =>
      a.nombre.localeCompare(b.nombre)
    );

    crearSugerencias();

    resultado.innerHTML = `
      <div class="country-card">
        <h2 style="color:#00c8ff">🌎 WORLD OS ONLINE</h2>
        <p>Base de datos cargada.</p>
        <h3>${basePaises.length} países y territorios disponibles</h3>
        <p>Busca cualquier país para consultar su información.</p>
      </div>
    `;

  } catch (error) {
    console.error("WORLD OS:", error);

    resultado.innerHTML = `
      <div class="country-card">
        <h2 style="color:#00c8ff">⚠️ Error de conexión</h2>
        <p>No se pudo cargar la base mundial.</p>
        <p>${error.message}</p>
        <button id="reintentar">🔄 Reintentar</button>
      </div>
    `;

    const boton = document.getElementById("reintentar");

    if (boton) {
      boton.onclick = cargarPaises;
    }
  }
}

// ==========================================
// SUGERENCIAS
// ==========================================

function crearSugerencias() {
  let lista = document.getElementById("worldOS_sugerencias");

  if (!lista) {
    lista = document.createElement("datalist");
    lista.id = "worldOS_sugerencias";
    document.body.appendChild(lista);
  }

  busqueda.setAttribute("list", lista.id);

  lista.innerHTML = basePaises.map(p =>
    `<option value="${p.nombre.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}"></option>`
  ).join("");
}

// ==========================================
// BUSCAR PAÍS
// ==========================================

function buscarPais(texto) {
  const clave = normalizar(texto);
  const codigo = alias[clave] || clave.toUpperCase();

  return basePaises.find(p => {
    if (p.iso === codigo || p.iso3 === codigo) return true;

    return p.nombresAlternativos.some(n =>
      normalizar(n) === clave
    );
  });
}

// ==========================================
// RELOJ MUNDIAL
// ==========================================

// Convierte UTC+05:30 en minutos.

function obtenerOffset(zona) {
  if (!zona) return null;

  if (zona === "UTC") return 0;

  const m = zona.match(
    /^UTC([+-])(\d{2}):?(\d{2})$/
  );

  if (!m) return null;

  const signo = m[1] === "+" ? 1 : -1;

  return signo * (
    Number(m[2]) * 60 + Number(m[3])
  );
}

function mostrarHora(offset) {
  const ahora = new Date(
    Date.now() + offset * 60000
  );

  return ahora.toISOString().substring(11, 19);
}

function actualizarHora() {
  const reloj = document.getElementById("horaPais");

  if (!reloj || !paisSeleccionado) return;

  const zonas = paisSeleccionado.zonas;

  if (!zonas.length) {
    reloj.textContent = "Horario no registrado";
    return;
  }

  const offset = obtenerOffset(zonas[0]);

  if (offset === null) {
    reloj.textContent = "Horario no disponible";
    return;
  }

  reloj.textContent =
    mostrarHora(offset) + " (" + zonas[0] + ")";
}

setInterval(actualizarHora, 1000);

// ==========================================
// MOSTRAR INFORMACIÓN DEL PAÍS
// ==========================================

function mostrarPais(nombre) {
  if (!basePaises.length) {
    resultado.innerHTML =
      "<p>La base mundial todavía está cargando.</p>";
    return;
  }

  const pais = buscarPais(nombre);

  if (!pais) {
    resultado.innerHTML = `
      <div class="country-card">
        <h2>País no encontrado</h2>
        <p>Prueba con el nombre, nombre alternativo o código ISO.</p>
      </div>
    `;
    return;
  }

  paisSeleccionado = pais;

  const esFavorito = favoritos.includes(pais.iso);

  resultado.innerHTML = `
    <div class="country-card" style="
      display:flex;
      flex-wrap:wrap;
      align-items:center;
      gap:22px;
      padding:20px;
    ">

      <div style="flex:1 1 190px;min-width:150px">

        ${
          pais.bandera
            ? `<img
                src="${pais.bandera}"
                alt="Bandera de ${pais.nombre}"
                style="
                  width:100%;
                  max-height:190px;
                  object-fit:contain;
                  border-radius:9px;
                  border:1px solid #168bff;
                  box-shadow:0 0 18px #008cff33;
                "
                onerror="this.style.display='none'"
              >`
            : `<div style="font-size:100px">${pais.emoji}</div>`
        }

      </div>

      <div style="flex:2 1 230px">

        <h2 style="color:#00c8ff">
          ${pais.emoji} ${pais.nombre}
        </h2>

        <p>🏳️ Código: ${pais.iso}</p>

        <p>🏛️ Capital: ${pais.capital}</p>

        <p>🌍 Región: ${pais.region}</p>

        <p>💰 Moneda: ${pais.moneda}</p>

        <p>📞 Teléfono: ${pais.telefono}</p>

        <p>🕒 Hora local:
          <strong id="horaPais">Calculando...</strong>
        </p>

        <p>🌐 Zonas horarias:
          ${pais.zonas.length ? pais.zonas.join(", ") : "No registradas"}
        </p>

        ${
          pais.poblacion
            ? `<p>👥 Población: ${pais.poblacion.toLocaleString("es-ES")}</p>`
            : ""
        }

        <button id="favoritoBtn" style="
          padding:11px 16px;
          background:#007dff;
          color:white;
          border:0;
          border-radius:7px;
          cursor:pointer;
          margin-top:10px;
        ">
          ${esFavorito ? "❤️ Quitar favorito" : "🤍 Añadir favorito"}
        </button>

      </div>
    </div>
  `;

  actualizarHora();

  document.getElementById("favoritoBtn").onclick = () => {
    if (favoritos.includes(pais.iso)) {
      favoritos = favoritos.filter(x => x !== pais.iso);
    } else {
      favoritos.push(pais.iso);
    }

    localStorage.setItem(
      "worldOS_favoritos",
      JSON.stringify(favoritos)
    );

    mostrarPais(pais.nombre);
  };

  // Acercar el globo al país usando sus coordenadas.
  if (planeta && pais.coordenadas.length === 2) {
    planeta.pointOfView({
      lat: pais.coordenadas[0],
      lng: pais.coordenadas[1],
      altitude: 1.2
    }, 1200);
  }
}

// ==========================================
// BUSCADOR
// ==========================================

document.getElementById("buscar").onclick = () => {
  mostrarPais(busqueda.value);
};

busqueda.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    mostrarPais(busqueda.value);
  }
});

// ==========================================
// BOTONES DE NAVEGACIÓN
// ==========================================

const controles = document.createElement("div");

controles.style.cssText =
  "display:flex;gap:10px;flex-wrap:wrap;margin:15px 0";

controles.innerHTML = `
  <button id="volverGlobo">🌎 Volver al globo</button>
  <button id="verFavoritos">❤️ Favoritos</button>
`;

resultado.parentNode.insertBefore(controles, resultado);

const panelFavoritos = document.createElement("div");

resultado.parentNode.insertBefore(
  panelFavoritos,
  resultado.nextSibling
);

document.getElementById("volverGlobo").onclick = () => {
  paisSeleccionado = null;
  busqueda.value = "";
  panelFavoritos.innerHTML = "";

  resultado.innerHTML =
    "<h2>🌎 Explora el planeta</h2>";

  if (planeta) {
    planeta.pointOfView({
      lat: 15,
      lng: 0,
      altitude: 2.2
    }, 1200);
  }
};

// ==========================================
// FAVORITOS
// ==========================================

document.getElementById("verFavoritos").onclick = () => {
  const lista = favoritos
    .map(id => basePaises.find(p => p.iso === id))
    .filter(Boolean);

  panelFavoritos.innerHTML = `
    <div class="country-card">
      <h2>❤️ Mis favoritos</h2>

      ${
        lista.length
          ? lista.map(p => `
              <p>
                <button data-iso="${p.iso}">
                  ${p.emoji} ${p.nombre}
                </button>
              </p>
            `).join("")
          : "<p>No tienes favoritos todavía.</p>"
      }
    </div>
  `;

  panelFavoritos.querySelectorAll("[data-iso]").forEach(boton => {
    boton.onclick = () => {
      const pais = basePaises.find(
        p => p.iso === boton.dataset.iso
      );

      if (pais) mostrarPais(pais.nombre);
    };
  });
};

// ==========================================
// GLOBO 3D
// ==========================================

async function iniciarMundo() {
  try {
    const respuesta = await fetch(
      "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
    );

    if (!respuesta.ok) {
      throw new Error("No se pudo cargar el mapa");
    }

    const mundo = await respuesta.json();

    const paisesMapa = topojson.feature(
      mundo,
      mundo.objects.countries
    ).features;

    // Relacionar los códigos numéricos del mapa
    // con los códigos ISO de la base mundial.

    const porNumero = new Map(
      basePaises.map(p => [p.numeroISO, p])
    );

    planeta = Globe()(contenedor)
      .width(contenedor.clientWidth)
      .height(contenedor.clientHeight)
      .globeImageUrl(
        "https://unpkg.com/three-globe/example/img/earth-blue-marble.jpg"
      )
      .backgroundColor("rgba(0,0,0,0)")
      .showAtmosphere(true)
      .atmosphereColor("#008cff")
      .atmosphereAltitude(0.18)
      .polygonsData(paisesMapa)
      .polygonCapColor(() => "rgba(0,145,255,0.13)")
      .polygonSideColor(() => "rgba(0,100,255,0.12)")
      .polygonStrokeColor(() => "#168bff")
      .polygonAltitude(0.008)
      .onPolygonClick(p => {
        const id = String(p.id).padStart(3, "0");
        const pais = porNumero.get(id);

        if (pais) {
          mostrarPais(pais.nombre);
        }
      });

    planeta.pointOfView({
      lat: 15,
      lng: 0,
      altitude: 2.2
    });

    window.addEventListener("resize", () => {
      if (!planeta) return;

      planeta
        .width(contenedor.clientWidth)
        .height(contenedor.clientHeight);
    });

  } catch (error) {
    console.error("Error del globo:", error);
  }
}

// ==========================================
// INICIAR WORLD OS
// ==========================================

resultado.innerHTML = "<h2>🌎 Iniciando WORLD OS...</h2>";

cargarPaises();
iniciarMundo();