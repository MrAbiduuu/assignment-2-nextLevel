import type { Request } from "express";
import jwt from "jsonwebtoken";
import type { IJwtPayload, UserRole } from "./auth.interface";

export const toPublicUser = <T extends { password?: string }>(user: T) => {
  const { password: _password, ...publicUser } = user;
  return publicUser;
};

export const getAuthenticatedUser = (req: Request) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ")
    ? header.slice(7).trim()
    : header?.trim();

  if (!token) return null;

  const secret = process.env.JWT_SECRET;
  if (!secret) return null;

  try {
    const decoded = jwt.verify(token, secret);
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.id !== "number" ||
      typeof decoded.role !== "string"
    ) {
      return null;
    }

    return { id: decoded.id, role: decoded.role as UserRole };
  } catch {
    return null;
  }
};

export const signToken = (payload: IJwtPayload): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const expiresIn = (process.env.JWT_EXPIRES_IN ?? "7d") as NonNullable<
    jwt.SignOptions["expiresIn"]
  >;

  return jwt.sign(payload, secret, { expiresIn });
};
