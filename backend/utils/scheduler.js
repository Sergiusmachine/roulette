import schedule from "node-schedule";
import { pool } from "../config/db.js";

// Обновить счетчик
export async function updateTodayQuantity() {
  try {
    const query =
      "UPDATE users SET todayquantity = CASE WHEN accnumber = 1501549 THEN 5 ELSE 3 END";
    await pool.query(query);
    console.log("todayquantity updated");
  } catch (err) {
    console.error("Error updating todayquantity:", err.message);
  }
}

// Запланированное удаление старых логов
export async function deleteOldLogs() {
  try {
    const queryAdmLogs = `DELETE FROM logs WHERE timestamp < NOW() - INTERVAL '6 days'`;
    const queryPrizesLogs = `DELETE FROM logs_prizes WHERE timestamp < NOW() - INTERVAL '6 days'`;
    await pool.query(queryAdmLogs);
    await pool.query(queryPrizesLogs);
  } catch (err) {
    console.error("Error deleting old logs:", err.message);
  }
}

// Запланировать выполнение обновления счетчика на 00:00 по МСК
export function scheduleJobTasks() {
  schedule.scheduleJob({ hour: 10, minute: 57, tz: "Etc/UTC" }, () => {
    console.log("Running scheduled task to update todayquantity");
    updateTodayQuantity();
    deleteOldLogs();
  });
}
