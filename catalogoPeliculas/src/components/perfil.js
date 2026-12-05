import { TEMAS_CATALOGO, aplicarTemaCompleto } from "../data/temaGlobal.js";

const e = React.createElement;

const TEMAS_COLOR = Object.entries(TEMAS_CATALOGO).map(([id, t]) => ({
    id,
    nombre: t.nombre,
    muestras: t.muestras,
    vars: t,
}));

const datosIniciales = {
    id: "perfil-principal",
    nombre: "Usuario",
    foto: "/imagenes/perfiles/perfil-defecto.jpg",
    pelicula: "Fantastic Mr. Fox",
    serie: "Avatar The Last Airbender",
    esPremium: false,
    tema: "morado-clasico",
    imagenFavoritos: "/imagenes/perfiles/Favoritos.jpeg",
    imagenLista: "/imagenes/perfiles/Lista.jpeg",
    imagenResenas: "/imagenes/perfiles/Reseñas.jpeg"
};

const accesosActividad = [
    {
        campo: "imagenFavoritos",
        numero: "01",
        nombre: "FAVORITOS",
        descripcion: "Tus historias preferidas",
        enlace: "/?vista=favoritos",
        iconoGenerico: "♥"
    },
    {
        campo: "imagenLista",
        numero: "02",
        nombre: "MI LISTA",
        descripcion: "Historias que quieres descubrir",
        enlace: "/?vista=lista",
        iconoGenerico: "☰"
    },
    {
        campo: "imagenResenas",
        numero: "03",
        nombre: "RESEÑAS",
        descripcion: "Tus películas calificadas",
        enlace: "/?vista=calificadas",
        iconoGenerico: "★"
    }
];

function inyectarEstilosTemaPerfil(temaObj) {
    let etiqueta = document.getElementById("tema-global-perfil");
    if (!etiqueta) {
        etiqueta = document.createElement("style");
        etiqueta.id = "tema-global-perfil";
        document.head.appendChild(etiqueta);
    }
    const v = temaObj.vars;
    etiqueta.textContent = `
        body, .pagina-perfil {
            background: ${v.fondo} !important;
            color: ${v.texto} !important;
        }
        .portada-perfil {
            background: radial-gradient(circle at top right, ${v.tarjeta}, ${v.fondo} 75%) !important;
        }
        .tarjeta-reparto, .rueda-tarjeta, .modal-editar {
            background: ${v.panel} !important;
            border-color: ${v.borde} !important;
            color: ${v.texto} !important;
        }
        .rueda-tarjeta.posicion-centro {
            background: ${v.tarjeta} !important;
            border-color: ${v.acento} !important;
        }
        .editar, .boton-explorar, .boton-guardar {
            background: ${v.acento} !important;
            border-color: ${v.acento} !important;
            color: ${v.acentoTexto} !important;
        }
        .explorar-perfil, .flecha-rueda, .boton-cancelar {
            border-color: ${v.borde} !important;
            color: ${v.texto} !important;
        }
        .foto-perfil, .rueda-imagen {
            border-color: ${v.acento} !important;
        }
        .reparto-tipo, .portada-superior, .rueda-descripcion, .subtitulo-editor {
            color: ${v.textoSuave} !important;
        }
    `;
}

function sincronizarConListaPerfiles(perfilActualizado) {
    try {
        localStorage.setItem("perfilUsuario", JSON.stringify(perfilActualizado));
        const lista = JSON.parse(localStorage.getItem("perfilesUsuarios") || "[]");
        if (Array.isArray(lista) && lista.length > 0) {
            const nuevaLista = lista.map((item) =>
                item.id === perfilActualizado.id ? { ...item, ...perfilActualizado } : item
            );
            localStorage.setItem("perfilesUsuarios", JSON.stringify(nuevaLista));
        }
    } catch {}
}

