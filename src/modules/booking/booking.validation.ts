import type { IValidationError } from "./booking.interface";

const isPositiveInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value > 0;

export const validateCreateBooking = (body: unknown): IValidationError[] => {
  const data = (body ?? {}) as Record<string, unknown>;
  const errors: IValidationError[] = [];

  if (!isPositiveInteger(data.event_id)) {
    errors.push({
      field: "event_id",
      message: "event_id is required and must be a positive integer",
    });
  }

  if (!isPositiveInteger(data.tickets_booked)) {
    errors.push({
      field: "tickets_booked",
      message: "tickets_booked is required and must be a positive integer",
    });
  }

  return errors;
};

export const parseBookingId = (
  value: string | string[] | undefined,
): number | null => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
};
