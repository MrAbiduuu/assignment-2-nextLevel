import type { Request, Response } from "express";

export const createEvent = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};

export const getAllEvents = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};

export const getSingleEvent = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};

export const updateEvent = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};

export const deleteEvent = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};
