import { pool } from "../config/db.js";

// Получить игроку список своих логов
export async function getUserLogsPrizes(req, res) {
  const { username } = req.body;
  try {
    const result = await pool.query(
      "SELECT * FROM logs_prizes WHERE username = $1 ORDER BY id ASC",
      [username]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(404).json(err);
  }
}

// Смена пароля
export async function updatePassword(req, res) {
  const { password, username } = req.body;

  try {
    const data = "UPDATE users SET password = $1 WHERE username = $2";
    const result = await pool.query(data, [password, username]);
    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Пользователь не найден" });
    }
    res.status(200).json();
  } catch {
    res.status(500).json();
  }
}

// Авторизация
export async function login(req, res) {
  const { name, password } = req.body;
  let client;

  try {
    client = await pool.connect();
    const result = await client.query(
      "SELECT * FROM users WHERE username = $1",
      [name]
    );

    if (result.rows.length > 0) {
      const user = result.rows[0];

      res.status(200).json({
        name: user.username,
        quantity: user.quantity,
        todayQuantity: user.todayquantity,
        isAuth: true,
        isAdmin: user.admin,
      });
    } else {
      res
        .status(401)
        .json({ message: "Неправильное имя пользователя или пароль" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Ошибка при входе" });
  } finally {
    if (client) {
      client.release();
    }
  }
}

// Проверка на бан
export async function checkBan(req, res) {
  const { username } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM ban_list WHERE username = $1",
      [username]
    );

    if (result.rows.length > 0) {
      res.status(200).json({ reason: result.rows[0].reason });
    } else {
      res.status(200).json({ reason: "" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Ошибка при проверке на бан" });
  }
}

// Проверка прав администратора
export async function checkAdmin(req, res) {
  const { username } = req.body;
  let client;

  try {
    client = await pool.connect();
    const result = await client.query(
      "SELECT * FROM users WHERE username = $1",
      [username]
    );

    if (result.rows.length > 0) {
      res.status(200).json({ user: result.rows[0] });
    } else {
      res.status(404).json({ message: "Пользователь не найден" });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Ошибка при проверке прав" });
  } finally {
    if (client) {
      client.release();
    }
  }
}

// Получить список своих призов
export async function getPrizeList(req, res) {
  const { username } = req.body;
  try {
    const data = "SELECT * FROM user_prizes WHERE username = $1";
    const result = await pool.query(data, [username]);
    res.json(result.rows);
  } catch {
    res.status(500).json({ success: false, message: "Ошибка сервера" });
  }
}

// Крутить рулетку
export async function spinRoulette(req, res) {
  const { username, prizeName, url, quantity } = req.body;
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Уменьшаем количество рулеток
    const updateQuery = `
      UPDATE users 
      SET quantity = quantity - 1, todayquantity = todayquantity - 1 
      WHERE username = $1 AND quantity > 0 
      RETURNING quantity, todayquantity;
    `;
    const result = await client.query(updateQuery, [username]);

    if (result.rows.length === 0) {
      await client.query("ROLLBACK");
      return res
        .status(400)
        .json({ success: false, message: "Недостаточно рулеток" });
    }

    const newQuantity = result.rows[0].quantity;
    const newTodayQuantity = result.rows[0].todayquantity;

    // Добавляем приз
    const insertPrizeQuery = `
      INSERT INTO user_prizes (username, prize_name, quantity, url) 
      VALUES ($1, $2, $3, $4);
    `;
    await client.query(insertPrizeQuery, [username, prizeName, quantity, url]);

    // Логируем операцию
    const logsQuery = `
      INSERT INTO logs_prizes (username, prize_name, prize_quantity, user_quantity_before, user_quantity_after) 
      VALUES ($1, $2, $3, $4, $5);
    `;
    await client.query(logsQuery, [
      username,
      prizeName,
      quantity,
      newQuantity + 1,
      newQuantity,
    ]);

    await client.query("COMMIT");
    res.status(200).json({
      success: true,
      quantity: newQuantity,
      todayQuantity: newTodayQuantity,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error(error);
    res.status(500).json({ success: false, message: "Ошибка сервера" });
  } finally {
    client.release();
  }
}

// Добавить компенсацию за приз в базу данных
export async function sellPrize(req, res) {
  const { username, prizeName, alternative, quantity } = req.body;
  try {
    const deleteQuery = `DELETE FROM user_prizes
        WHERE id = (
            SELECT id FROM user_prizes
            WHERE username = $1 AND prize_name = $2 AND quantity = $3
            LIMIT 1
        );`;
    const insertQuery =
      "INSERT INTO user_prizes (username, prize_name, quantity) VALUES ($1, $2, $3)";
    const log = `UPDATE logs_prizes
            SET alternative = $3
            WHERE ctid = (
                SELECT ctid
                FROM logs_prizes
                WHERE username = $1 
                AND prize_name = $2 
                AND prize_quantity = $4
                ORDER BY timestamp DESC
                LIMIT 1
            );`;
    await pool.query("BEGIN");
    await pool.query(deleteQuery, [username, prizeName, quantity]);
    await pool.query(insertQuery, [username, "Игровая валюта", alternative]);
    await pool.query(log, [username, prizeName, alternative, quantity]);
    await pool.query("COMMIT");
    res.sendStatus(204);
  } catch (err) {
    await pool.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ success: false, message: "Ошибка сервера" });
  }
}

// Получить количество рулеток
export async function quantity(req, res) {
  const { username } = req.body;
  try {
    const result = await pool.query(
      "SELECT quantity, todayquantity FROM users WHERE username = $1",
      [username]
    );
    if (result.rows.length > 0) {
      const { quantity, todayquantity } = result.rows[0];
      res.status(200).json({ quantity, todayquantity });
    } else {
      res.status(404).json({ error: "Пользователь не найден" });
    }
  } catch (error) {
    console.error("Ошибка выполнения запроса к базе данных:", error);
    res.status(500).json({ error: "Ошибка сервера при получении данных" });
  }
}
