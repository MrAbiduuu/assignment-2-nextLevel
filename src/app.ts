import express, { type Request, type Response } from "express";
import { authRoutes } from "./modules/auth/auth.route.js";
import { bookingRoutes } from "./modules/booking/booking.route.js";
import { eventRoutes } from "./modules/event/event.route.js";

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req: Request, res: Response) => {
  res
    .status(200)
    .json({ success: true, message: "This is root route", author: "PH" });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

export default app;
