import { Router } from "express";
import {
  bookEventTickets,
  cancelBooking,
  getUserBookings,
} from "./booking.controller.js";

const router = Router();

router.post("/", bookEventTickets);
router.get("/", getUserBookings);
router.patch("/:id/cancel", cancelBooking);

export const bookingRoutes = router;
