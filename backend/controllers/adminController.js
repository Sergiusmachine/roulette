import { pool } from "../config/db.js";

// =======================================
// МЕНЮ СОЗДАНИЯ/УДАЛЕНИЯ ПРИЗОВ
// =======================================

// Получить список всех существующих призов
export async function getAllPrizes(req, res) {
  try {
    const result = await pool.query("SELECT * FROM prizes");
    res.json(result.rows);
  } catch {
    res.status(500).json({ success: false, message: "Ошибка сервера" });
  }
}

// Создать новый приз
export async function createPrize(req, res) {
  const {
    prizeName,
    prizeUrl,
    backgroundColor,
    minQuantity,
    maxQuantity,
    alternative,
    chance,
    admin,
    action,
  } = req.body;

  try {
    const query =
      "INSERT INTO prizes (name, url, color, min_quantity, max_quantity, alternative, chance) VALUES ($1, $2, $3, $4, $5, $6, $7)";
    const result = await pool.query(query, [
      prizeName,
      prizeUrl,
      backgroundColor,
      minQuantity,
      maxQuantity,
      alternative,
      chance,
    ]);
    if (result.rowCount > 0) {
      const log =
        "INSERT INTO logs (admin, action, prize_name) VALUES ($1, $2, $3)";
      await pool.query(log, [admin, action, prizeName]);
    }
    res.sendStatus(204);
  } catch (error) {
    console.error(error);
    if (error.code === "23505") {
      return res.status(400).json({
        success: false,
        message: "Приз с таким названием уже существует",
      });
    }
    res.status(500).json({ success: false, message: "Ошибка сервера" });
  }
}

// Полностью удалить приз
export async function destructionPrize(req, res) {
  const { prizeName, admin, action } = req.body;
  try {
    const query = "DELETE FROM prizes WHERE name = $1";
    const result = await pool.query(query, [prizeName]);

    if (result.rowCount > 0) {
      const log =
        "INSERT INTO logs (admin, action, prize_name) VALUES ($1, $2, $3)";
      await pool.query(log, [admin, action, prizeName]);
    }

    res.sendStatus(204);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Ошибка сервера" });
  }
}

// =======================================
// МЕНЮ ВЫДАЧИ ПРИЗОВ
// =======================================

// Получить админу список выиграных призов всех игроков
export async function getUserPrizes(req, res) {
  try {
    const data = "SELECT * FROM user_prizes ORDER BY username ASC;";
    const result = await pool.query(data);
    res.json(result.rows);
  } catch {
    res.status(500).json({ success: false, message: "Ошибка сервера" });
  }
}

// Выдать приз
export async function deletePrize(req, res) {
  const { admin, action, username, checkedItems } = req.body;

  try {
    for (let prize of checkedItems) {
      const prizeName = prize.prizeName;
      if (prize.state) {
        if (prize.quantity < 2) {
          const quantity = prize.quantity;
          const deleteData = "DELETE FROM user_prizes WHERE id = $1";
          const result = await pool.query(deleteData, [prize.id]);
          if (result.rowCount > 0) {
            const log =
              "INSERT INTO logs (admin, action, username, prize_name, quantity) VALUES ($1, $2, $3, $4, $5)";
            await pool.query(log, [
              admin,
              action,
              username,
              prizeName,
              quantity,
            ]);
          }
        } else {
          const quantity = prize.quantity;
          const deleteData =
            "DELETE FROM user_prizes WHERE prize_name = $1 AND username = $2";
          const result = await pool.query(deleteData, [
            prize.prizeName,
            username,
          ]);
          if (result.rowCount > 0) {
            const log =
              "INSERT INTO logs (admin, action, username, prize_name, quantity) VALUES ($1, $2, $3, $4, $5)";
            await pool.query(log, [
              admin,
              action,
              username,
              prizeName,
              quantity,
            ]);
          }
        }
      }
    }
    res.status(200).json({ success: true, message: "Призы успешно удалены" });
  } catch (error) {
    console.error("Ошибка при удалении призов:", error);
    res.status(500).json({ success: false, message: "Ошибка сервера" });
  }
}

// =======================================
// МЕНЮ ВЗАИМОДЕЙСТВИЯ С ИГРОКОМ
// =======================================

// Получить информацию о пользователе
export async function getInfo(req, res) {
  const { username } = req.body;
  try {
    const result = await pool.query(
      "SELECT username, admin, quantity, todayquantity, accnumber FROM users WHERE username = $1",
      [username]
    );
    if (result.rows.length > 0) {
      const { username, admin, quantity, todayquantity, accnumber } =
        result.rows[0];
      res
        .status(200)
        .json({ username, admin, quantity, todayquantity, accnumber });
    } else {
      res.status(404).json({ error: "Пользователь не найден" });
    }
  } catch (error) {
    console.error("Ошибка выполнения запроса к базе данных:", error);
    res.status(500).json({ error: "Ошибка сервера при получении данных" });
  }
}

