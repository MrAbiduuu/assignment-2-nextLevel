import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
} from "./event.controller.js";

const router = Router();

router.post("/", createEvent);
router.get("/", getAllEvents);
router.get("/:id", getSingleEvent);
router.patch("/:id", updateEvent);
router.delete("/:id", deleteEvent);

export const eventRoutes = router;
