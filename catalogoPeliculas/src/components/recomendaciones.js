
import { catalogo } from "../data/catalogo.js";

const contenedor = document.getElementById(
    "bx-recomendaciones"
);

const titulo = document.getElementById(
    "bx-titulo"
);

const subtitulo = document.getElementById(
    "bx-subtitulo"
);

const contador = document.getElementById(
    "bx-contador"
);

const buscador = document.getElementById(
    "bx-input"
);

const formulario = document.getElementById(
    "bx-formulario"
);

const carrusel = document.getElementById(
    "bx-carrusel-generos"
);

let generoActivo =
    carrusel.dataset.genero || "Animación";

function normalizar(texto) {

    return String(texto ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();

}

const equivalencias = {

    "animacion": [
        "animacion",
        "animada",
        "animado"
    ],

    "ciencia ficcion": [
        "ciencia ficcion",
        "sci-fi",
        "scifi"
    ]

};

function perteneceAGenero(pelicula, genero) {

    const nombreNormalizado = normalizar(genero);

    const variantes =
        equivalencias[nombreNormalizado] ||
        [nombreNormalizado];

    return (pelicula.generos || []).some(
        (generoPelicula) => {

            return variantes.includes(
                normalizar(generoPelicula)
            );

        }
    );

}

function crearTarjeta(pelicula, indice) {

    const enlace = document.createElement("a");

    enlace.className = "bx-poster";

    enlace.href =
        `/?pelicula=${encodeURIComponent(pelicula.id)}`;

    if (indice === 0) {

        enlace.classList.add(
            "bx-poster-destacado"
        );

    }

    const imagen = document.createElement("img");

    imagen.src = pelicula.poster;

    imagen.alt =
        `Póster de ${pelicula.titulo}`;

    imagen.loading = "lazy";

    const informacion = document.createElement("div");

    informacion.className =
        "bx-poster-informacion";

    const categoria = document.createElement("small");

    categoria.textContent =
        `${pelicula.anio} · ${pelicula.tipo}`;

    const nombre = document.createElement("h3");

    nombre.textContent = pelicula.titulo;

    const ver = document.createElement("span");

    ver.textContent = "Ver detalles ↗";

    informacion.append(
        categoria,
        nombre,
        ver
    );

    enlace.append(
        imagen,
        informacion
    );

    return enlace;

}

function mostrarPeliculas() {

    const texto = normalizar(
        buscador.value.trim()
    );

    let peliculas;

    if (texto) {

        peliculas = catalogo.filter((pelicula) => {

            const coincideTitulo = normalizar(
                pelicula.titulo
            ).includes(texto);

            const coincideGenero = (
                pelicula.generos || []
            ).some((genero) => {

                return normalizar(genero).includes(
                    texto
                );

            });

            return coincideTitulo || coincideGenero;

        });


        // TEXTOS DEL PANEL
        titulo.textContent =
            "Resultados de búsqueda";

        subtitulo.textContent =
            "PELÍCULAS Y SERIES ENCONTRADAS";

    } else {

        // =====================================
        // FILTRAR POR EL GÉNERO CENTRAL
        // =====================================

        peliculas = catalogo.filter((pelicula) => {

            return perteneceAGenero(
                pelicula,
                generoActivo
            );

        });


        // MOSTRAR EL NOMBRE DEL GÉNERO
        titulo.textContent = generoActivo;

        subtitulo.textContent =
            "RECOMENDACIONES POR GÉNERO";

    }


    // =========================================
    // MOSTRAR COMO MÁXIMO CINCO TÍTULOS
    // =========================================

    const recomendaciones = peliculas.slice(0, 5);


    // =========================================
    // ACTUALIZAR CONTADOR
    // =========================================

    const cantidad = recomendaciones.length;

    contador.textContent =
        `${cantidad} ${
            cantidad === 1 ? "título" : "títulos"
        }`;


    // =========================================
    // LIMPIAR LAS TARJETAS ANTERIORES
    // =========================================

    contenedor.replaceChildren();


    // =========================================
    // MOSTRAR MENSAJE SI NO HAY RESULTADOS
    // =========================================

    if (recomendaciones.length === 0) {

        const mensaje = document.createElement("div");

        mensaje.className = "bx-sin-resultados";

        mensaje.textContent = texto
            ? "No se encontraron películas o series con esa búsqueda."
            : "No hay películas o series de este género en el catálogo.";

        contenedor.appendChild(mensaje);

        return;

    }


    // =========================================
    // GENERAR LAS TARJETAS
    // =========================================

    recomendaciones.forEach(
        (pelicula, indice) => {

            const tarjeta = crearTarjeta(
                pelicula,
                indice
            );

            contenedor.appendChild(tarjeta);

        }
    );

}


// =============================================
// CAMBIO DE GÉNERO DESDE EL CARRUSEL
// =============================================

window.addEventListener(
    "buscador:genero",
    (evento) => {

        // GUARDAR EL GÉNERO SELECCIONADO
        generoActivo = evento.detail.genero;

        // LIMPIAR EL CAMPO DE BÚSQUEDA
        buscador.value = "";

        // ACTUALIZAR RECOMENDACIONES
        mostrarPeliculas();

    }
);


// =============================================
// BÚSQUEDA EN TIEMPO REAL
// =============================================

buscador.addEventListener(
    "input",
    mostrarPeliculas
);


// =============================================
// FORMULARIO DE BÚSQUEDA
// =============================================

formulario.addEventListener(
    "submit",
    (evento) => {

        // EVITAR RECARGAR LA PÁGINA
        evento.preventDefault();

        mostrarPeliculas();

    }
);


// =============================================
// MOSTRAR RECOMENDACIONES AL INICIAR
// =============================================

mostrarPeliculas();
