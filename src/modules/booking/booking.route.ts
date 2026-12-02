import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authenticate } from "../auth/auth.middleware";

const router = Router();

router.post("/", authenticate, bookingController.bookEventTickets);
router.get("/", authenticate, bookingController.getUserBookings);
router.patch("/:id/cancel", authenticate, bookingController.cancelBooking);

export const bookingRoutes = router;
