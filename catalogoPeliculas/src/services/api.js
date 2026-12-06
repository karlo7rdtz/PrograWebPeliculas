const API_URL = "http://localhost:3000/api";

function getHeaders() {
  const token = sessionStorage.getItem("tokenSesion");
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function procesarRespuesta(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Error en la comunicación con el servidor");
  }
  return data;
}

export const api = {
  registro: (nombre, email, password) =>
    fetch(`${API_URL}/auth/registro`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nombre, email, password }),
    }).then(procesarRespuesta),

  login: (email, password) =>
    fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }).then(procesarRespuesta),

  obtenerPerfiles: () =>
    fetch(`${API_URL}/perfiles`).then(procesarRespuesta),

  actualizarPerfil: (usuarioId, datos) =>
    fetch(`${API_URL}/usuarios/${usuarioId}`, {
      method: "PUT",
      headers: getHeaders(),
      body: JSON.stringify(datos),
    }).then(procesarRespuesta),

  obtenerCatalogo: (filtros = {}) => {
    const params = new URLSearchParams();
    if (filtros.genero && filtros.genero !== "Todos") params.set("genero", filtros.genero);
    if (filtros.tipo && filtros.tipo !== "Todos") params.set("tipo", filtros.tipo);
    if (filtros.busqueda) params.set("busqueda", filtros.busqueda);
    const qs = params.toString();
    return fetch(`${API_URL}/catalogo${qs ? `?${qs}` : ""}`).then(procesarRespuesta);
  },

  obtenerActividad: (usuarioId) =>
    fetch(`${API_URL}/usuarios/${usuarioId}/actividad`, {
      headers: getHeaders(),
    }).then(procesarRespuesta),

  toggleFavorito: (usuarioId, contenidoId) =>
    fetch(`${API_URL}/usuarios/${usuarioId}/favoritos`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ contenidoId }),
    }).then(procesarRespuesta),

  toggleMiLista: (usuarioId, contenidoId) =>
    fetch(`${API_URL}/usuarios/${usuarioId}/mi-lista`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ contenidoId }),
    }).then(procesarRespuesta),

  guardarResena: (usuarioId, contenidoId, puntuacion) =>
    fetch(`${API_URL}/usuarios/${usuarioId}/resenas`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ contenidoId, puntuacion }),
    }).then(procesarRespuesta),

  obtenerCompras: (usuarioId) =>
    fetch(`${API_URL}/compras/${usuarioId}`, {
      headers: getHeaders(),
    }).then(procesarRespuesta),

  registrarCompra: (datosCompra) =>
    fetch(`${API_URL}/compras`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(datosCompra),
    }).then(procesarRespuesta),
};