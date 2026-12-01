import type { Request, Response } from "express";

export const signup = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};

export const login = async (_req: Request, res: Response) => {
  res.status(501).json({ success: false, message: "Not implemented" });
};
