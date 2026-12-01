import { Router } from "express";
import { eventController } from "./event.controller";
import { authenticate, requireOrganizer } from "./event.middleware";

const router = Router();

router.post("/", authenticate, requireOrganizer, eventController.createEvent);
router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getSingleEvent);
router.patch(
  "/:id",
  authenticate,
  requireOrganizer,
  eventController.updateEvent,
);
router.delete(
  "/:id",
  authenticate,
  requireOrganizer,
  eventController.deleteEvent,
);

export const eventRoutes = router;
