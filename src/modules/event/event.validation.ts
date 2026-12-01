import type { IValidationError } from "./event.interface";

type UnknownRecord = Record<string, unknown>;

const isNonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isValidDate = (value: unknown): boolean =>
  isNonEmptyString(value) && !Number.isNaN(Date.parse(value));

const isValidSeats = (value: unknown): boolean =>
  typeof value === "number" && Number.isInteger(value) && value > 0;

const isValidPrice = (value: unknown): boolean =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

const REQUIRED_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

const validateField = (field: string, value: unknown): IValidationError | null => {
  switch (field) {
    case "title":
    case "description":
    case "category":
    case "location":
      return isNonEmptyString(value)
        ? null
        : { field, message: `${field} is required and must be a non-empty string` };
    case "date":
      return isValidDate(value)
        ? null
        : { field, message: "date is required and must be a valid date" };
    case "total_seats":
      return isValidSeats(value)
        ? null
        : { field, message: "total_seats is required and must be a positive integer" };
    case "price":
      return isValidPrice(value)
        ? null
        : { field, message: "price is required and must be a number greater than or equal to 0" };
    default:
      return null;
  }
};

export const validateCreateEvent = (body: unknown): IValidationError[] => {
  const data = (body ?? {}) as UnknownRecord;
  const errors: IValidationError[] = [];

  for (const field of REQUIRED_FIELDS) {
    const error = validateField(field, data[field]);
    if (error) errors.push(error);
  }

  return errors;
};

export const validateUpdateEvent = (body: unknown): IValidationError[] => {
  const data = (body ?? {}) as UnknownRecord;
  const errors: IValidationError[] = [];
  const presentFields = REQUIRED_FIELDS.filter((field) => data[field] !== undefined);

  if (presentFields.length === 0) {
    errors.push({
      field: "body",
      message: "At least one updatable field is required",
    });
    return errors;
  }

  for (const field of presentFields) {
    const error = validateField(field, data[field]);
    if (error) errors.push(error);
  }

  return errors;
};

export const parseEventId = (
  value: string | string[] | undefined,
): number | null => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
};
