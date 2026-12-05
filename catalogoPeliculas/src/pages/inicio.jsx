import { useEffect, useRef, useState } from "react";
import { catalogo } from "../data/catalogo";
import { aplicarTemaCompleto } from "../data/temaGlobal";
import "../styles/inicio.css";
import Favoritos from "./favoritos";

const generos = [
  ["Todos", "Todos", "general"],
  ["Thriller", "Thriller", "thriller"],
  ["Romance", "Romance", "romance"],
  ["Animación", "Animada", "animada"],
  ["Comedia", "Comedia", "comedia"],
  ["Terror", "Terror", "terror"],
  ["Acción", "Acción", "accion"],
  ["Ciencia ficción", "Sci-fi", "scifi"],
  ["Drama", "Drama", "general"],
  ["Fantasía", "Fantasía", "general"],
  ["Aventura", "Aventura", "general"],
  ["Crimen", "Crimen", "general"],
];

const PERFILES_BASE = [
  {
    id: "perfil-principal",
    nombre: "Usuario",
    foto: "/imagenes/perfiles/perfil-defecto.jpg",
    pelicula: "Fantastic Mr. Fox",
    serie: "Avatar The Last Airbender",
    esPremium: false,
    tema: "morado-clasico",
    imagenFavoritos: "/imagenes/perfiles/Favoritos.jpeg",
    imagenLista: "/imagenes/perfiles/Lista.jpeg",
    imagenResenas: "/imagenes/perfiles/Reseñas.jpeg",
  },
  {
    id: "perfil-invitado",
    nombre: "Cinéfilo VIP",
    foto: "/imagenes/perfiles/FotoPerfil.jpeg",
    pelicula: "Paprika",
    serie: "Breaking Bad",
    esPremium: true,
    tema: "prusia-naranja",
    imagenFavoritos: "/imagenes/perfiles/Favoritos.jpeg",
    imagenLista: "/imagenes/perfiles/Lista.jpeg",
    imagenResenas: "/imagenes/perfiles/Reseñas.jpeg",
  },
];

function normalizar(texto) {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function leerDatoGuardado(clave, valorInicial) {
  try {
    return JSON.parse(localStorage.getItem(clave)) ?? valorInicial;
  } catch {
    return valorInicial;
  }
}

function leerListaGuardada(clave) {
  const datos = leerDatoGuardado(clave, []);
  return Array.isArray(datos)
    ? datos.filter((dato) => typeof dato === "string")
    : [];
}

function leerCalificaciones() {
  const datos = leerDatoGuardado("peliculas-calificaciones", {});
  if (!datos || typeof datos !== "object" || Array.isArray(datos)) {
    return {};
  }
  return Object.fromEntries(
    Object.entries(datos).filter(
      ([, valor]) => Number.isInteger(valor) && valor >= 1 && valor <= 10
    )
  );
}

// Garantiza que Gratuito tenga perfil-defecto.jpg y VIP tenga FotoPerfil.jpeg (la foca)
function limpiarPerfil(p) {
  if (!p.esPremium) {
    return {
      ...p,
      foto: "/imagenes/perfiles/perfil-defecto.jpg",
      tema: "morado-clasico",
    };
  }
  const esFotoViejaGato =
    !p.foto ||
    p.foto.includes("Favoritos") ||
    p.foto.includes("perfil-defecto");
  return {
    ...p,
    foto: esFotoViejaGato ? "/imagenes/perfiles/FotoPerfil.jpeg" : p.foto,
  };
}

function leerPerfiles() {
  const guardados = leerDatoGuardado("perfilesUsuarios", null);
  if (Array.isArray(guardados) && guardados.length > 0) {
    const limpios = guardados.map(limpiarPerfil);
    localStorage.setItem("perfilesUsuarios", JSON.stringify(limpios));
    return limpios;
  }
  localStorage.setItem("perfilesUsuarios", JSON.stringify(PERFILES_BASE));
  return PERFILES_BASE;
}

function Icono({ nombre }) {
  const dibujos = {
    inicio: (
      <>
        <path d="m3 10 9-7 9 7v11H3Z" />
        <path d="M9 21v-8h6v8" />
      </>
    ),
    buscar: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    lista: (
      <>
        <path d="M9 6h12M9 12h12M9 18h12" />
        <path d="M3 6h1M3 12h1M3 18h1" />
      </>
    ),
    corazon: (
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
    ),
    flecha: <path d="m9 5 7 7-7 7" />,
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {dibujos[nombre]}
    </svg>
  );
}

function Imagen({ src, alt, className = "" }) {
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    setFallo(false);
  }, [src]);

  if (fallo || !src) {
    return (
      <span
        className={`imagen-pendiente ${className}`}
        role="img"
        aria-label={alt}
      />
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFallo(true)}
    />
  );
}

function centrarTarjeta(carrusel, tarjeta, suave = true) {
  if (!carrusel || !tarjeta) return;
  const reducirMovimiento = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  carrusel.scrollTo({
    left:
      tarjeta.offsetLeft +
      tarjeta.offsetWidth / 2 -
      carrusel.clientWidth / 2,
    behavior: suave && !reducirMovimiento ? "smooth" : "auto",
  });
}

