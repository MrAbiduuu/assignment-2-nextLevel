import { Router } from "express";
import { userController } from "./user.controller";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

router.post("/", userController.createUser);
router.get("/", userController.getAllusers);
router.get("/:id", userController.getSingleusers);
router.put("/:id", authenticate, userController.updateUser);

export const userRoutes = router;