function Perfil() {
    const [perfil, setPerfil] = React.useState(() => {
        try {
            const datos = localStorage.getItem("perfilUsuario");
            if (datos) {
                const parsed = JSON.parse(datos);
                if (!parsed.esPremium) {
                    parsed.foto = "/imagenes/perfiles/perfil-defecto.jpg";
                    parsed.tema = "morado-clasico";
                }
                return { ...datosIniciales, ...parsed };
            }
        } catch (error) {
            console.log("Error al cargar el perfil.");
        }
        return datosIniciales;
    });

    const [editando, setEditando] = React.useState(false);
    const [formulario, setFormulario] = React.useState(perfil);
    const [error, setError] = React.useState("");
    const [procesando, setProcesando] = React.useState(false);
    const [indiceActivo, setIndiceActivo] = React.useState(1);

    const [historialCompras, setHistorialCompras] = React.useState([]);
    const [cargandoCompras, setCargandoCompras] = React.useState(true);

    React.useEffect(() => {
        async function cargarHistorial() {
            setCargandoCompras(true);
            try {
                // Cuando Karlo tenga listo el endpoint, este fetch traerá las compras desde MySQL/PostgreSQL
                const respuesta = await fetch(`http://localhost:3000/api/compras/${perfil.id}`);
                if (respuesta.ok) {
                    const datos = await respuesta.json();
                    setHistorialCompras(Array.isArray(datos) ? datos : []);
                    setCargandoCompras(false);
                    return;
                }
            } catch {
                // Si el backend aún no está encendido, usa respaldo local
            }

            try {
                const locales = JSON.parse(localStorage.getItem("historialCompras") || "[]");
                const delPerfil = locales.filter(c => !c.usuarioId || c.usuarioId === perfil.id);
                setHistorialCompras(delPerfil);
            } catch {
                setHistorialCompras([]);
            }
            setCargandoCompras(false);
        }

        cargarHistorial();
    }, [perfil.id, perfil.esPremium]);

    React.useEffect(() => {
        const temaId = perfil.esPremium ? (perfil.tema || "morado-clasico") : "morado-clasico";
        const temaEncontrado = TEMAS_COLOR.find(t => t.id === temaId) || TEMAS_COLOR[0];
        inyectarEstilosTemaPerfil(temaEncontrado);
    }, [perfil.tema, perfil.esPremium]);

    function girarRueda(direccion) {
        setIndiceActivo(anterior => {
            const total = accesosActividad.length;
            return (anterior + direccion + total) % total;
        });
    }

    function seleccionarTarjeta(indice) {
        setIndiceActivo(indice);
    }

    function posicionTarjeta(indice) {
        const diferencia =
            (indice - indiceActivo + accesosActividad.length) % accesosActividad.length;
        if (diferencia === 0) return "centro";
        if (diferencia === 1) return "derecha";
        return "izquierda";
    }

    function abrirEditor() {
        setFormulario({ ...perfil });
        setError("");
        setEditando(true);
    }

    function cancelarEdicion() {
        if (procesando) return;
        setEditando(false);
        setError("");
    }

    function cambiarCampo(campo, valor) {
        setFormulario(anterior => ({
            ...anterior,
            [campo]: valor
        }));
    }

    function cambiarImagen(campo, evento) {
        if (!perfil.esPremium) {
            setError("La personalización de imágenes es exclusiva para perfiles VIP.");
            return;
        }
        const archivo = evento.target.files[0];
        if (!archivo) return;

        if (!archivo.type.startsWith("image/")) {
            setError("Selecciona un archivo de imagen válido.");
            return;
        }

        if (archivo.size > 6 * 1024 * 1024) {
            setError("La imagen debe pesar menos de 6 MB.");
            return;
        }

        setError("");
        setProcesando(true);

        const lector = new FileReader();
        lector.onload = function() {
            const imagen = new Image();
            imagen.onload = function() {
                try {
                    const maximo = 360;
                    const escala = Math.min(
                        1,
                        maximo / Math.max(imagen.width, imagen.height)
                    );
                    const ancho = Math.max(1, Math.round(imagen.width * escala));
                    const alto = Math.max(1, Math.round(imagen.height * escala));

                    const canvas = document.createElement("canvas");
                    canvas.width = ancho;
                    canvas.height = alto;

                    const contexto = canvas.getContext("2d");
                    if (!contexto) throw new Error("No se pudo procesar.");

                    contexto.fillStyle = "#160d20";
                    contexto.fillRect(0, 0, ancho, alto);
                    contexto.drawImage(imagen, 0, 0, ancho, alto);

                    const resultado = canvas.toDataURL("image/jpeg", 0.72);
                    cambiarCampo(campo, resultado);
                    setError("");
                } catch {
                    setError("No se pudo procesar la imagen.");
                }
                setProcesando(false);
            };

            imagen.onerror = function() {
                setError("No se pudo abrir la imagen.");
                setProcesando(false);
            };

            imagen.src = lector.result;
        };

        lector.onerror = function() {
            setError("No se pudo leer el archivo.");
            setProcesando(false);
        };

        lector.readAsDataURL(archivo);
    }

    function guardarCambios(evento) {
        evento.preventDefault();
        if (procesando) return;

        if (!formulario.nombre.trim()) {
            setError("Escribe un nombre de usuario.");
            return;
        }

        const nuevosDatos = {
            ...formulario,
            nombre: formulario.nombre.trim(),
            pelicula: formulario.pelicula.trim(),
            serie: formulario.serie.trim(),
            foto: perfil.esPremium ? formulario.foto : "/imagenes/perfiles/perfil-defecto.jpg",
            tema: perfil.esPremium ? (formulario.tema || "morado-clasico") : "morado-clasico"
        };

        try {
            sincronizarConListaPerfiles(nuevosDatos);
            setPerfil(nuevosDatos);
            setEditando(false);
            setError("");
        } catch {
            setError("No se pudieron guardar los cambios. Utiliza imágenes más pequeñas.");
        }
    }

    function campoTexto(campo, etiqueta) {
        return e(
            "div",
            { className: "campo-formulario", key: campo },
            e("label", { htmlFor: campo }, etiqueta),
            e("input", {
                id: campo,
                type: "text",
                value: formulario[campo] || "",
                maxLength: campo === "nombre" ? 40 : 100,
                onChange: evento => cambiarCampo(campo, evento.target.value)
            })
        );
    }

    function campoImagen(campo, etiqueta) {
        return e(
            "div",
            { className: "campo-imagen-actividad", key: campo },
            e("img", {
                src: formulario[campo] || "/imagenes/perfiles/perfil-defecto.jpg",
                alt: "Vista previa de " + etiqueta,
                className: "vista-actividad",
                onError: (ev) => {
                    ev.currentTarget.src = "/imagenes/perfiles/perfil-defecto.jpg";
                }
            }),
            e(
                "div",
                { className: "campo-formulario" },
                e("label", { htmlFor: campo }, etiqueta),
                e("input", {
                    id: campo,
                    type: "file",
                    accept: "image/*",
                    disabled: procesando || !perfil.esPremium,
                    onChange: evento => cambiarImagen(campo, evento)
                })
            )
        );
    }

    const fotoMostrar = perfil.esPremium
        ? (perfil.foto || "/imagenes/perfiles/FotoPerfil.jpeg")
        : "/imagenes/perfiles/perfil-defecto.jpg";

    return e(
        React.Fragment,
        null,

        e(
            "section",
            { className: "portada-perfil" },
            e(
                "div",
                { className: "portada-contenido" },
                e(
                    "span",
                    { className: "etiqueta-estreno" },
                    perfil.esPremium ? "★ MIEMBRO VIP · PERSONALIZACIÓN ACTIVA" : "PLAN GRATUITO (TEMPORADA 1)"
                ),
                e("p", { className: "portada-superior" }, "UNA HISTORIA PROTAGONIZADA POR"),
                e("h1", { className: "nombre-perfil" }, perfil.nombre),
                e(
                    "div",
                    { className: "portada-acciones" },
                    e(
                        "button",
                        {
                            type: "button",
                            className: "editar",
                            onClick: abrirEditor
                        },
                        perfil.esPremium ? "✎ PERSONALIZAR PERFIL" : "✎ EDITAR PERFIL"
                    ),
                    e(
                        "a",
                        {
                            href: "/?cambiarPerfil=1",
                            className: "explorar-perfil"
                        },
                        "⇄ CAMBIAR DE PERFIL"
                    ),
                    !perfil.esPremium && e(
                        "a",
                        {
                            href: "/?vip=1",
                            className: "explorar-perfil"
                        },
                        "★ DESBLOQUEAR VIP"
                    )
                )
            ),
            e(
                "div",
                { className: "portada-imagen" },
                e("img", {
                    src: fotoMostrar,
                    alt: "Foto de perfil",
                    className: "foto-perfil",
                    onError: (ev) => {
                        ev.currentTarget.src = "/imagenes/perfiles/perfil-defecto.jpg";
                    }
                }),
                e(
                    "span",
                    { className: "placa-foto" },
                    perfil.esPremium ? "PASE COMPLETO VIP" : "ESPECTADOR GRATUITO"
                )
            ),
            e("div", { className: "linea-escena", "aria-hidden": true })
        ),

        e(
            "section",
            { className: "seccion-reparto" },
            e("h2", { className: "titulo-seccion" }, "MIS HISTORIAS FAVORITAS"),
            e(
                "div",
                { className: "reparto-contenedor" },
                e(
                    "article",
                    { className: "tarjeta-reparto" },
                    e(
                        "div",
                        null,
                        e("p", { className: "reparto-tipo" }, "PELÍCULA FAVORITA"),
                        e("h3", null, perfil.pelicula || "Sin seleccionar")
                    )
                ),
                e(
                    "article",
                    { className: "tarjeta-reparto" },
                    e(
                        "div",
                        null,
                        e("p", { className: "reparto-tipo" }, "SERIE FAVORITA"),
                        e("h3", null, perfil.serie || "Sin seleccionar")
                    )
                )
            )
        ),

        e(
            "section",
            { className: "seccion-actividad" },
            e("h2", { className: "titulo-seccion" }, "MI ACTIVIDAD"),
            e(
                "div",
                { className: "rueda-cine" },
                e(
                    "div",
                    { className: "rueda-encabezado" },
                    e(
                        "div",
                        { className: "rueda-controles" },
                        e(
                            "button",
                            {
                                type: "button",
                                className: "flecha-rueda",
                                "aria-label": "Girar a la izquierda",
                                onClick: () => girarRueda(-1)
                            },
                            "❮"
                        ),
                        e(
                            "button",
                            {
                                type: "button",
                                className: "flecha-rueda",
                                "aria-label": "Girar a la derecha",
                                onClick: () => girarRueda(1)
                            },
                            "❯"
                        )
                    )
                ),
                e(
                    "div",
                    { className: "escenario-rueda" },
                    e("div", { className: "rueda-fondo", "aria-hidden": true }),
                    accesosActividad.map((acceso, indice) => {
                        const posicion = posicionTarjeta(indice);
                        const activa = posicion === "centro";

                        return e(
                            "div",
                            {
                                key: acceso.campo,
                                className: "rueda-tarjeta posicion-" + posicion,
                                onClick: activa ? undefined : () => seleccionarTarjeta(indice),
                                onKeyDown: evento => {
                                    if (evento.key === "Enter" || evento.key === " ") {
                                        evento.preventDefault();
                                        window.location.href = acceso.enlace;
                                    }
                                },
                                role: "link",
                                tabIndex: 0,
                                "aria-label": activa ? undefined : "Seleccionar " + acceso.nombre
                            },
                            e("span", { className: "numero-tarjeta" }, acceso.numero),
                            perfil.esPremium
                                ? e("img", {
                                    src: perfil[acceso.campo] || "/imagenes/perfiles/Favoritos.jpeg",
                                    alt: acceso.nombre,
                                    className: "rueda-imagen"
                                })
                                : e(
                                    "div",
                                    {
                                        className: "rueda-imagen",
                                        style: {
                                            display: "grid",
                                            placeItems: "center",
                                            fontSize: "48px",
                                            background: "#352245",
                                            color: "#e8d2aa",
                                            margin: "0 auto"
                                        }
                                    },
                                    acceso.iconoGenerico
                                ),
                            e("h3", null, acceso.nombre),
                            e("p", { className: "rueda-descripcion" }, acceso.descripcion),
                            activa
                                ? e(
                                    "a",
                                    {
                                        href: acceso.enlace,
                                        className: "boton-explorar",
                                        onClick: (evento) => {
                                            evento.stopPropagation();
                                        }
                                    },
                                    "EXPLORAR"
                                )
                                : e(
                                    "span",
                                    { className: "rueda-seleccionar" },
                                    "SELECCIONAR"
                                )
                        );
                    })
                ),
                e(
                    "div",
                    { className: "indicadores-rueda" },
                    accesosActividad.map((acceso, indice) =>
                        e("button", {
                            key: acceso.campo,
                            type: "button",
                            className: "punto-rueda " + (indice === indiceActivo ? "punto-activo" : ""),
                            "aria-label": "Seleccionar " + acceso.nombre,
                            "aria-pressed": indice === indiceActivo,
                            onClick: () => {
                                window.location.href = acceso.enlace;
                            }
                        })
                    )
                )
            )
        ),

        e(
            "section",
            { className: "seccion-reparto" },
            e("h2", { className: "titulo-seccion" }, "HISTORIAL DE COMPRAS"),
            cargandoCompras
                ? e("p", { className: "rueda-descripcion" }, "Cargando historial...")
                : historialCompras.length === 0
                    ? e(
                        "div",
                        { className: "tarjeta-reparto", style: { justifyContent: "space-between", alignItems: "center", gap: "16px", flexWrap: "wrap" } },
                        e(
                            "div",
                            null,
                            e("p", { className: "reparto-tipo" }, "SIN MOVIMIENTOS REGISTRADOS"),
                            e("h3", null, "Aún no tienes compras de películas, series o membresías.")
                        ),
                        e("a", { href: "/?vip=1", className: "boton-explorar" }, "EXPLORAR PLANES Y CATÁLOGO")
                    )
                    : e(
                        "div",
                        { className: "reparto-contenedor" },
                        historialCompras.map((compra, idx) =>
                            e(
                                "article",
                                { className: "tarjeta-reparto", key: compra.id || idx },
                                e(
                                    "div",
                                    null,
                                    e(
                                        "p",
                                        { className: "reparto-tipo" },
                                        `${(compra.tipo || "COMPRA").toUpperCase()} · ${compra.fecha || "Fecha reciente"}`
                                    ),
                                    e("h3", null, compra.titulo || "Membresía VIP"),
                                    e(
                                        "p",
                                        { className: "rueda-descripcion", style: { marginTop: "6px" } },
                                        `Total pagado: $${Number(compra.monto || 0).toFixed(2)} MXN`
                                    )
                                )
                            )
                        )
                    )
        ),

        editando && e(
            "div",
            {
                className: "fondo-modal",
                onMouseDown: evento => {
                    if (evento.target === evento.currentTarget) {
                        cancelarEdicion();
                    }
                }
            },
            e(
                "form",
                { className: "modal-editar", onSubmit: guardarCambios },
                e(
                    "div",
                    { className: "modal-encabezado" },
                    e("h2", null, perfil.esPremium ? "PERSONALIZAR PERFIL VIP" : "EDITAR PERFIL"),
                    e(
                        "button",
                        {
                            type: "button",
                            className: "cerrar-modal",
                            disabled: procesando,
                            onClick: cancelarEdicion
                        },
                        "×"
                    )
                ),

                e("h3", { className: "subtitulo-editor" }, "DATOS DEL ESPECTADOR"),
                campoTexto("nombre", "Nombre de usuario"),
                campoTexto("pelicula", "Película favorita"),
                campoTexto("serie", "Serie favorita"),

                !perfil.esPremium && e(
                    "div",
                    {
                        style: {
                            padding: "16px",
                            margin: "16px 0",
                            border: "1px solid #e8d2aa",
                            borderRadius: "10px",
                            background: "#2d193d"
                        }
                    },
                    e(
                        "p",
                        { style: { margin: "0 0 12px", fontSize: "14px", color: "#fff1d4" } },
                        "🔒 En el plan gratuito tienes el ícono base y los símbolos genéricos (♥ / ☰ / ★). Hazte VIP para cambiar la paleta de colores de TODO el catálogo y personalizar tu foto y portadas."
                    ),
                    e(
                        "a",
                        {
                            href: "/?vip=1",
                            className: "boton-guardar",
                            style: { display: "inline-block", textDecoration: "none", fontSize: "13px" }
                        },
                        "★ ACTIVAR MEMBRESÍA VIP"
                    )
                ),

                perfil.esPremium && e(
                    React.Fragment,
                    null,
                    e("h3", { className: "subtitulo-editor" }, "COLORIMETRÍA DE TODO EL CATÁLOGO (VIP)"),
                    e(
                        "div",
                        {
                            style: {
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(195px, 1fr))",
                                gap: "10px",
                                marginBottom: "18px"
                            }
                        },
                        TEMAS_COLOR.map(tema => {
                            const seleccionado = (formulario.tema || "morado-clasico") === tema.id;
                            return e(
                                "button",
                                {
                                    key: tema.id,
                                    type: "button",
                                    onClick: () => cambiarCampo("tema", tema.id),
                                    style: {
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "8px",
                                        padding: "10px 12px",
                                        borderRadius: "10px",
                                        border: seleccionado ? "2px solid #fff6dc" : "1px solid #755b82",
                                        background: tema.vars.panel,
                                        color: tema.vars.texto,
                                        textAlign: "left",
                                        cursor: "pointer"
                                    }
                                },
                                e(
                                    "div",
                                    { style: { display: "flex", gap: "5px" } },
                                    tema.muestras.map(hex =>
                                        e("span", {
                                            key: hex,
                                            style: {
                                                width: "18px",
                                                height: "18px",
                                                borderRadius: "50%",
                                                backgroundColor: hex,
                                                border: "1px solid #ffffff55"
                                            }
                                        })
                                    )
                                ),
                                e("strong", { style: { fontSize: "12px" } }, tema.nombre)
                            );
                        })
                    ),

                    e("h3", { className: "subtitulo-editor" }, "FOTO DE PERFIL (VIP)"),
                    campoImagen("foto", "Subir foto personalizada"),

                    e("h3", { className: "subtitulo-editor" }, "IMÁGENES DE MI ACTIVIDAD (VIP)"),
                    campoImagen("imagenFavoritos", "Imagen de Favoritos"),
                    campoImagen("imagenLista", "Imagen de Mi lista"),
                    campoImagen("imagenResenas", "Imagen de Reseñas")
                ),

                procesando && e("p", { className: "mensaje-cargando" }, "Procesando imagen..."),
                error && e("p", { className: "mensaje-error", role: "alert" }, error),
                e(
                    "div",
                    { className: "botones-formulario" },
                    e(
                        "button",
                        { type: "submit", className: "boton-guardar", disabled: procesando },
                        "GUARDAR CAMBIOS"
                    ),
                    e(
                        "button",
                        { type: "button", className: "boton-cancelar", disabled: procesando, onClick: cancelarEdicion },
                        "CANCELAR"
                    )
                )
            )
        )
    );
}

const contenedor = document.getElementById("perfil-react");

if (contenedor) {
    ReactDOM.createRoot(contenedor).render(e(Perfil));
}