import express from "express";
import cors from "cors";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import { pool, inicializarUsuariosBase } from "./db.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || "clave_secreta_explorador_peliculas_2026";

app.use(cors());
app.use(express.json({ limit: "8mb" }));

function autenticarToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Token de sesión requerido." });
  }

  jwt.verify(token, JWT_SECRET, (err, payload) => {
    if (err) {
      return res.status(403).json({ error: "Token inválido o expirado." });
    }
    req.usuarioAuth = payload;
    next();
  });
}

function verificarPropietario(paramName = "usuarioId") {
  return (req, res, next) => {
    const idSolicitado = req.params[paramName] || req.body.usuarioId;
    if (req.usuarioAuth.id !== idSolicitado) {
      return res.status(403).json({
        error: "Acceso denegado: no puedes consultar ni modificar información privada de otra cuenta.",
      });
    }
    next();
  };
}

function formatearUsuario(row) {
  return {
    id: row.id,
    nombre: row.nombre,
    email: row.email,
    foto: row.foto,
    pelicula: row.pelicula_favorita,
    serie: row.serie_favorita,
    esPremium: row.es_premium,
    tema: row.tema,
    imagenFavoritos: row.imagen_favoritos,
    imagenLista: row.imagen_lista,
    imagenResenas: row.imagen_resenas,
  };
}

app.post("/api/auth/registro", async (req, res) => {
  try {
    const { nombre, email, password } = req.body;
    if (!nombre || nombre.trim().length < 2) {
      return res.status(400).json({ error: "El nombre debe tener al menos 2 caracteres." });
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Correo electrónico inválido." });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: "La contraseña debe tener al menos 6 caracteres." });
    }

    const existe = await pool.query("SELECT id FROM usuarios WHERE email = $1", [email.toLowerCase().trim()]);
    if (existe.rows.length > 0) {
      return res.status(409).json({ error: "Ese correo ya está registrado." });
    }

    const id = "perfil-" + Date.now();
    const passwordHash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO usuarios (id, nombre, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [id, nombre.trim(), email.toLowerCase().trim(), passwordHash]
    );

    const usuario = formatearUsuario(result.rows[0]);
    const token = jwt.sign({ id: usuario.id, email: usuario.email }, JWT_SECRET, { expiresIn: "12h" });

    res.status(201).json({ usuario, token });
  } catch (error) {
    console.error("Error en registro:", error);
    res.status(500).json({ error: "Error interno al registrar usuario." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Ingresa correo y contraseña." });
    }

    const result = await pool.query("SELECT * FROM usuarios WHERE email = $1", [email.toLowerCase().trim()]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: "Credenciales incorrectas." });
    }

    const row = result.rows[0];
    const valida = await bcrypt.compare(password, row.password_hash);
    if (!valida) {
      return res.status(401).json({ error: "Credenciales incorrectas." });
    }

    const usuario = formatearUsuario(row);
    const token = jwt.sign({ id: usuario.id, email: usuario.email }, JWT_SECRET, { expiresIn: "12h" });

    res.json({ usuario, token });
  } catch (error) {
    console.error("Error en login:", error);
    res.status(500).json({ error: "Error interno al iniciar sesión." });
  }
});

app.get("/api/perfiles", async (_req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, nombre, email, foto, pelicula_favorita, serie_favorita, es_premium, tema, imagen_favoritos, imagen_lista, imagen_resenas FROM usuarios ORDER BY creado_en ASC"
    );
    res.json(result.rows.map(formatearUsuario));
  } catch (error) {
    console.error("Error obteniendo perfiles:", error);
    res.status(500).json({ error: "Error al obtener perfiles." });
  }
});

