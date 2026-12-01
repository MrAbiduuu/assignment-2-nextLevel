import type { Request, Response } from "express";
import { eventService } from "./event.service";
import type { ICreateEventPayload, IUpdateEventPayload } from "./event.interface";
import {
  parseEventId,
  validateCreateEvent,
  validateUpdateEvent,
} from "./event.validation";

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

const createEvent = async (req: Request, res: Response) => {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (userId === null) return;

    const errors = validateCreateEvent(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors,
      });
    }

    const result = await eventService.createEventIntoDB(
      req.body as ICreateEventPayload,
      userId,
    );

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const getAllEvents = async (req: Request, res: Response) => {
  try {
    const rawSearch = req.query.search;
    const search = typeof rawSearch === "string" ? rawSearch : undefined;

    const result = await eventService.getAllEventsFromDB(search);

    return res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result.rows,
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const getSingleEvent = async (req: Request, res: Response) => {
  try {
    const id = parseEventId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid event id",
      });
    }

    const result = await eventService.getSingleEventFromDB(id);
    const row = result.rows[0];
    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: {
        id: row.id,
        title: row.title,
        description: row.description,
        category: row.category,
        date: row.date,
        location: row.location,
        total_seats: row.total_seats,
        available_seats: row.available_seats,
        price: row.price,
        organizer_id: row.organizer_id,
        organizer: {
          id: row.organizer_id,
          name: row.organizer_name,
          email: row.organizer_email,
        },
        created_at: row.created_at,
        updated_at: row.updated_at,
      },
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const updateEvent = async (req: Request, res: Response) => {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (userId === null) return;

    const id = parseEventId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid event id",
      });
    }

    const errors = validateUpdateEvent(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors,
      });
    }

    const existing = await eventService.getEventByIdFromDB(id);
    const event = existing.rows[0];
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (event.organizer_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you are not the organizer of this event",
      });
    }

    const payload = req.body as IUpdateEventPayload;
    let sold = 0;
    if (payload.total_seats !== undefined) {
      sold = await eventService.getSoldTickets(id);
      if (Number(payload.total_seats) < sold) {
        return res.status(400).json({
          success: false,
          message: "total_seats cannot be less than the number of confirmed tickets sold",
        });
      }
    }

    const result = await eventService.updateEventInDB(id, payload, sold);

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

const deleteEvent = async (req: Request, res: Response) => {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (userId === null) return;

    const id = parseEventId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid event id",
      });
    }

    const existing = await eventService.getEventByIdFromDB(id);
    const event = existing.rows[0];
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (event.organizer_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you are not the organizer of this event",
      });
    }

    if (await eventService.hasConfirmedBookings(id)) {
      return res.status(400).json({
        success: false,
        message: "Event has confirmed bookings and cannot be deleted",
      });
    }

    await eventService.deleteEventById(id);

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null,
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent,
};
