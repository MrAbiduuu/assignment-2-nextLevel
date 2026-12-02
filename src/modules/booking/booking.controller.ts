import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import type { ICreateBookingPayload } from "./booking.interface";
import { parseBookingId, validateCreateBooking } from "./booking.validation";

const getAuthenticatedUserId = (req: Request, res: Response): number | null => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: authentication token is required",
    });
    return null;
  }
  return req.user.id;
};

const bookEventTickets = async (req: Request, res: Response) => {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (userId === null) return;

    const errors = validateCreateBooking(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors,
      });
    }

    const result = await bookingService.createBookingInDB(
      req.body as ICreateBookingPayload,
      userId,
    );

    switch (result.status) {
      case "event_not_found":
        return res.status(404).json({
          success: false,
          message: "Event not found",
        });
      case "own_event":
        return res.status(403).json({
          success: false,
          message: "Organizers cannot book tickets for their own events",
        });
      case "event_passed":
        return res.status(400).json({
          success: false,
          message: "Event has already passed",
        });
      case "insufficient_seats":
        return res.status(400).json({
          success: false,
          message: "Insufficient available seats for this event",
        });
      case "ok":
        return res.status(201).json({
          success: true,
          message: "Tickets booked successfully",
          data: result.booking,
        });
    }
  } catch (error) {
    console.error("BOOKING ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const getUserBookings = async (req: Request, res: Response) => {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (userId === null) return;

    const result = await bookingService.getUserBookingsFromDB(userId);

    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result.rows.map((row) => ({
        id: row.id,
        event: {
          id: row.event_id,
          title: row.event_title,
          date: row.event_date,
          location: row.event_location,
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at,
      })),
    });
  } catch (error) {
    console.error("BOOKING ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const cancelBooking = async (req: Request, res: Response) => {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (userId === null) return;

    const bookingId = parseBookingId(req.params.id);
    if (bookingId === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking id",
      });
    }

    const result = await bookingService.cancelBookingInDB(bookingId, userId);

    switch (result.status) {
      case "booking_not_found":
        return res.status(404).json({
          success: false,
          message: "Booking not found",
        });
      case "event_not_found":
        return res.status(404).json({
          success: false,
          message: "Event not found",
        });
      case "forbidden":
        return res.status(403).json({
          success: false,
          message: "Forbidden: this booking belongs to another user",
        });
      case "already_cancelled":
        return res.status(409).json({
          success: false,
          message: "Booking is already cancelled",
        });
      case "event_passed":
        return res.status(400).json({
          success: false,
          message: "Event has already passed and cannot be cancelled",
        });
      case "ok":
        return res.status(200).json({
          success: true,
          message: "Booking cancelled successfully",
          data: result.booking,
        });
    }
  } catch (error) {
    console.error("BOOKING ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const bookingController = {
  bookEventTickets,
  getUserBookings,
  cancelBooking,
};