app.put("/api/usuarios/:usuarioId", autenticarToken, verificarPropietario("usuarioId"), async (req, res) => {
  try {
    const { usuarioId } = req.params;
    const { nombre, pelicula, serie, foto, tema, imagenFavoritos, imagenLista, imagenResenas } = req.body;

    if (!nombre || !nombre.trim()) {
      return res.status(400).json({ error: "El nombre de usuario es obligatorio." });
    }

    const actual = await pool.query("SELECT es_premium FROM usuarios WHERE id = $1", [usuarioId]);
    if (actual.rows.length === 0) {
      return res.status(404).json({ error: "Usuario no encontrado." });
    }

    const esPremium = actual.rows[0].es_premium;
    const fotoFinal = esPremium ? foto : "/imagenes/perfiles/perfil-defecto.jpg";
    const temaFinal = esPremium ? (tema || "morado-clasico") : "morado-clasico";

    const result = await pool.query(
      `UPDATE usuarios
       SET nombre = $1,
           pelicula_favorita = $2,
           serie_favorita = $3,
           foto = COALESCE($4, foto),
           tema = $5,
           imagen_favoritos = COALESCE($6, imagen_favoritos),
           imagen_lista = COALESCE($7, imagen_lista),
           imagen_resenas = COALESCE($8, imagen_resenas)
       WHERE id = $9
       RETURNING *`,
      [
        nombre.trim(),
        (pelicula || "").trim(),
        (serie || "").trim(),
        fotoFinal,
        temaFinal,
        esPremium ? imagenFavoritos : null,
        esPremium ? imagenLista : null,
        esPremium ? imagenResenas : null,
        usuarioId,
      ]
    );

    res.json(formatearUsuario(result.rows[0]));
  } catch (error) {
    console.error("Error actualizando perfil:", error);
    res.status(500).json({ error: "Error al actualizar perfil." });
  }
});

app.get("/api/catalogo", async (req, res) => {
  try {
    const { genero, tipo, busqueda } = req.query;

    const condiciones = [];
    const valores = [];

    if (tipo && tipo !== "Todos") {
      valores.push(tipo);
      condiciones.push(`c.tipo = $${valores.length}`);
    }

    if (busqueda && busqueda.trim() !== "") {
      valores.push(`%${busqueda.trim()}%`);
      condiciones.push(`c.titulo ILIKE $${valores.length}`);
    }

    if (genero && genero !== "Todos") {
      valores.push(genero);
      condiciones.push(`EXISTS (
        SELECT 1 FROM contenido_generos cg2
        JOIN generos g2 ON g2.id = cg2.genero_id
        WHERE cg2.contenido_id = c.id AND g2.nombre = $${valores.length}
      )`);
    }

    const whereSQL = condiciones.length > 0 ? `WHERE ${condiciones.join(" AND ")}` : "";

    const query = `
      SELECT
        c.id,
        c.titulo,
        c.anio,
        c.tipo,
        c.sinopsis,
        TO_CHAR(c.fecha_estreno, 'YYYY-MM-DD') AS "fechaEstreno",
        c.poster,
        c.fondo,
        COALESCE(
          (SELECT ARRAY_AGG(g.nombre ORDER BY g.nombre)
           FROM contenido_generos cg
           JOIN generos g ON g.id = cg.genero_id
           WHERE cg.contenido_id = c.id),
          ARRAY[]::VARCHAR[]
        ) AS generos,
        COALESCE(
          (SELECT JSON_AGG(
             JSON_BUILD_OBJECT('numero', t.numero, 'titulo', t.titulo, 'episodios', t.episodios)
             ORDER BY t.numero
           )
           FROM temporadas t
           WHERE t.contenido_id = c.id),
          '[]'::JSON
        ) AS temporadas,
        (SELECT ROUND(AVG(r.puntuacion)::NUMERIC, 1)::FLOAT
         FROM resenas r
         WHERE r.contenido_id = c.id) AS "calificacionGeneral"
      FROM contenido c
      ${whereSQL}
      ORDER BY c.titulo ASC
    `;

    const result = await pool.query(query, valores);

    const hoy = new Date();
    const limiteOchoMeses = new Date(hoy.getFullYear(), hoy.getMonth() - 8, hoy.getDate());

    const catalogoFormateado = result.rows.map((item) => {
      const estreno = item.fechaEstreno ? new Date(item.fechaEstreno + "T00:00:00") : null;
      const esEstrenoVip =
        item.tipo === "Película" &&
        estreno instanceof Date &&
        !Number.isNaN(estreno.getTime()) &&
        estreno > limiteOchoMeses;

      return {
        ...item,
        esEstrenoVip,
        fuenteCalificacion: item.calificacionGeneral ? "Comunidad" : "",
      };
    });

    res.json(catalogoFormateado);
  } catch (error) {
    console.error("Error consultando catálogo:", error);
    res.status(500).json({ error: "Error al consultar el catálogo." });
  }
});

