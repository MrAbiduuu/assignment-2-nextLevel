import type { IValidationError, UserRole } from "./auth.interface";

type UnknownRecord = Record<string, unknown>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

export const USER_ROLES: UserRole[] = ["attendee", "organizer"];

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isValidEmail = (value: unknown): boolean =>
  isNonEmptyString(value) && EMAIL_PATTERN.test(value.trim());

export const isUserRole = (value: unknown): value is UserRole =>
  typeof value === "string" && USER_ROLES.includes(value as UserRole);

const FIELD_VALIDATORS: Record<string, (value: unknown) => IValidationError | null> = {
  name: (value) =>
    isNonEmptyString(value)
      ? null
      : {
          field: "name",
          message: "name is required and must be a non-empty string",
        },
  email: (value) =>
    isValidEmail(value)
      ? null
      : {
          field: "email",
          message: "email is required and must be a valid email address",
        },
  password: (value) =>
    typeof value === "string" && value.length >= MIN_PASSWORD_LENGTH
      ? null
      : {
          field: "password",
          message: `password is required and must be at least ${MIN_PASSWORD_LENGTH} characters long`,
        },
  role: (value) =>
    value === undefined || isUserRole(value)
      ? null
      : {
          field: "role",
          message: "role must be either 'attendee' or 'organizer'",
        },
};

export const validateSignup = (body: unknown): IValidationError[] => {
  const data = (body ?? {}) as UnknownRecord;
  const errors: IValidationError[] = [];

  for (const field of ["name", "email", "password", "role"]) {
    const validate = FIELD_VALIDATORS[field];
    if (!validate) continue;

    const error = validate(data[field]);
    if (error) errors.push(error);
  }

  return errors;
};

export const validateLogin = (body: unknown): IValidationError[] => {
  const data = (body ?? {}) as UnknownRecord;
  const errors: IValidationError[] = [];

  if (!isNonEmptyString(data.email)) {
    errors.push({ field: "email", message: "email is required" });
  }

  if (!isNonEmptyString(data.password)) {
    errors.push({ field: "password", message: "password is required" });
  }

  return errors;
};
