import type { Request, Response } from "express";
import { userService } from "./user.service";
import { validateUpdateUser } from "./user.interface";

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  (error as { code?: unknown }).code === "23505";

const parseUserId = (value: string | string[] | undefined): number | null => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
};

export const createUser = async (req: Request, res: Response) => {
  try {
    const result = await userService.createUserIntoDB(req.body);
    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: result,
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : String(error),
      error: error,
    });
  }
};

export const getAllusers = async (req: Request, res: Response) => {
  try {
    const result = await userService.getAllUsersFromDB();
    res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      total: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : String(error),
      error: error,
    });
  }
};

export const getSingleusers = async (req: Request, res: Response) => {
  try {
    const id = parseUserId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id",
      });
    }

    const result = await userService.getSingleUserFromDB(id);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      data: result.rows[0],
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : String(error),
      error: error,
    });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const id = parseUserId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id",
      });
    }

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: authentication token is required",
      });
    }

    if (req.user.id !== id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you can only update your own account",
      });
    }

    const { errors, data } = validateUpdateUser(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors,
      });
    }

    const result = await userService.updateUserInDB(data, id);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: result.rows[0],
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : String(error),
      error: error,
    });
  }
};

export const userController = {
  createUser,
  getAllusers,
  getSingleusers,
  updateUser,
};
