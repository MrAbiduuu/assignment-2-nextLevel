export type BookingStatus = "confirmed" | "cancelled";

export interface IBooking {
  id: number;
  event_id: number;
  attendee_id: number;
  tickets_booked: number;
  total_price: string;
  status: BookingStatus;
  created_at: Date;
  updated_at: Date;
}

export interface ICreateBookingPayload {
  event_id: number;
  tickets_booked: number;
}

export interface IValidationError {
  field: string;
  message: string;
}

export type CreateBookingResult =
  | { status: "ok"; booking: IBooking }
  | { status: "event_not_found" }
  | { status: "own_event" }
  | { status: "event_passed" }
  | { status: "insufficient_seats" };

export type CancelBookingResult =
  | { status: "ok"; booking: IBooking }
  | { status: "booking_not_found" }
  | { status: "event_not_found" }
  | { status: "forbidden" }
  | { status: "already_cancelled" }
  | { status: "event_passed" };
