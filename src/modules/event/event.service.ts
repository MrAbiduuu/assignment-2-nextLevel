import { pool } from "../../db";
import type {
  ICreateEventPayload,
  IUpdateEventPayload,
} from "./event.interface";

const UPDATE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",       
  "total_seats",
  "price",
] as const;

const ensureBookingTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id SERIAL PRIMARY KEY,
      event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
      attendee_id INTEGER NOT NULL REFERENCES users(id),
      tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
      total_price NUMERIC(10, 2) NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
        CHECK (status IN ('confirmed', 'cancelled')),
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);
};

const createEventIntoDB = async (
  payload: ICreateEventPayload,
  organizerId: number,
) => {
  const { title, description, category, date, location, total_seats, price } =
    payload;

  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats,
        available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [title, description, category, date, location, total_seats, price, organizerId],
  );

  return result;
};

const getAllEventsFromDB = async (search?: string) => {
  const result = search
    ? await pool.query(
        `SELECT * FROM events
          WHERE title ILIKE $1 OR description ILIKE $1
          ORDER BY created_at DESC`,
        [`%${search}%`],
      )
    : await pool.query(`SELECT * FROM events ORDER BY created_at DESC`);

  return result;
};

const getEventByIdFromDB = async (id: number) => {
  const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [id]);
  return result;
};

const getSingleEventFromDB = async (id: number) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
       FROM events e
       JOIN users u ON u.id = e.organizer_id
      WHERE e.id = $1`,
    [id],
  );
  return result;
};

const getSoldTickets = async (eventId: number): Promise<number> => {
  await ensureBookingTable();

  const result = await pool.query(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
       FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );

  return Number(result.rows[0]?.sold ?? 0);
};

const hasConfirmedBookings = async (eventId: number): Promise<boolean> => {
  await ensureBookingTable();

  const result = await pool.query(
    `SELECT 1 FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      LIMIT 1`,
    [eventId],
  );

  return result.rows.length > 0;
};

const updateEventInDB = async (
  id: number,
  payload: IUpdateEventPayload,
  sold: number,
) => {
  const assignments: string[] = [];
  const values: unknown[] = [];

  for (const field of UPDATE_FIELDS) {
    const value = payload[field];
    if (value === undefined) continue;

    values.push(value);
    assignments.push(`${field} = $${values.length}`);

    if (field === "total_seats") {
      values.push(Number(value) - sold);
      assignments.push(`available_seats = $${values.length}`);
    }
  }

  values.push(id);

  const result = await pool.query(
    `UPDATE events
        SET ${assignments.join(", ")}, updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING *`,
    values,
  );

  return result;
};

const deleteEventById = async (id: number) => {
  const result = await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
  return result;
};

export const eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getEventByIdFromDB,
  getSingleEventFromDB,
  getSoldTickets,
  hasConfirmedBookings,
  updateEventInDB,
  deleteEventById,
};
