import express from "express";
import {
  getUserLogsPrizes,
  updatePassword,
  login,
  checkBan,
  checkAdmin,
  getPrizeList,
  spinRoulette,
  sellPrize,
  quantity,
} from "../controllers/userController.js";

const router = express.Router();

router.post("/getUserLogsPrizes", getUserLogsPrizes);
router.post("/login", login);
router.post("/checkBan", checkBan);
router.post("/checkAdmin", checkAdmin);
router.post("/getPrizeList", getPrizeList);
router.post("/spinRoulette", spinRoulette);
router.post("/sellPrize", sellPrize);
router.post("/quantity", quantity);
router.put("/updatePassword", updatePassword);

export default router;