app.get("/api/usuarios/:usuarioId/actividad", autenticarToken, verificarPropietario("usuarioId"), async (req, res) => {
  try {
    const { usuarioId } = req.params;

    const [favs, lista, resenas] = await Promise.all([
      pool.query("SELECT contenido_id FROM favoritos WHERE usuario_id = $1", [usuarioId]),
      pool.query("SELECT contenido_id FROM mi_lista WHERE usuario_id = $1", [usuarioId]),
      pool.query("SELECT contenido_id, puntuacion FROM resenas WHERE usuario_id = $1", [usuarioId]),
    ]);

    const calificaciones = {};
    for (const r of resenas.rows) {
      calificaciones[r.contenido_id] = r.puntuacion;
    }

    res.json({
      favoritos: favs.rows.map((r) => r.contenido_id),
      miLista: lista.rows.map((r) => r.contenido_id),
      calificaciones,
    });
  } catch (error) {
    console.error("Error obteniendo actividad:", error);
    res.status(500).json({ error: "Error al obtener actividad del usuario." });
  }
});

app.post("/api/usuarios/:usuarioId/favoritos", autenticarToken, verificarPropietario("usuarioId"), async (req, res) => {
  try {
    const { usuarioId } = req.params;
    const { contenidoId } = req.body;
    if (!contenidoId) return res.status(400).json({ error: "contenidoId requerido." });

    const existe = await pool.query(
      "SELECT 1 FROM favoritos WHERE usuario_id = $1 AND contenido_id = $2",
      [usuarioId, contenidoId]
    );

    if (existe.rows.length > 0) {
      await pool.query("DELETE FROM favoritos WHERE usuario_id = $1 AND contenido_id = $2", [usuarioId, contenidoId]);
    } else {
      await pool.query("INSERT INTO favoritos (usuario_id, contenido_id) VALUES ($1, $2)", [usuarioId, contenidoId]);
    }

    const actualizados = await pool.query("SELECT contenido_id FROM favoritos WHERE usuario_id = $1", [usuarioId]);
    res.json({ favoritos: actualizados.rows.map((r) => r.contenido_id) });
  } catch (error) {
    console.error("Error en favoritos:", error);
    res.status(500).json({ error: "Error al actualizar favoritos." });
  }
});

app.post("/api/usuarios/:usuarioId/mi-lista", autenticarToken, verificarPropietario("usuarioId"), async (req, res) => {
  try {
    const { usuarioId } = req.params;
    const { contenidoId } = req.body;
    if (!contenidoId) return res.status(400).json({ error: "contenidoId requerido." });

    const existe = await pool.query(
      "SELECT 1 FROM mi_lista WHERE usuario_id = $1 AND contenido_id = $2",
      [usuarioId, contenidoId]
    );

    if (existe.rows.length > 0) {
      await pool.query("DELETE FROM mi_lista WHERE usuario_id = $1 AND contenido_id = $2", [usuarioId, contenidoId]);
    } else {
      await pool.query("INSERT INTO mi_lista (usuario_id, contenido_id) VALUES ($1, $2)", [usuarioId, contenidoId]);
    }

    const actualizados = await pool.query("SELECT contenido_id FROM mi_lista WHERE usuario_id = $1", [usuarioId]);
    res.json({ miLista: actualizados.rows.map((r) => r.contenido_id) });
  } catch (error) {
    console.error("Error en mi-lista:", error);
    res.status(500).json({ error: "Error al actualizar mi lista." });
  }
});

