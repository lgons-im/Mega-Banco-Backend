// Conexión única a Neon (PostgreSQL). La URL viene de la variable DATABASE_URL, nunca del código.
import 'dotenv/config';
import pg from 'pg';

const ssl = process.env.DB_SSL === 'off' || /localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL || '') ? false : { rejectUnauthorized: false };
export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl, max: 5 });

// Consulta SIEMPRE parametrizada: el dato del usuario viaja aparte ($1, $2…) y nunca se concatena al SQL
//   query('SELECT * FROM usuarios WHERE correo = $1', [correo])
export const query = async (texto, parametros = []) => (await pool.query(texto, parametros)).rows;
