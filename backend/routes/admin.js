import express from "express";
import {
  getInfo,
  changeName,
  createPrize,
  destructionPrize,
  getAllPrizes,
  getUsers,
  deletePrize,
  addQuantity,
  addUser,
  resetPassword,
  getLogs,
  getUserPrizes,
} from "../controllers/adminController.js";

const router = express.Router();
router.post("/getInfo", getInfo);
router.post("/createPrize", createPrize);
router.post("/destructionPrize", destructionPrize);
router.post("/addQuantity", addQuantity);
router.post("/addUser", addUser);
router.post("/resetPassword", resetPassword);
router.get("/getAllPrizes", getAllPrizes);
router.get("/getLogs", getLogs);
router.get("/getUsers", getUsers);
router.get("/getUserPrizes", getUserPrizes);
router.put("/changeName", changeName);
router.delete("/deletePrize", deletePrize);

export default router;