app.post("/api/usuarios/:usuarioId/resenas", autenticarToken, verificarPropietario("usuarioId"), async (req, res) => {
  try {
    const { usuarioId } = req.params;
    const { contenidoId, puntuacion } = req.body;
    if (!contenidoId) return res.status(400).json({ error: "contenidoId requerido." });

    if (puntuacion === null || puntuacion === "" || puntuacion === undefined) {
      await pool.query("DELETE FROM resenas WHERE usuario_id = $1 AND contenido_id = $2", [usuarioId, contenidoId]);
    } else {
      const nota = Number(puntuacion);
      if (!Number.isInteger(nota) || nota < 1 || nota > 10) {
        return res.status(400).json({ error: "La calificación debe ser un entero entre 1 y 10." });
      }
      await pool.query(
        `INSERT INTO resenas (usuario_id, contenido_id, puntuacion, actualizado_en)
         VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
         ON CONFLICT (usuario_id, contenido_id)
         DO UPDATE SET puntuacion = EXCLUDED.puntuacion, actualizado_en = CURRENT_TIMESTAMP`,
        [usuarioId, contenidoId, nota]
      );
    }

    const resenas = await pool.query("SELECT contenido_id, puntuacion FROM resenas WHERE usuario_id = $1", [usuarioId]);
    const calificaciones = {};
    for (const r of resenas.rows) {
      calificaciones[r.contenido_id] = r.puntuacion;
    }
    res.json({ calificaciones });
  } catch (error) {
    console.error("Error en reseñas:", error);
    res.status(500).json({ error: "Error al guardar calificación." });
  }
});

app.get("/api/compras/:usuarioId", autenticarToken, verificarPropietario("usuarioId"), async (req, res) => {
  try {
    const { usuarioId } = req.params;
    const result = await pool.query(
      `SELECT
         id,
         titulo,
         tipo,
         monto::FLOAT AS monto,
         TO_CHAR(fecha, 'YYYY-MM-DD HH24:MI') AS fecha
       FROM compras
       WHERE usuario_id = $1
       ORDER BY fecha DESC, id DESC`,
      [usuarioId]
    );
    res.json(result.rows);
  } catch (error) {
    console.error("Error obteniendo compras:", error);
    res.status(500).json({ error: "Error al consultar el historial de compras." });
  }
});

app.post("/api/compras", autenticarToken, verificarPropietario("usuarioId"), async (req, res) => {
  const client = await pool.connect();
  try {
    const { usuarioId, contenidoId, titulo, tipo, monto } = req.body;
    const tiposValidos = ["Película individual", "Serie completa", "Membresía Mensual", "Membresía Anual"];

    if (!usuarioId || !titulo || !tiposValidos.includes(tipo) || typeof monto !== "number" || monto < 0) {
      return res.status(400).json({
        error: "Datos de compra inválidos. Verifica usuarioId, titulo, tipo y monto.",
      });
    }

    await client.query("BEGIN");

    const compraResult = await client.query(
      `INSERT INTO compras (usuario_id, contenido_id, titulo, tipo, monto)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING
         id,
         usuario_id AS "usuarioId",
         contenido_id AS "contenidoId",
         titulo,
         tipo,
         monto::FLOAT AS monto,
         TO_CHAR(fecha, 'YYYY-MM-DD HH24:MI') AS fecha`,
      [usuarioId, contenidoId || null, titulo.trim(), tipo, monto]
    );

    let usuarioActualizado = null;

    if (tipo === "Membresía Mensual" || tipo === "Membresía Anual") {
      const userRes = await client.query(
        `UPDATE usuarios
         SET es_premium = TRUE,
             foto = CASE
               WHEN foto = '/imagenes/perfiles/perfil-defecto.jpg' THEN '/imagenes/perfiles/FotoPerfil.jpeg'
               ELSE foto
             END
         WHERE id = $1
         RETURNING *`,
        [usuarioId]
      );
      if (userRes.rows.length > 0) {
        usuarioActualizado = formatearUsuario(userRes.rows[0]);
      }
    }

    await client.query("COMMIT");

    res.status(201).json({
      compra: compraResult.rows[0],
      usuario: usuarioActualizado,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Error registrando compra:", error);
    res.status(500).json({ error: "Error interno al procesar la compra." });
  } finally {
    client.release();
  }
});

async function iniciar() {
  try {
    await inicializarUsuariosBase();
    app.listen(PORT, () => {
      console.log(`Servidor backend escuchando en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("No se pudo conectar a PostgreSQL:", error.message);
    process.exit(1);
  }
}

iniciar();