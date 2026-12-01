import type { Request, Response } from "express";

export const bookEventTickets = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};

export const getUserBookings = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};

export const cancelBooking = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};
