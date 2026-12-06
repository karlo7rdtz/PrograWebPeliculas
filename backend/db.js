import pg from "pg";
import bcrypt from "bcrypt";
import dotenv from "dotenv";

dotenv.config();

const { Pool } = pg;

export const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

export async function inicializarUsuariosBase() {
  const hashDefault = await bcrypt.hash("123456", 10);

  await pool.query(
    `INSERT INTO usuarios (id, nombre, email, password_hash, foto, pelicula_favorita, serie_favorita, es_premium, tema)
     VALUES
       ('perfil-principal', 'Usuario', 'usuario@cine.com', $1, '/imagenes/perfiles/perfil-defecto.jpg', 'Fantastic Mr. Fox', 'Avatar The Last Airbender', FALSE, 'morado-clasico'),
       ('perfil-invitado', 'Cinéfilo VIP', 'vip@cine.com', $1, '/imagenes/perfiles/FotoPerfil.jpeg', 'Paprika', 'Breaking Bad', TRUE, 'prusia-naranja')
     ON CONFLICT (id) DO NOTHING`,
    [hashDefault]
  );
}