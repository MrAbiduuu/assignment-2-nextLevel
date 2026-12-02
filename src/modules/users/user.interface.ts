import type { IValidationError, UserRole } from "../auth/auth.interface";
import { isUserRole } from "../auth/auth.validation";

export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export type IPublicUser = Omit<IUser, "password">;

export interface IUpdateUserPayload {
  name?: string;
  email?: string;
  password?: string;
  role?: UserRole;
}

export type IUpdateUserValidation = {
  errors: IValidationError[];
  data: IUpdateUserPayload;
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isValidEmail = (value: unknown): boolean =>
  isNonEmptyString(value) && EMAIL_PATTERN.test(value.trim());

export const validateUpdateUser = (body: unknown): IUpdateUserValidation => {
  const data = (body ?? {}) as Record<string, unknown>;
  const errors: IValidationError[] = [];
  const update: IUpdateUserPayload = {};

  if (data.name !== undefined) {
    if (isNonEmptyString(data.name)) {
      update.name = data.name.trim();
    } else {
      errors.push({
        field: "name",
        message: "name must be a non-empty string",
      });
    }
  }

  if (data.email !== undefined) {
    if (isValidEmail(data.email)) {
      update.email = (data.email as string).trim().toLowerCase();
    } else {
      errors.push({
        field: "email",
        message: "email must be a valid email address",
      });
    }
  }

  if (data.password !== undefined) {
    if (
      typeof data.password === "string" &&
      data.password.length >= MIN_PASSWORD_LENGTH
    ) {
      update.password = data.password;
    } else {
      errors.push({
        field: "password",
        message: `password must be at least ${MIN_PASSWORD_LENGTH} characters long`,
      });
    }
  }

  if (data.role !== undefined) {
    if (isUserRole(data.role)) {
      update.role = data.role;
    } else {
      errors.push({
        field: "role",
        message: "role must be either 'attendee' or 'organizer'",
      });
    }
  }

  if (Object.keys(update).length === 0 && errors.length === 0) {
    errors.push({
      field: "body",
      message: "At least one updatable field is required",
    });
  }

  return { errors, data: update };
};
