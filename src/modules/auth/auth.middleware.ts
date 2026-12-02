import type { NextFunction, Request, Response } from "express";
import { getAuthenticatedUser } from "../auth/auth.utils";

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: invalid or missing token",
    });
  }

  req.user = user;
  return next();
};

export const authorize =
  (...roles: string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: invalid or missing token",
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: insufficient permissions",
      });
    }

    return next();
  };
