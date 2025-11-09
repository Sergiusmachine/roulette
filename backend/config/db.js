import pkg from "pg";

const { Pool } = pkg;

export const pool = new Pool({
  user: "postgres",
  password: "123123",
  host: "localhost",
  database: "postgres",
  port: 5432,
  // user: process.env.DB_USER,
  // password: process.env.DB_PASSWORD,
  // host: process.env.DB_HOST,
  // database: process.env.DB_NAME,
  // port: process.env.DB_PORT,
});
