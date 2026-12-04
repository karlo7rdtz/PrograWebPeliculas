
const generosBuscador = [
    {
        nombre: "Thriller",
        imagen: "/imagenes/fondos/thrillerdif.jpg"
    },
    {
        nombre: "Romance",
        imagen: "/imagenes/fondos/romancedif.jpg"
    },
    {
        nombre: "Animación",
        imagen: "/imagenes/fondos/animadadif.jpg"
    },
    {
        nombre: "Comedia",
        imagen: "/imagenes/fondos/comediadif.jpg"
    },
    {
        nombre: "Terror",
        imagen: "/imagenes/fondos/terrordif.jpg"
    },
    {
        nombre: "Acción",
        imagen: "/imagenes/fondos/acciondif.jpg"
    },
    {
        nombre: "Ciencia ficción",
        imagen: "/imagenes/fondos/scifidif.jpg"
    },
    {
        nombre: "Drama",
        imagen: "/imagenes/fondos/dramadif.jpg"
    },
    {
        nombre: "Fantasía",
        imagen: "/imagenes/fondos/fantasiadif.jpg"
    },
    {
        nombre: "Aventura",
        imagen: "/imagenes/fondos/aventuradif.jpg"
    },
    {
        nombre: "Crimen",
        imagen: "/imagenes/fondos/crimendif.jpg"
    }
];

(function iniciarCarruselGeneros() {

    const contenedor = document.getElementById(
        "bx-carrusel-generos"
    );

    if (!contenedor) {
        return;
    }

    const indiceTexto = document.getElementById(
        "bx-indice-genero"
    );

    const botonAnterior = document.getElementById(
        "bx-anterior"
    );

    const botonSiguiente = document.getElementById(
        "bx-siguiente"
    );

    let centro = 2;

    const total = generosBuscador.length;

    function distanciaCircular(indice) {

        let diferencia = indice - centro;

        if (diferencia > total / 2) {
            diferencia -= total;
        }

        if (diferencia < -total / 2) {
            diferencia += total;
        }

        return diferencia;
    }


    // =============================================
    // CREAR LAS TARJETAS DE GÉNEROS
    // =============================================

    const tarjetas = generosBuscador.map(
        (genero, indice) => {

            const boton = document.createElement("button");

            boton.type = "button";
            boton.className = "bx-genero";
            boton.dataset.indice = indice;

            boton.setAttribute(
                "aria-label",
                `Seleccionar género ${genero.nombre}`
            );

            // NOMBRE DEL GÉNERO
            const texto = document.createElement("span");

            texto.textContent = genero.nombre;

            boton.appendChild(texto);

            // IMAGEN DE FONDO DEL GÉNERO
            boton.style.backgroundImage = `
                linear-gradient(
                    90deg,
                    rgba(20,10,30,0.30),
                    rgba(20,10,30,0.72)
                ),
                url("${genero.imagen}")
            `;

            // SELECCIONAR AL HACER CLIC
            boton.addEventListener("click", () => {

                centro = indice;

                actualizarCarrusel();

            });

            contenedor.appendChild(boton);

            return boton;
        }
    );


    // =============================================
    // POSICIONES DEL CARRUSEL
    // =============================================

    const posiciones = {
        "-2": "bx-pos-m2",
        "-1": "bx-pos-m1",
        "0": "bx-pos-centro",
        "1": "bx-pos-p1",
        "2": "bx-pos-p2"
    };


    // =============================================
    // ACTUALIZAR TARJETAS
    // =============================================

    function actualizarCarrusel() {

        tarjetas.forEach((tarjeta, indice) => {

            const distancia = distanciaCircular(indice);

            const visible = Math.abs(distancia) <= 2;

            // ASIGNAR LA POSICIÓN VISUAL
            if (visible) {

                tarjeta.className =
                    `bx-genero ${posiciones[distancia]}`;

            } else {

                tarjeta.className =
                    "bx-genero bx-fuera";

            }

            // ACCESIBILIDAD
            tarjeta.disabled = !visible;

            tarjeta.tabIndex = visible ? 0 : -1;

            tarjeta.setAttribute(
                "aria-pressed",
                String(distancia === 0)
            );

            tarjeta.setAttribute(
                "aria-hidden",
                String(!visible)
            );

        });


        // =========================================
        // ACTUALIZAR CONTADOR
        // =========================================

        indiceTexto.textContent = String(
            centro + 1
        ).padStart(2, "0");


        // =========================================
        // OBTENER EL GÉNERO CENTRAL
        // =========================================

        const generoSeleccionado =
            generosBuscador[centro];

        // GUARDAR EL GÉNERO EN EL CONTENEDOR
        contenedor.dataset.genero =
            generoSeleccionado.nombre;


        // =========================================
        // NOTIFICAR AL SISTEMA DE RECOMENDACIONES
        // =========================================

        window.dispatchEvent(
            new CustomEvent("buscador:genero", {
                detail: {
                    genero: generoSeleccionado.nombre
                }
            })
        );

    }


    // =============================================
    // MOVER CARRUSEL
    // =============================================

    function moverCarrusel(pasos) {

        centro = (
            centro + pasos + total
        ) % total;

        actualizarCarrusel();

    }


    // =============================================
    // BOTÓN ANTERIOR
    // =============================================

    botonAnterior.addEventListener("click", () => {

        moverCarrusel(-1);

    });


    // =============================================
    // BOTÓN SIGUIENTE
    // =============================================

    botonSiguiente.addEventListener("click", () => {

        moverCarrusel(1);

    });


    // =============================================
    // CONTROL CON TECLADO
    // =============================================

    contenedor.addEventListener("keydown", (evento) => {

        if (evento.key === "ArrowUp") {

            evento.preventDefault();

            moverCarrusel(-1);

            tarjetas[centro].focus();

        }

        if (evento.key === "ArrowDown") {

            evento.preventDefault();

            moverCarrusel(1);

            tarjetas[centro].focus();

        }

    });


    // =============================================
    // MOSTRAR EL CARRUSEL INICIAL
    // =============================================

    actualizarCarrusel();

})();
