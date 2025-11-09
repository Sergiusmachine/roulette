import dotenv from "dotenv";
dotenv.config();
import express from "express";
import cors from "cors";
import { json } from "express";
import { pool } from "./config/db.js";
import adminRoutes from "./routes/admin.js";
import userRoutes from "./routes/users.js";
import { scheduleJobTasks } from "./utils/scheduler.js";

scheduleJobTasks(); // Запланированный сброс лимитов на прокрутку рулеток на 00:00

const app = express();

app.use(
  cors({
    origin: ["http://localhost:5173"],
  })
);

app.use(json());

app.use("/api", adminRoutes);
app.use("/api", userRoutes);

// Проверка подключения к базе данных
pool
  .connect()
  .then((client) => {
    console.log("Connected to the database!");
    client.release();
  })
  .catch((err) => {
    console.error("Failed to connect to the database:", err);
  });

const PORT = 8000;
app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});
