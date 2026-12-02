import type { PoolClient } from "pg";
import { pool } from "../../db";
import type {
  CancelBookingResult,
  CreateBookingResult,
  IBooking,
  ICreateBookingPayload,
} from "./booking.interface";

const rollbackWith = async <T>(client: PoolClient, result: T): Promise<T> => {
  await client.query("ROLLBACK");
  return result;
};

const createBookingInDB = async (
  payload: ICreateBookingPayload,
  attendeeId: number,
): Promise<CreateBookingResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [payload.event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      return rollbackWith(client, { status: "event_not_found" as const });
    }

    if (event.organizer_id === attendeeId) {
      return rollbackWith(client, { status: "own_event" as const });
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      return rollbackWith(client, { status: "event_passed" as const });
    }

    if (event.available_seats < payload.tickets_booked) {
      return rollbackWith(client, { status: "insufficient_seats" as const });
    }

    const totalPrice = (
      Number(event.price) * payload.tickets_booked
    ).toFixed(2);

    await client.query(
      `UPDATE events
          SET available_seats = available_seats - $1,
              updated_at = NOW()
        WHERE id = $2`,
      [payload.tickets_booked, payload.event_id],
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings
         (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING *`,
      [
        payload.event_id,
        attendeeId,
        payload.tickets_booked,
        totalPrice,
      ],
    );

    await client.query("COMMIT");

    return { status: "ok", booking: bookingResult.rows[0] as IBooking };
  } catch (error) {
    await rollbackWith(client, null);
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookingsFromDB = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at,
            e.id AS event_id,
            e.title AS event_title,
            e.date AS event_date,
            e.location AS event_location
       FROM bookings b
       JOIN events e ON e.id = b.event_id
      WHERE b.attendee_id = $1
      ORDER BY b.created_at DESC, b.id DESC`,
    [userId],
  );

  return result;
};

const cancelBookingInDB = async (
  bookingId: number,
  userId: number,
): Promise<CancelBookingResult> => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const bookingResult = await client.query(
      `SELECT * FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId],
    );
    const booking = bookingResult.rows[0];

    if (!booking) {
      return rollbackWith(client, {
        status: "booking_not_found" as const,
      });
    }

    if (booking.attendee_id !== userId) {
      return rollbackWith(client, { status: "forbidden" as const });
    }

    if (booking.status === "cancelled") {
      return rollbackWith(client, { status: "already_cancelled" as const });
    }

    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [booking.event_id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      return rollbackWith(client, { status: "event_not_found" as const });
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      return rollbackWith(client, { status: "event_passed" as const });
    }

    const updatedBooking = await client.query(
      `UPDATE bookings
          SET status = 'cancelled',
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [bookingId],
    );

    await client.query(
      `UPDATE events
          SET available_seats = available_seats + $1,
              updated_at = NOW()
        WHERE id = $2`,
      [booking.tickets_booked, booking.event_id],
    );

    await client.query("COMMIT");

    return {
      status: "ok",
      booking: updatedBooking.rows[0] as IBooking,
    };
  } catch (error) {
    await rollbackWith(client, null);
    throw error;
  } finally {
    client.release();
  }
};

export const bookingService = {
  createBookingInDB,
  getUserBookingsFromDB,
  cancelBookingInDB,
};