export default function Inicio() {
  const parametros = new URLSearchParams(window.location.search);

  const [perfiles, setPerfiles] = useState(leerPerfiles);
  const [pantallaPerfiles, setPantallaPerfiles] = useState(() => {
    if (parametros.get("cambiarPerfil") === "1") return true;
    return !sessionStorage.getItem("sesionIniciada");
  });
  const [creandoPerfil, setCreandoPerfil] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState("");

  const [usuario, setUsuario] = useState(() => {
    const activo = leerDatoGuardado("perfilUsuario", null);
    if (activo && activo.nombre) {
      const limpio = limpiarPerfil(activo);
      localStorage.setItem("perfilUsuario", JSON.stringify(limpio));
      return limpio;
    }
    return leerPerfiles()[0];
  });

  const [modalVip, setModalVip] = useState(() => parametros.get("vip") === "1");
  const [planVip, setPlanVip] = useState("mensual");
  const [tarjetaNombre, setTarjetaNombre] = useState("");
  const [tarjetaNumero, setTarjetaNumero] = useState("");
  const [tarjetaExp, setTarjetaExp] = useState("");
  const [tarjetaCvv, setTarjetaCvv] = useState("");
  const [errorVip, setErrorVip] = useState("");

  const [compraIndividual, setCompraIndividual] = useState(null);
  const [comprasUsuario, setComprasUsuario] = useState(() =>
    leerDatoGuardado("historialCompras", [])
  );

  async function registrarMovimientoCompra(nuevoRegistro) {
    const actualizada = [nuevoRegistro, ...comprasUsuario];
    setComprasUsuario(actualizada);
    localStorage.setItem("historialCompras", JSON.stringify(actualizada));

    try {
      await fetch("http://localhost:3000/api/compras", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nuevoRegistro),
      });
    } catch {
      // Si el backend aún no está encendido, queda guardado en localStorage
    }
  }

  const [temporadaActiva, setTemporadaActiva] = useState(1);
  const [episodioReproduciendo, setEpisodioReproduciendo] = useState("");

  useEffect(() => {
    if (pantallaPerfiles) {
      aplicarTemaCompleto("morado-clasico", false);
    } else {
      aplicarTemaCompleto(usuario.tema, usuario.esPremium);
    }
  }, [usuario.tema, usuario.esPremium, pantallaPerfiles]);

  useEffect(() => {
    function actualizarUsuario() {
      const actualizado = leerDatoGuardado("perfilUsuario", null);
      if (actualizado && actualizado.nombre) {
        setUsuario(limpiarPerfil(actualizado));
        setPerfiles(leerPerfiles());
      }
    }
    window.addEventListener("pageshow", actualizarUsuario);
    window.addEventListener("storage", actualizarUsuario);
    return () => {
      window.removeEventListener("pageshow", actualizarUsuario);
      window.removeEventListener("storage", actualizarUsuario);
    };
  }, []);

  function seleccionarPerfil(perfilElegido) {
    const limpio = limpiarPerfil(perfilElegido);
    localStorage.setItem("perfilUsuario", JSON.stringify(limpio));
    sessionStorage.setItem("sesionIniciada", "1");
    setUsuario(limpio);
    setPantallaPerfiles(false);
    if (window.location.search.includes("cambiarPerfil")) {
      window.history.replaceState({}, "", "/");
    }
  }

  function crearNuevoPerfil(e) {
    e.preventDefault();
    const limpio = nuevoNombre.trim();
    if (!limpio) return;
    const creado = {
      id: "perfil-" + Date.now(),
      nombre: limpio,
      foto: "/imagenes/perfiles/perfil-defecto.jpg",
      pelicula: "Shrek 2",
      serie: "Avatar The Last Airbender",
      esPremium: false,
      tema: "morado-clasico",
      imagenFavoritos: "/imagenes/perfiles/Favoritos.jpeg",
      imagenLista: "/imagenes/perfiles/Lista.jpeg",
      imagenResenas: "/imagenes/perfiles/Reseñas.jpeg",
    };
    const actualizada = [...perfiles, creado];
    setPerfiles(actualizada);
    localStorage.setItem("perfilesUsuarios", JSON.stringify(actualizada));
    setNuevoNombre("");
    setCreandoPerfil(false);
    seleccionarPerfil(creado);
  }

  async function confirmarMembresia(e) {
    e.preventDefault();
    const digitos = tarjetaNumero.replace(/\s+/g, "");
    if (tarjetaNombre.trim().length < 3) {
      setErrorVip("Ingresa el nombre del titular de la tarjeta.");
      return;
    }
    if (!/^\d{16}$/.test(digitos)) {
      setErrorVip("El número de tarjeta debe tener 16 dígitos.");
      return;
    }
    if (!/^\d{2}\/\d{2}$/.test(tarjetaExp.trim())) {
      setErrorVip("Usa el formato MM/AA para el vencimiento.");
      return;
    }
    if (!/^\d{3,4}$/.test(tarjetaCvv.trim())) {
      setErrorVip("Ingresa un CVV válido de 3 o 4 dígitos.");
      return;
    }

    const fechaHoy = new Date().toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    if (compraIndividual) {
      await registrarMovimientoCompra({
        id: "comp-" + Date.now(),
        usuarioId: usuario.id,
        contenidoId: compraIndividual.id,
        titulo: compraIndividual.titulo,
        tipo: `${compraIndividual.tipo} individual`,
        monto: compraIndividual.tipo === "Serie" ? 149 : 79,
        fecha: fechaHoy,
      });

      setCompraIndividual(null);
      setModalVip(false);
      setErrorVip("");
      return;
    }

    const montoPlan = planVip === "anual" ? 899 : 99;
    const nombrePlan =
      planVip === "anual" ? "Membresía Anual VIP" : "Membresía Mensual VIP";

    await registrarMovimientoCompra({
      id: "comp-" + Date.now(),
      usuarioId: usuario.id,
      contenidoId: null,
      titulo: nombrePlan,
      tipo: planVip === "anual" ? "Membresía Anual" : "Membresía Mensual",
      monto: montoPlan,
      fecha: fechaHoy,
    });

    const usuarioVip = {
      ...usuario,
      esPremium: true,
      foto: "/imagenes/perfiles/FotoPerfil.jpeg",
    };
    const listaActualizada = perfiles.map((p) =>
      p.id === usuarioVip.id ? usuarioVip : p
    );

    localStorage.setItem("perfilUsuario", JSON.stringify(usuarioVip));
    localStorage.setItem("perfilesUsuarios", JSON.stringify(listaActualizada));
    setUsuario(usuarioVip);
    setPerfiles(listaActualizada);
    setModalVip(false);
    setErrorVip("");
    if (window.location.search.includes("vip")) {
      window.history.replaceState({}, "", "/");
    }
  }

  const [genero, setGenero] = useState(parametros.get("genero") || "Todos");
  const [tipo, setTipo] = useState("Todos");
  const [busqueda, setBusqueda] = useState(parametros.get("busqueda") || "");
  const [vista, setVista] = useState(parametros.get("vista") || "inicio");
  const [seleccionado, setSeleccionado] = useState("shrek2");

  const [favoritos, setFavoritos] = useState(() =>
    leerListaGuardada("peliculas-favoritas")
  );
  const [miLista, setMiLista] = useState(() =>
    leerListaGuardada("peliculas-mi-lista")
  );
  const [calificaciones, setCalificaciones] = useState(leerCalificaciones);

  const [detalle, setDetalle] = useState(() => {
    const id = new URLSearchParams(window.location.search).get("pelicula");
    return catalogo.find((contenido) => contenido.id === id) ?? null;
  });
  const [animando, setAnimando] = useState(false);

  const carruselRef = useRef(null);
  const buscadorRef = useRef(null);
  const dialogoRef = useRef(null);
  const temporizadorRef = useRef(null);
  const cuadroRef = useRef(null);
  const botonAnteriorRef = useRef(null);
  const seleccionRef = useRef("shrek2");
  const bloqueoAperturaRef = useRef(false);

  const visibles = catalogo.filter((contenido) => {
    const coincideGenero =
      genero === "Todos" || contenido.generos.includes(genero);
    const coincideTipo = tipo === "Todos" || contenido.tipo === tipo;
    const coincideBusqueda = normalizar(contenido.titulo).includes(
      normalizar(busqueda.trim())
    );
    return coincideGenero && coincideTipo && coincideBusqueda;
  });

  const firmaVisibles = visibles.map((c) => c.id).join("|");
  const activa =
    visibles.find((c) => c.id === seleccionado) ?? visibles[0];
  const indiceActivo = visibles.findIndex((c) => c.id === activa?.id);

  useEffect(() => {
    try {
      localStorage.setItem("peliculas-favoritas", JSON.stringify(favoritos));
    } catch {}
  }, [favoritos]);

  useEffect(() => {
    try {
      localStorage.setItem("peliculas-mi-lista", JSON.stringify(miLista));
    } catch {}
  }, [miLista]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "peliculas-calificaciones",
        JSON.stringify(calificaciones)
      );
    } catch {}
  }, [calificaciones]);

  useEffect(() => {
    const carrusel = carruselRef.current;
    if (!carrusel) return;

    const tarjetas = Array.from(
      carrusel.querySelectorAll("[data-contenido]")
    );
    const objetivo =
      tarjetas.find(
        (tarjeta) => tarjeta.dataset.contenido === seleccionRef.current
      ) ?? tarjetas[0];

    if (!objetivo) return;

    seleccionRef.current = objetivo.dataset.contenido;
    setSeleccionado(objetivo.dataset.contenido);

    const frame = requestAnimationFrame(() => {
      centrarTarjeta(carrusel, objetivo, false);
    });

    const observador = new ResizeObserver(() => {
      const actual = tarjetas.find(
        (tarjeta) => tarjeta.dataset.contenido === seleccionRef.current
      );
      centrarTarjeta(carrusel, actual, false);
    });

    observador.observe(carrusel);

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(cuadroRef.current);
      observador.disconnect();
    };
  }, [firmaVisibles, vista, pantallaPerfiles]);

  useEffect(() => {
    if (detalle) {
      setTemporadaActiva(1);
      setEpisodioReproduciendo("");
      if (!dialogoRef.current?.open) {
        dialogoRef.current?.showModal();
      }
    }
  }, [detalle]);

  useEffect(() => {
    return () => {
      clearTimeout(temporizadorRef.current);
      cancelAnimationFrame(cuadroRef.current);
    };
  }, []);

  function registrarSeleccion(id) {
    seleccionRef.current = id;
    setSeleccionado(id);
  }

  function detectarCentro() {
    cancelAnimationFrame(cuadroRef.current);
    cuadroRef.current = requestAnimationFrame(() => {
      const carrusel = carruselRef.current;
      if (!carrusel) return;
      const centro = carrusel.scrollLeft + carrusel.clientWidth / 2;
      let tarjetaCercana = null;
      let distanciaMenor = Infinity;

      carrusel.querySelectorAll("[data-contenido]").forEach((tarjeta) => {
        const centroTarjeta = tarjeta.offsetLeft + tarjeta.offsetWidth / 2;
        const dist = Math.abs(centroTarjeta - centro);
        if (dist < distanciaMenor) {
          distanciaMenor = dist;
          tarjetaCercana = tarjeta;
        }
      });

      if (
        tarjetaCercana &&
        tarjetaCercana.dataset.contenido !== seleccionRef.current
      ) {
        registrarSeleccion(tarjetaCercana.dataset.contenido);
      }
    });
  }

  function irAIndice(indice) {
    const carrusel = carruselRef.current;
    const tarjetas = carrusel?.querySelectorAll("[data-contenido]");
    if (tarjetas?.[indice]) {
      centrarTarjeta(carrusel, tarjetas[indice]);
    }
  }

  function manejarTeclado(evento) {
    let destino;
    if (evento.key === "ArrowRight") destino = indiceActivo + 1;
    if (evento.key === "ArrowLeft") destino = indiceActivo - 1;
    if (evento.key === "Home") destino = 0;
    if (evento.key === "End") destino = visibles.length - 1;

    if (destino === undefined || visibles.length === 0) return;
    evento.preventDefault();

    const indice = Math.max(0, Math.min(visibles.length - 1, destino));
    irAIndice(indice);

    const tarjetas = carruselRef.current?.querySelectorAll("[data-contenido]");
    tarjetas?.[indice]?.focus({ preventScroll: true });
  }

  function cambiarVista(nuevaVista) {
    setVista(nuevaVista);
    setGenero("Todos");
    setTipo("Todos");
    setBusqueda("");
  }

  function alternarFavorito(id) {
    setFavoritos((actuales) =>
      actuales.includes(id)
        ? actuales.filter((actual) => actual !== id)
        : [...actuales, id]
    );
  }

  function alternarMiLista(id) {
    setMiLista((actuales) =>
      actuales.includes(id)
        ? actuales.filter((actual) => actual !== id)
        : [...actuales, id]
    );
  }

  function calificarContenido(id, valor) {
    setCalificaciones((actuales) => {
      const siguientes = { ...actuales };
      if (valor === "") {
        delete siguientes[id];
      } else {
        const puntuacion = Number(valor);
        if (!Number.isInteger(puntuacion) || puntuacion < 1 || puntuacion > 10) {
          return actuales;
        }
        siguientes[id] = puntuacion;
      }
      return siguientes;
    });
  }

  function abrirDetalle(contenido, boton) {
    if (bloqueoAperturaRef.current) return;
    botonAnteriorRef.current = boton;

    const reducirMovimiento = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducirMovimiento) {
      setDetalle(contenido);
      return;
    }

    bloqueoAperturaRef.current = true;
    setAnimando(true);

    temporizadorRef.current = window.setTimeout(() => {
      setAnimando(false);
      bloqueoAperturaRef.current = false;
      setDetalle(contenido);
    }, 650);
  }

  function cerrarDetalle() {
    dialogoRef.current?.close();
  }

  function alCerrarDetalle() {
    setDetalle(null);
    if (botonAnteriorRef.current?.isConnected) {
      botonAnteriorRef.current.focus({ preventScroll: true });
    } else {
      buscadorRef.current?.focus({ preventScroll: true });
    }
  }

  if (pantallaPerfiles) {
    return (
      <div className="cine-perfiles-pantalla">
        <div className="claqueta-fondo" aria-hidden="true">
          <div className="claqueta-brazo" />
          <div className="claqueta-base" />
          <span className="claqueta-tornillo" />
        </div>

        <div className="cine-perfiles-contenedor">
          <p className="datos-cine">CARTELERA PERSONALIZADA</p>
          <h1 className="cine-perfiles-titulo">¿QUIÉN DESEA INGRESAR?</h1>

          <div className="cine-perfiles-lista">
            {perfiles.map((p) => {
              const fotoPerfil = p.esPremium
                ? p.foto || "/imagenes/perfiles/FotoPerfil.jpeg"
                : "/imagenes/perfiles/perfil-defecto.jpg";
              return (
                <button
                  key={p.id}
                  type="button"
                  className="cine-perfil-tarjeta"
                  onClick={() => seleccionarPerfil(p)}
                >
                  <div className="cine-perfil-marco">
                    <img
                      src={fotoPerfil}
                      alt={p.nombre}
                      onError={(e) => {
                        e.currentTarget.src =
                          "/imagenes/perfiles/perfil-defecto.jpg";
                      }}
                    />
                    {p.esPremium && (
                      <span className="cine-perfil-insignia">★ VIP</span>
                    )}
                  </div>
                  <strong>{p.nombre}</strong>
                  <small>
                    {p.esPremium ? "Pase Completo VIP" : "Plan Gratuito"}
                  </small>
                </button>
              );
            })}

            <button
              type="button"
              className="cine-perfil-tarjeta cine-perfil-agregar"
              onClick={() => setCreandoPerfil(true)}
            >
              <div className="cine-perfil-marco cine-perfil-mas">+</div>
              <strong>Nuevo perfil</strong>
              <small>Colorimetría e ícono base</small>
            </button>
          </div>

          {creandoPerfil && (
            <form className="cine-perfil-form" onSubmit={crearNuevoPerfil}>
              <h2>Crear espectador</h2>
              <p className="cine-perfil-nota">
                Se creará con el ícono y la colorimetría por defecto. Podrás
                personalizarlo desde tu perfil al activar VIP.
              </p>

              <label>
                <span>Nombre del perfil</span>
                <input
                  type="text"
                  maxLength={25}
                  placeholder="Ej. Citlali"
                  value={nuevoNombre}
                  onChange={(e) => setNuevoNombre(e.target.value)}
                  required
                />
              </label>

              <div className="cine-perfil-form-acciones">
                <button
                  type="button"
                  onClick={() => setCreandoPerfil(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="cine-boton-crema">
                  Entrar
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    );
  }

  const temporadaActualObj = detalle?.temporadas?.find(
    (t) => t.numero === temporadaActiva
  );

  const tituloCompradoIndividual = comprasUsuario.some(
    (c) => c.usuarioId === usuario.id && c.contenidoId === detalle?.id
  );

  const peliculaBloqueadaVip =
    detalle?.tipo === "Película" &&
    detalle?.esEstrenoVip &&
    !usuario.esPremium &&
    !tituloCompradoIndividual;

  const serieBloqueadaVip =
    detalle?.tipo === "Serie" &&
    temporadaActiva > 1 &&
    !usuario.esPremium &&
    !tituloCompradoIndividual;

  const contenidoBloqueadoVip = peliculaBloqueadaVip || serieBloqueadaVip;

  const fotoAvatarLateral = usuario.esPremium
    ? usuario.foto || "/imagenes/perfiles/FotoPerfil.jpeg"
    : "/imagenes/perfiles/perfil-defecto.jpg";

  return (
    <div className="cine-app">
      <aside className="cine-menu">
        <div
          className="cine-usuario"
          onClick={() => (window.location.href = "/src/pages/perfil.html")}
          role="button"
          tabIndex={0}
          title="Ir a mi perfil"
          onKeyDown={(evento) => {
            if (evento.key === "Enter" || evento.key === " ") {
              evento.preventDefault();
              window.location.href = "/src/pages/perfil.html";
            }
          }}
        >
          <Imagen
            src={fotoAvatarLateral}
            alt="Foto de perfil"
            className="cine-avatar"
          />
          <span>{usuario.nombre || "Usuario"}</span>
          {usuario.esPremium && (
            <small className="cine-badge-vip">★ VIP</small>
          )}
        </div>

        <nav aria-label="Navegación principal">
          <button
            type="button"
            className={vista === "inicio" ? "menu-activo" : ""}
            onClick={() => cambiarVista("inicio")}
          >
            <span className="cine-icono">
              <Icono nombre="inicio" />
            </span>
            Inicio
          </button>

          <button
            type="button"
            onClick={() => (window.location.href = "/src/pages/buscador.html")}
          >
            <span className="cine-icono">
              <Icono nombre="buscar" />
            </span>
            Buscar
          </button>

          <button
            type="button"
            className={vista === "favoritos" ? "menu-activo" : ""}
            onClick={() => cambiarVista("favoritos")}
          >
            <span className="cine-icono">
              <Icono nombre="corazon" />
            </span>
            Favoritos
          </button>

          <button
            type="button"
            className={vista === "lista" ? "menu-activo" : ""}
            onClick={() => cambiarVista("lista")}
          >
            <span className="cine-icono">
              <Icono nombre="lista" />
            </span>
            Mi lista
          </button>

          <button
            type="button"
            className={vista === "calificadas" ? "menu-activo" : ""}
            onClick={() => cambiarVista("calificadas")}
          >
            <span className="cine-icono estrella-menu" aria-hidden="true">
              ☆
            </span>
            Mis reseñas
          </button>

          <button
            type="button"
            onClick={() => setPantallaPerfiles(true)}
            title="Cambiar de perfil"
          >
            <span className="cine-icono" aria-hidden="true">
              ⇄
            </span>
            Perfiles
          </button>
        </nav>
      </aside>

      <main
        className={`cine-principal ${
          vista !== "inicio" ? "cine-principal-colecciones" : ""
        }`}
      >
        <div className="fondo-escena" aria-hidden="true">
          {vista === "inicio" && activa && (
            <img
              key={activa.id}
              src={activa.fondo}
              alt=""
              onError={(evento) => {
                evento.currentTarget.style.visibility = "hidden";
              }}
            />
          )}
        </div>

        <div className="claqueta-fondo" aria-hidden="true">
          <div className="claqueta-brazo" />
          <div className="claqueta-base" />
          <span className="claqueta-tornillo" />
        </div>

        <div className="contenido-frontal">
          {vista === "inicio" ? (
            <>
              <h1 className="solo-lectores">Catálogo de películas y series</h1>

              <div className="cine-herramientas">
                <div className="cine-tipos" aria-label="Tipo de contenido">
                  {["Todos", "Película", "Serie"].map((opcion) => (
                    <button
                      type="button"
                      key={opcion}
                      aria-pressed={tipo === opcion}
                      className={tipo === opcion ? "tipo-activo" : ""}
                      onClick={() => setTipo(opcion)}
                    >
                      {opcion === "Todos"
                        ? "Todo"
                        : opcion === "Película"
                          ? "Películas"
                          : "Series"}
                    </button>
                  ))}
                </div>

                <label className="cine-buscador">
                  <Icono nombre="buscar" />
                  <span className="solo-lectores">Buscar por título</span>
                  <input
                    ref={buscadorRef}
                    type="search"
                    placeholder="Buscar una historia..."
                    value={busqueda}
                    onChange={(evento) => setBusqueda(evento.target.value)}
                  />
                </label>
              </div>

              <div className="cinta-generos" aria-label="Géneros">
                <div className="cinta-opciones">
                  {generos.map(([valor, etiqueta, fuente]) => (
                    <button
                      key={valor}
                      type="button"
                      aria-pressed={genero === valor}
                      className={`fuente-${fuente} ${
                        genero === valor ? "genero-activo" : ""
                      }`}
                      onClick={() => setGenero(valor)}
                    >
                      {etiqueta}
                    </button>
                  ))}
                </div>
              </div>

              {activa ? (
                <>
                  <section
                    className="escenario"
                    aria-label="Carrusel del catálogo"
                  >
                    <button
                      type="button"
                      className="flecha-carrusel flecha-izquierda"
                      aria-label="Título anterior"
                      disabled={indiceActivo <= 0}
                      onClick={() => irAIndice(indiceActivo - 1)}
                    >
                      <Icono nombre="flecha" />
                    </button>

                    <div
                      className="carrusel-cine"
                      ref={carruselRef}
                      onScroll={detectarCentro}
                      onKeyDown={manejarTeclado}
                    >
                      {visibles.map((contenido, indice) => {
                        const esActiva = activa.id === contenido.id;
                        return (
                          <button
                            type="button"
                            key={contenido.id}
                            data-contenido={contenido.id}
                            className={`posicion-cartel ${
                              esActiva ? "posicion-activa" : ""
                            }`}
                            aria-pressed={esActiva}
                            aria-label={
                              esActiva
                                ? `Ver detalles de ${contenido.titulo}`
                                : `Centrar ${contenido.titulo}`
                            }
                            onClick={(evento) => {
                              if (esActiva) {
                                abrirDetalle(contenido, evento.currentTarget);
                              } else {
                                irAIndice(indice);
                              }
                            }}
                          >
                            <span className="cartel-visual">
                              <Imagen
                                src={contenido.poster}
                                alt={contenido.titulo}
                                className="cartel-imagen"
                              />
                              {contenido.esEstrenoVip && (
                                <span className="etiqueta-estreno-vip">
                                  ★ ESTRENO VIP
                                </span>
                              )}
                              <span className="cartel-sombra" />
                              <span className="cartel-textos">
                                <strong>{contenido.titulo}</strong>
                                <small>{contenido.generos[0]}</small>
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      className="flecha-carrusel flecha-derecha"
                      aria-label="Siguiente título"
                      disabled={indiceActivo >= visibles.length - 1}
                      onClick={() => irAIndice(indiceActivo + 1)}
                    >
                      <Icono nombre="flecha" />
                    </button>
                  </section>

                  <div className="contador-cine">
                    <span>{String(indiceActivo + 1).padStart(2, "0")}</span>
                    <span className="contador-linea" />
                    <span>{visibles.length}</span>
                  </div>

                  <section className="sinopsis-cine" aria-live="polite">
                    <div className="separador-cine" aria-hidden="true">
                      <span>▽</span>
                    </div>

                    <div className="sinopsis-encabezado">
                      <div>
                        <p className="datos-cine">
                          {activa.anio} / {activa.tipo}
                          {activa.tipo === "Serie" &&
                            ` · ${activa.temporadas.length} temporadas`}
                          {activa.esEstrenoVip && " · ★ ESTRENO VIP (< 8 MESES)"}
                        </p>
                        <h2>{activa.titulo}</h2>
                      </div>

                      <button
                        type="button"
                        className={`boton-corazon ${
                          favoritos.includes(activa.id) ? "es-favorito" : ""
                        }`}
                        aria-label={
                          favoritos.includes(activa.id)
                            ? "Quitar de favoritos"
                            : "Agregar a favoritos"
                        }
                        aria-pressed={favoritos.includes(activa.id)}
                        onClick={() => alternarFavorito(activa.id)}
                      >
                        <Icono nombre="corazon" />
                      </button>
                    </div>

                    <p className="sinopsis-texto">{activa.sinopsis}</p>

                    <button
                      type="button"
                      className="boton-detalles"
                      onClick={(evento) =>
                        abrirDetalle(activa, evento.currentTarget)
                      }
                    >
                      Ver detalles
                      <span aria-hidden="true">↗</span>
                    </button>
                  </section>
                </>
              ) : (
                <section className="cine-vacio" role="status">
                  <h2>No hay títulos para mostrar</h2>
                  <p>Prueba con otra búsqueda o cambia los filtros.</p>
                </section>
              )}
            </>
          ) : (
            <Favoritos
              vista={vista}
              favoritos={favoritos}
              miLista={miLista}
              calificaciones={calificaciones}
              alCambiarVista={cambiarVista}
              alFavorito={alternarFavorito}
              alMiLista={alternarMiLista}
              alCalificar={calificarContenido}
              alVerDetalles={abrirDetalle}
            />
          )}
        </div>
      </main>

      {animando && (
        <div className="transicion-cine" role="status">
          <span className="solo-lectores">Abriendo detalles</span>
          <div className="mini-claqueta" aria-hidden="true">
            <div className="mini-brazo" />
            <div className="mini-cuerpo">
              <span>CARGANDO</span>
              <strong>ACCIÓN</strong>
            </div>
          </div>
        </div>
      )}

      <dialog
        className="detalle-dialogo"
        ref={dialogoRef}
        onClose={alCerrarDetalle}
        aria-labelledby="detalle-titulo"
      >
        {detalle && (
          <article
            className="detalle-contenido"
            style={{
              backgroundImage:
                `linear-gradient(90deg, #140e20eb, #140e2080), ` +
                `url("${detalle.fondo}")`,
            }}
          >
            <button
              type="button"
              className="cerrar-detalle"
              aria-label="Cerrar detalles"
              onClick={cerrarDetalle}
              autoFocus
            >
              ×
            </button>

            <div className="detalle-informacion">
              <p className="datos-cine">
                {detalle.anio} / {detalle.tipo}
                {detalle.esEstrenoVip && " · ★ ESTRENO VIP"}
              </p>

              <h2 id="detalle-titulo">{detalle.titulo}</h2>

              <div className="detalle-generos">
                {detalle.generos.map((nombre) => (
                  <span key={nombre}>{nombre}</span>
                ))}
              </div>

              <div className="acciones-detalle">
                <button
                  type="button"
                  className="accion-detalle"
                  onClick={() => {
                    if (contenidoBloqueadoVip) {
                      setCompraIndividual(null);
                      cerrarDetalle();
                      setModalVip(true);
                    } else {
                      setEpisodioReproduciendo(
                        detalle.tipo === "Serie"
                          ? `Reproduciendo T${temporadaActiva} · Ep. 1 de ${detalle.titulo}`
                          : `Reproduciendo ${detalle.titulo}...`
                      );
                    }
                  }}
                >
                  <span className="accion-circulo" aria-hidden="true">
                    {contenidoBloqueadoVip ? "🔒" : "▶"}
                  </span>
                  <span>
                    {contenidoBloqueadoVip ? "Desbloquear VIP" : "Reproducir"}
                  </span>
                </button>

                <button
                  type="button"
                  className="accion-detalle"
                  onClick={() => {
                    if (peliculaBloqueadaVip) {
                      setCompraIndividual(null);
                      cerrarDetalle();
                      setModalVip(true);
                    } else {
                      setTemporadaActiva(1);
                      setEpisodioReproduciendo(
                        `Iniciando ${detalle.titulo} desde el principio...`
                      );
                    }
                  }}
                >
                  <span className="accion-circulo" aria-hidden="true">
                    ↺
                  </span>
                  <span>Desde el inicio</span>
                </button>

                <button
                  type="button"
                  className={`accion-detalle ${
                    favoritos.includes(detalle.id) ? "accion-marcada" : ""
                  }`}
                  aria-pressed={favoritos.includes(detalle.id)}
                  onClick={() => alternarFavorito(detalle.id)}
                >
                  <span className="accion-circulo">
                    <Icono nombre="corazon" />
                  </span>
                  <span>
                    {favoritos.includes(detalle.id)
                      ? "En favoritos"
                      : "Favoritos"}
                  </span>
                </button>

                <button
                  type="button"
                  className={`accion-detalle ${
                    miLista.includes(detalle.id) ? "accion-marcada" : ""
                  }`}
                  aria-pressed={miLista.includes(detalle.id)}
                  onClick={() => alternarMiLista(detalle.id)}
                >
                  <span className="accion-circulo" aria-hidden="true">
                    {miLista.includes(detalle.id) ? "✓" : "+"}
                  </span>
                  <span>
                    {miLista.includes(detalle.id)
                      ? "En Mi lista"
                      : "Añadir a lista"}
                  </span>
                </button>
              </div>

              {episodioReproduciendo && (
                <p className="cine-banner-reproduccion" role="status">
                  🎬 {episodioReproduciendo}
                </p>
              )}

              {peliculaBloqueadaVip && (
                <div
                  className="temporada-bloqueada-aviso"
                  style={{ marginBottom: "18px" }}
                >
                  <p>
                    🔒{" "}
                    <strong>
                      Estreno reciente ({detalle.fechaEstreno}):
                    </strong>{" "}
                    Las películas con menos de 8 meses desde su estreno son
                    exclusivas para perfiles VIP o compra individual.
                  </p>
                  <div
                    style={{
                      display: "flex",
                      gap: "10px",
                      flexWrap: "wrap",
                      marginTop: "8px",
                    }}
                  >
                    <button
                      type="button"
                      className="cine-boton-crema"
                      onClick={() => {
                        setCompraIndividual(null);
                        cerrarDetalle();
                        setModalVip(true);
                      }}
                    >
                      ★ Obtener Pase VIP
                    </button>

                    <button
                      type="button"
                      className="explorar-perfil"
                      onClick={() => {
                        setCompraIndividual(detalle);
                        cerrarDetalle();
                        setModalVip(true);
                      }}
                    >
                      Comprar película ($79 MXN)
                    </button>
                  </div>
                </div>
              )}

              <p className="detalle-sinopsis">{detalle.sinopsis}</p>

              {detalle.tipo === "Serie" && detalle.temporadas?.length > 0 && (
                <div className="panel-temporadas">
                  <div className="temporadas-encabezado">
                    <label htmlFor="selector-temporada">Temporadas</label>
                    <select
                      id="selector-temporada"
                      value={temporadaActiva}
                      onChange={(e) => {
                        setTemporadaActiva(Number(e.target.value));
                        setEpisodioReproduciendo("");
                      }}
                    >
                      {detalle.temporadas.map((temp) => {
                        const bloqueada =
                          temp.numero > 1 &&
                          !usuario.esPremium &&
                          !tituloCompradoIndividual;
                        return (
                          <option key={temp.numero} value={temp.numero}>
                            {temp.titulo} ({temp.episodios} eps){" "}
                            {bloqueada ? "🔒 VIP" : "✓ Disponible"}
                          </option>
                        );
                      })}
                    </select>
                  </div>

                  {serieBloqueadaVip ? (
                    <div className="temporada-bloqueada-aviso">
                      <p>
                        🔒 <strong>{temporadaActualObj?.titulo}</strong> es
                        exclusiva para miembros VIP o compra de serie completa.
                        La Temporada 1 está libre para todos.
                      </p>
                      <div
                        style={{
                          display: "flex",
                          gap: "10px",
                          flexWrap: "wrap",
                          marginTop: "8px",
                        }}
                      >
                        <button
                          type="button"
                          className="cine-boton-crema"
                          onClick={() => {
                            setCompraIndividual(null);
                            cerrarDetalle();
                            setModalVip(true);
                          }}
                        >
                          ★ Obtener Pase VIP
                        </button>

                        <button
                          type="button"
                          className="explorar-perfil"
                          onClick={() => {
                            setCompraIndividual(detalle);
                            cerrarDetalle();
                            setModalVip(true);
                          }}
                        >
                          Comprar serie ($149 MXN)
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="lista-episodios">
                      {Array.from(
                        {
                          length: Math.min(
                            temporadaActualObj?.episodios || 6,
                            8
                          ),
                        },
                        (_, i) => i + 1
                      ).map((numEp) => (
                        <button
                          key={numEp}
                          type="button"
                          className="episodio-item"
                          onClick={() =>
                            setEpisodioReproduciendo(
                              `Reproduciendo T${temporadaActiva} · Episodio ${numEp} de ${detalle.titulo}`
                            )
                          }
                        >
                          <span>▶ Episodio {numEp}</span>
                          <small>Disponible</small>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="panel-calificar">
                <label htmlFor="puntuacion-personal">
                  Calificar esta{" "}
                  {detalle.tipo === "Serie" ? "serie" : "película"}
                </label>

                <div className="fila-calificar">
                  <select
                    id="puntuacion-personal"
                    value={calificaciones[detalle.id] ?? ""}
                    onChange={(evento) =>
                      calificarContenido(detalle.id, evento.target.value)
                    }
                  >
                    <option value="">Sin calificar</option>
                    {Array.from({ length: 10 }, (_, i) => i + 1).map(
                      (puntuacion) => (
                        <option key={puntuacion} value={puntuacion}>
                          {puntuacion} de 10
                        </option>
                      )
                    )}
                  </select>

                  <span className="estado-calificacion" role="status">
                    {calificaciones[detalle.id] !== undefined
                      ? `Tu calificación: ${calificaciones[detalle.id]}/10`
                      : "Elige tu puntuación"}
                  </span>
                </div>

                <small>Se guarda automáticamente en este navegador.</small>
              </div>
            </div>

            <aside className="detalle-columna">
              <div className="calificacion-general">
                <h3>Calificación general</h3>
                <div className="circulo-calificacion">
                  {Number.isFinite(detalle.calificacionGeneral) ? (
                    <>
                      <strong>{detalle.calificacionGeneral.toFixed(1)}</strong>
                      <span>DE 10</span>
                    </>
                  ) : (
                    <span className="calificacion-pendiente">Sin datos</span>
                  )}
                </div>
              </div>

              <Imagen
                src={detalle.poster}
                alt={`Cartel de ${detalle.titulo}`}
                className="detalle-poster"
              />
            </aside>
          </article>
        )}
      </dialog>

      {modalVip && (
        <div
          className="rc-modal-fondo"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setModalVip(false);
              setCompraIndividual(null);
            }
          }}
        >
          <form className="cine-modal-vip" onSubmit={confirmarMembresia}>
            <button
              type="button"
              className="cerrar-detalle"
              aria-label="Cerrar"
              onClick={() => {
                setModalVip(false);
                setCompraIndividual(null);
              }}
            >
              ×
            </button>

            <p className="datos-cine">
              {compraIndividual ? "COMPRA INDIVIDUAL" : "MEMBRESÍA DE CARTELERA"}
            </p>
            <h2>
              {compraIndividual
                ? compraIndividual.titulo.toUpperCase()
                : "PASE VIP SIN LÍMITES"}
            </h2>
            <p className="vip-subtitulo">
              {compraIndividual
                ? `Adquiere acceso permanente a este título (${compraIndividual.tipo}) por $${
                    compraIndividual.tipo === "Serie" ? "149" : "79"
                  } MXN para ${usuario.nombre}.`
                : `Desbloquea estrenos recientes (< 8 meses), todas las temporadas de series y la personalización completa de tema y fotos para ${usuario.nombre}.`}
            </p>

            {!compraIndividual && (
              <div className="vip-planes">
                <button
                  type="button"
                  className={planVip === "mensual" ? "plan-activo" : ""}
                  onClick={() => setPlanVip("mensual")}
                >
                  <strong>Plan Mensual</strong>
                  <span>$99 MXN / mes</span>
                </button>

                <button
                  type="button"
                  className={planVip === "anual" ? "plan-activo" : ""}
                  onClick={() => setPlanVip("anual")}
                >
                  <strong>Plan Anual</strong>
                  <span>$899 MXN / año</span>
                </button>
              </div>
            )}

            <div className="vip-campos">
              <label>
                <span>Nombre en la tarjeta</span>
                <input
                  type="text"
                  placeholder="Como aparece en el plástico"
                  value={tarjetaNombre}
                  onChange={(e) => setTarjetaNombre(e.target.value)}
                />
              </label>

              <label>
                <span>Número de tarjeta (16 dígitos)</span>
                <input
                  type="text"
                  maxLength={19}
                  placeholder="4152 3130 0000 1234"
                  value={tarjetaNumero}
                  onChange={(e) => setTarjetaNumero(e.target.value)}
                />
              </label>

              <div className="vip-fila-doble">
                <label>
                  <span>Vencimiento</span>
                  <input
                    type="text"
                    maxLength={5}
                    placeholder="MM/AA"
                    value={tarjetaExp}
                    onChange={(e) => setTarjetaExp(e.target.value)}
                  />
                </label>

                <label>
                  <span>CVV</span>
                  <input
                    type="password"
                    maxLength={4}
                    placeholder="123"
                    value={tarjetaCvv}
                    onChange={(e) => setTarjetaCvv(e.target.value)}
                  />
                </label>
              </div>
            </div>

            {errorVip && (
              <p className="vip-error" role="alert">
                {errorVip}
              </p>
            )}

            <div className="vip-acciones">
              <button
                type="button"
                onClick={() => {
                  setModalVip(false);
                  setCompraIndividual(null);
                }}
              >
                Cancelar
              </button>
              <button type="submit" className="cine-boton-crema">
                {compraIndividual
                  ? "Confirmar compra"
                  : "Confirmar y activar VIP"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}