// Получить ники всех пользователей для функции поиска игрока для взаимодействия
export async function getUsers(req, res) {
  try {
    const data = "SELECT username FROM users";
    const result = await pool.query(data);
    res.json(result.rows);
  } catch {
    res.status(500).json({ success: false, message: "Ошибка сервера" });
  }
}

// Изменить ник пользователю
export async function changeName(req, res) {
  const { admin, action, username, newName } = req.body;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const result = await client.query(
      "UPDATE users SET username = $2 WHERE username = $1",
      [username, newName]
    );

    if (result.rowCount > 0) {
      await client.query(
        "UPDATE user_prizes SET username = $2 WHERE username = $1",
        [username, newName]
      );

      const log =
        "INSERT INTO logs (admin, action, username, newname) VALUES ($1, $2, $3, $4)";
      await client.query(log, [admin, action, username, newName]);

      await client.query("COMMIT");

      res.status(200).json({
        success: true,
        message: "Ник пользователя успешно изменен",
      });
    } else {
      await client.query("ROLLBACK");
      res.status(404).json({
        success: false,
        message: "Пользователь не найден",
      });
    }
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Ошибка при обновлении имени пользователя:", error);
    res.status(500).json({
      success: false,
      message: "Произошла ошибка при изменении ника",
    });
  } finally {
    client.release();
  }
}

// Изменить количество рулеток через админку
export async function addQuantity(req, res) {
  const { admin, action, form } = req.body;
  const username = form.username;
  const quantity = form.quantity;
  const option = form.option;

  try {
    let data;
    if (option === "Выдать рулетки") {
      data = "UPDATE users SET quantity = quantity + $1 WHERE username = $2";
    } else if (option === "Увеличить дневной лимит") {
      data =
        "UPDATE users SET todayquantity = todayquantity + $1 WHERE username = $2";
    } else if (option === "Забрать рулетки") {
      data =
        "UPDATE users SET quantity = quantity - $1 WHERE username = $2 AND quantity >= $1";
    }

    const result = await pool.query(data, [quantity, username]);
    if (result.rowCount === 0) {
      return res.status(404).json({
        message: "Пользователь не найден или введены неверные значения",
      });
    } else {
      const log =
        "INSERT INTO logs (admin, action, username, quantity) VALUES ($1, $2, $3, $4)";
      await pool.query(log, [admin, action, username, quantity]);
      return res.status(200).json({
        message: `Пользователю ${username} добавлено ${quantity} рулеток`,
      });
    }
  } catch {
    console.error("Ошибка при обновлении quantity:", error);
    res.status(500).json({ message: "Ошибка сервера" });
  }
}

// Зарегистрировать нового пользователя
export async function addUser(req, res) {
  const { admin, action, username, password, accNumber } = req.body;

  try {
    const data =
      "INSERT INTO users (username, password, accnumber) VALUES ($1, $2, $3)";
    const result = await pool.query(data, [username, password, accNumber]);

    if (result.rowCount > 0) {
      const log =
        "INSERT INTO logs (admin, action, username) VALUES ($1, $2, $3)";
      await pool.query(log, [admin, action, username]);
    }

    res.status(200).json();
  } catch (error) {
    if (error.code === "23505") {
      res.status(409).json();
    } else {
      console.error("Ошибка при добавлении пользователя:", error);
      res.status(500).json({ message: "Ошибка сервера" });
    }
  }
}

// Сбросить пароль игроку
export async function resetPassword(req, res) {
  try {
    const { admin, action, username } = req.body;
    const updatePassword = `UPDATE users SET password = $1 WHERE username = $2`;

    const result = await pool.query(updatePassword, ["password", username]);

    if (result.rowCount === 0) {
      return res.status(404).send("Пользователь не найден");
    }

    if (result.rowCount > 0) {
      const log =
        "INSERT INTO logs (admin, action, username) VALUES ($1, $2, $3)";
      await pool.query(log, [admin, action, username]);
    }
    res.status(200).send();
  } catch {
    res.status(500).send();
  }
}

// =======================================
// МЕНЮ АДМИНСКИХ ЛОГОВ
// =======================================

// Получить список админских логов
export async function getLogs(req, res) {
  try {
    const result = await pool.query("SELECT * FROM logs ORDER BY id ASC");
    res.json(result.rows);
  } catch (err) {
    res.status(404).json(err);
  }
}
