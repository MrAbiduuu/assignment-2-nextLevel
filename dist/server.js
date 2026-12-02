
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/server.ts
import "dotenv/config";

// src/app.ts
import express from "express";
import "dotenv/config";

// src/modules/users/user.route.ts
import { Router } from "express";

// src/db/index.ts
import { Pool } from "pg";

// src/config/index.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(process.cwd(), ".env") });
var config = {
  port: process.env.PORT || 5e3,
  connectionString: process.env.DATABASE_URL
};
var config_default = config;

// src/db/index.ts
var pool = new Pool({
  connectionString: config_default.connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});
var initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'attendee'
          CHECK (role IN ('attendee', 'organizer')),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);
    await pool.query(`
        CREATE TABLE IF NOT EXISTS events (
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(100) NOT NULL,
            date TIMESTAMP NOT NULL,
            location TEXT NOT NULL,
            total_seats INTEGER NOT NULL CHECK (total_seats > 0),
            available_seats INTEGER NOT NULL,
            price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
            organizer_id INTEGER NOT NULL REFERENCES users(id),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW(),
            
            CHECK (
                available_seats >= 0
                AND available_seats <= total_seats
            )
        );`);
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
        );`);
    console.log("Database connected successfully");
  } catch (error) {
    console.log(error);
  }
};

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";

// src/modules/auth/auth.utils.ts
import jwt from "jsonwebtoken";
var toPublicUser = (user) => {
  const { password: _password, ...publicUser } = user;
  return publicUser;
};
var getAuthenticatedUser = (req) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : header?.trim();
  if (!token) return null;
  const secret = process.env.JWT_SECRET;
  if (!secret) return null;
  try {
    const decoded = jwt.verify(token, secret);
    if (typeof decoded !== "object" || decoded === null || typeof decoded.id !== "number" || typeof decoded.role !== "string") {
      return null;
    }
    return { id: decoded.id, role: decoded.role };
  } catch {
    return null;
  }
};
var signToken = (payload) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }
  const expiresIn = process.env.JWT_EXPIRES_IN ?? "7d";
  return jwt.sign(payload, secret, { expiresIn });
};

// src/modules/auth/auth.service.ts
var SALT_ROUNDS = 10;
var hashPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);
var comparePassword = (plainPassword, storedPassword) => bcrypt.compare(plainPassword, storedPassword);
var signupUserIntoDB = async (payload) => {
  const { name, email, password, role = "attendee" } = payload;
  const hashedPassword = await hashPassword(password);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name.trim(), email.trim().toLowerCase(), hashedPassword, role]
  );
  return result.rows[0];
};
var findUserByEmail = async (email) => {
  const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [
    email.trim().toLowerCase()
  ]);
  return result.rows[0] ?? null;
};
var loginUserFromDB = async (payload) => {
  const user = await findUserByEmail(payload.email);
  if (!user) return null;
  const isPasswordValid = await comparePassword(payload.password, user.password);
  if (!isPasswordValid) return null;
  const token = signToken({ id: user.id, role: user.role });
  const { id, name, email, role } = toPublicUser(user);
  return { token, user: { id, name, email, role } };
};
var authService = {
  signupUserIntoDB,
  loginUserFromDB
};

// src/modules/users/user.service.ts
var PUBLIC_USER_COLUMNS = "id, name, email, role, created_at, updated_at";
var createUserIntoDB = async (payload) => {
  const { name, email, password, role } = payload;
  const hashedPassword = await hashPassword(password);
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PUBLIC_USER_COLUMNS}`,
    [name.trim(), email.trim().toLowerCase(), hashedPassword, role]
  );
  return result.rows[0];
};
var getAllUsersFromDB = async () => {
  const result = await pool.query(
    `SELECT ${PUBLIC_USER_COLUMNS}
       FROM users
       ORDER BY id ASC`
  );
  return result;
};
var getSingleUserFromDB = async (id) => {
  const result = await pool.query(
    `SELECT ${PUBLIC_USER_COLUMNS}
       FROM users
       WHERE id = $1`,
    [id]
  );
  return result;
};
var updateUserInDB = async (payload, id) => {
  const hashedPassword = payload.password !== void 0 ? await hashPassword(payload.password) : void 0;
  const changes = [
    ["name", payload.name],
    ["email", payload.email],
    ["password", hashedPassword],
    ["role", payload.role]
  ];
  const assignments = [];
  const values = [];
  for (const [column, value] of changes) {
    if (value === void 0) continue;
    values.push(value);
    assignments.push(`${column} = $${values.length}`);
  }
  values.push(id);
  const result = await pool.query(
    `UPDATE users
        SET ${assignments.join(", ")}, updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING ${PUBLIC_USER_COLUMNS}`,
    values
  );
  return result;
};
var userService = {
  createUserIntoDB,
  getAllUsersFromDB,
  getSingleUserFromDB,
  updateUserInDB
};

// src/modules/auth/auth.validation.ts
var EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var MIN_PASSWORD_LENGTH = 6;
var USER_ROLES = ["attendee", "organizer"];
var isNonEmptyString = (value) => typeof value === "string" && value.trim().length > 0;
var isValidEmail = (value) => isNonEmptyString(value) && EMAIL_PATTERN.test(value.trim());
var isUserRole = (value) => typeof value === "string" && USER_ROLES.includes(value);
var FIELD_VALIDATORS = {
  name: (value) => isNonEmptyString(value) ? null : {
    field: "name",
    message: "name is required and must be a non-empty string"
  },
  email: (value) => isValidEmail(value) ? null : {
    field: "email",
    message: "email is required and must be a valid email address"
  },
  password: (value) => typeof value === "string" && value.length >= MIN_PASSWORD_LENGTH ? null : {
    field: "password",
    message: `password is required and must be at least ${MIN_PASSWORD_LENGTH} characters long`
  },
  role: (value) => value === void 0 || isUserRole(value) ? null : {
    field: "role",
    message: "role must be either 'attendee' or 'organizer'"
  }
};
var validateSignup = (body) => {
  const data = body ?? {};
  const errors = [];
  for (const field of ["name", "email", "password", "role"]) {
    const validate = FIELD_VALIDATORS[field];
    if (!validate) continue;
    const error = validate(data[field]);
    if (error) errors.push(error);
  }
  return errors;
};
var validateLogin = (body) => {
  const data = body ?? {};
  const errors = [];
  if (!isNonEmptyString(data.email)) {
    errors.push({ field: "email", message: "email is required" });
  }
  if (!isNonEmptyString(data.password)) {
    errors.push({ field: "password", message: "password is required" });
  }
  return errors;
};

// src/modules/users/user.interface.ts
var EMAIL_PATTERN2 = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
var MIN_PASSWORD_LENGTH2 = 6;
var isNonEmptyString2 = (value) => typeof value === "string" && value.trim().length > 0;
var isValidEmail2 = (value) => isNonEmptyString2(value) && EMAIL_PATTERN2.test(value.trim());
var validateUpdateUser = (body) => {
  const data = body ?? {};
  const errors = [];
  const update = {};
  if (data.name !== void 0) {
    if (isNonEmptyString2(data.name)) {
      update.name = data.name.trim();
    } else {
      errors.push({
        field: "name",
        message: "name must be a non-empty string"
      });
    }
  }
  if (data.email !== void 0) {
    if (isValidEmail2(data.email)) {
      update.email = data.email.trim().toLowerCase();
    } else {
      errors.push({
        field: "email",
        message: "email must be a valid email address"
      });
    }
  }
  if (data.password !== void 0) {
    if (typeof data.password === "string" && data.password.length >= MIN_PASSWORD_LENGTH2) {
      update.password = data.password;
    } else {
      errors.push({
        field: "password",
        message: `password must be at least ${MIN_PASSWORD_LENGTH2} characters long`
      });
    }
  }
  if (data.role !== void 0) {
    if (isUserRole(data.role)) {
      update.role = data.role;
    } else {
      errors.push({
        field: "role",
        message: "role must be either 'attendee' or 'organizer'"
      });
    }
  }
  if (Object.keys(update).length === 0 && errors.length === 0) {
    errors.push({
      field: "body",
      message: "At least one updatable field is required"
    });
  }
  return { errors, data: update };
};

// src/modules/users/user.controller.ts
var isUniqueViolation = (error) => typeof error === "object" && error !== null && "code" in error && error.code === "23505";
var parseUserId = (value) => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
};
var createUser = async (req, res) => {
  try {
    const result = await userService.createUserIntoDB(req.body);
    res.status(201).json({
      success: true,
      message: "User created successfully",
      data: result
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : String(error),
      error
    });
  }
};
var getAllusers = async (req, res) => {
  try {
    const result = await userService.getAllUsersFromDB();
    res.status(200).json({
      success: true,
      message: "Users retrieved successfully",
      total: result.rows.length,
      data: result.rows
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : String(error),
      error
    });
  }
};
var getSingleusers = async (req, res) => {
  try {
    const id = parseUserId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id"
      });
    }
    const result = await userService.getSingleUserFromDB(id);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    res.status(200).json({
      success: true,
      message: "User retrieved successfully",
      data: result.rows[0]
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : String(error),
      error
    });
  }
};
var updateUser = async (req, res) => {
  try {
    const id = parseUserId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid user id"
      });
    }
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: authentication token is required"
      });
    }
    if (req.user.id !== id) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you can only update your own account"
      });
    }
    const { errors, data } = validateUpdateUser(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors
      });
    }
    const result = await userService.updateUserInDB(data, id);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    res.status(200).json({
      success: true,
      message: "User updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    if (isUniqueViolation(error)) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }
    res.status(500).json({
      success: false,
      message: error instanceof Error ? error.message : String(error),
      error
    });
  }
};
var userController = {
  createUser,
  getAllusers,
  getSingleusers,
  updateUser
};

// src/modules/auth/auth.middleware.ts
var authenticate = (req, res, next) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: invalid or missing token"
    });
  }
  req.user = user;
  return next();
};

// src/modules/users/user.route.ts
var router = Router();
router.post("/", userController.createUser);
router.get("/", userController.getAllusers);
router.get("/:id", userController.getSingleusers);
router.put("/:id", authenticate, userController.updateUser);
var userRoutes = router;

// src/modules/auth/auth.route.ts
import { Router as Router2 } from "express";

// src/modules/auth/auth.controller.ts
var isUniqueViolation2 = (error) => typeof error === "object" && error !== null && "code" in error && error.code === "23505";
var signup = async (req, res) => {
  try {
    const errors = validateSignup(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors
      });
    }
    const result = await authService.signupUserIntoDB(
      req.body
    );
    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result
    });
  } catch (error) {
    if (isUniqueViolation2(error)) {
      return res.status(409).json({
        success: false,
        message: "Email is already registered"
      });
    }
    console.error("AUTH ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var login = async (req, res) => {
  try {
    const errors = validateLogin(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors
      });
    }
    const result = await authService.loginUserFromDB(req.body);
    if (!result) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }
    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: result
    });
  } catch (error) {
    console.error("AUTH ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};

// src/modules/auth/auth.route.ts
var router2 = Router2();
router2.post("/signup", signup);
router2.post("/login", login);
var authRoutes = router2;

// src/modules/event/event.route.ts
import { Router as Router3 } from "express";

// src/modules/event/event.service.ts
var UPDATE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price"
];
var ensureBookingTable = async () => {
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
var createEventIntoDB = async (payload, organizerId) => {
  const { title, description, category, date, location, total_seats, price } = payload;
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats,
        available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [title, description, category, date, location, total_seats, price, organizerId]
  );
  return result;
};
var getAllEventsFromDB = async (search) => {
  const result = search ? await pool.query(
    `SELECT * FROM events
          WHERE title ILIKE $1 OR description ILIKE $1
          ORDER BY created_at DESC`,
    [`%${search}%`]
  ) : await pool.query(`SELECT * FROM events ORDER BY created_at DESC`);
  return result;
};
var getEventByIdFromDB = async (id) => {
  const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [id]);
  return result;
};
var getSingleEventFromDB = async (id) => {
  const result = await pool.query(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
       FROM events e
       JOIN users u ON u.id = e.organizer_id
      WHERE e.id = $1`,
    [id]
  );
  return result;
};
var getSoldTickets = async (eventId) => {
  await ensureBookingTable();
  const result = await pool.query(
    `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
       FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId]
  );
  return Number(result.rows[0]?.sold ?? 0);
};
var hasConfirmedBookings = async (eventId) => {
  await ensureBookingTable();
  const result = await pool.query(
    `SELECT 1 FROM bookings
      WHERE event_id = $1 AND status = 'confirmed'
      LIMIT 1`,
    [eventId]
  );
  return result.rows.length > 0;
};
var updateEventInDB = async (id, payload, sold) => {
  const assignments = [];
  const values = [];
  for (const field of UPDATE_FIELDS) {
    const value = payload[field];
    if (value === void 0) continue;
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
    values
  );
  return result;
};
var deleteEventById = async (id) => {
  const result = await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
  return result;
};
var eventService = {
  createEventIntoDB,
  getAllEventsFromDB,
  getEventByIdFromDB,
  getSingleEventFromDB,
  getSoldTickets,
  hasConfirmedBookings,
  updateEventInDB,
  deleteEventById
};

// src/modules/event/event.validation.ts
var isNonEmptyString3 = (value) => typeof value === "string" && value.trim().length > 0;
var isValidDate = (value) => isNonEmptyString3(value) && !Number.isNaN(Date.parse(value));
var isValidSeats = (value) => typeof value === "number" && Number.isInteger(value) && value > 0;
var isValidPrice = (value) => typeof value === "number" && Number.isFinite(value) && value >= 0;
var REQUIRED_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price"
];
var validateField = (field, value) => {
  switch (field) {
    case "title":
    case "description":
    case "category":
    case "location":
      return isNonEmptyString3(value) ? null : { field, message: `${field} is required and must be a non-empty string` };
    case "date":
      return isValidDate(value) ? null : { field, message: "date is required and must be a valid date" };
    case "total_seats":
      return isValidSeats(value) ? null : { field, message: "total_seats is required and must be a positive integer" };
    case "price":
      return isValidPrice(value) ? null : { field, message: "price is required and must be a number greater than or equal to 0" };
    default:
      return null;
  }
};
var validateCreateEvent = (body) => {
  const data = body ?? {};
  const errors = [];
  for (const field of REQUIRED_FIELDS) {
    const error = validateField(field, data[field]);
    if (error) errors.push(error);
  }
  return errors;
};
var validateUpdateEvent = (body) => {
  const data = body ?? {};
  const errors = [];
  const presentFields = REQUIRED_FIELDS.filter((field) => data[field] !== void 0);
  if (presentFields.length === 0) {
    errors.push({
      field: "body",
      message: "At least one updatable field is required"
    });
    return errors;
  }
  for (const field of presentFields) {
    const error = validateField(field, data[field]);
    if (error) errors.push(error);
  }
  return errors;
};
var parseEventId = (value) => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
};

// src/modules/event/event.controller.ts
var getAuthenticatedUserId = (req, res) => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: authentication token is required"
    });
    return null;
  }
  return req.user.id;
};
var createEvent = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (userId === null) return;
    const errors = validateCreateEvent(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors
      });
    }
    const result = await eventService.createEventIntoDB(
      req.body,
      userId
    );
    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var getAllEvents = async (req, res) => {
  try {
    const rawSearch = req.query.search;
    const search = typeof rawSearch === "string" ? rawSearch : void 0;
    const result = await eventService.getAllEventsFromDB(search);
    return res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result.rows
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var getSingleEvent = async (req, res) => {
  try {
    const id = parseEventId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid event id"
      });
    }
    const result = await eventService.getSingleEventFromDB(id);
    const row = result.rows[0];
    if (!row) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }
    return res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: {
        id: row.id,
        title: row.title,
        description: row.description,
        category: row.category,
        date: row.date,
        location: row.location,
        total_seats: row.total_seats,
        available_seats: row.available_seats,
        price: row.price,
        organizer_id: row.organizer_id,
        organizer: {
          id: row.organizer_id,
          name: row.organizer_name,
          email: row.organizer_email
        },
        created_at: row.created_at,
        updated_at: row.updated_at
      }
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var updateEvent = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (userId === null) return;
    const id = parseEventId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid event id"
      });
    }
    const errors = validateUpdateEvent(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors
      });
    }
    const existing = await eventService.getEventByIdFromDB(id);
    const event = existing.rows[0];
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }
    if (event.organizer_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you are not the organizer of this event"
      });
    }
    const payload = req.body;
    let sold = 0;
    if (payload.total_seats !== void 0) {
      sold = await eventService.getSoldTickets(id);
      if (Number(payload.total_seats) < sold) {
        return res.status(400).json({
          success: false,
          message: "total_seats cannot be less than the number of confirmed tickets sold"
        });
      }
    }
    const result = await eventService.updateEventInDB(id, payload, sold);
    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result.rows[0]
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var deleteEvent = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (userId === null) return;
    const id = parseEventId(req.params.id);
    if (id === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid event id"
      });
    }
    const existing = await eventService.getEventByIdFromDB(id);
    const event = existing.rows[0];
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found"
      });
    }
    if (event.organizer_id !== userId) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: you are not the organizer of this event"
      });
    }
    if (await eventService.hasConfirmedBookings(id)) {
      return res.status(400).json({
        success: false,
        message: "Event has confirmed bookings and cannot be deleted"
      });
    }
    await eventService.deleteEventById(id);
    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    console.error("EVENT ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var eventController = {
  createEvent,
  getAllEvents,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/modules/event/event.middleware.ts
import jwt2 from "jsonwebtoken";
var authenticate2 = (req, res, next) => {
  const header = req.headers.authorization;
  const token = header?.startsWith("Bearer ") ? header.slice(7).trim() : header?.trim();
  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: authentication token is required"
    });
  }
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
  try {
    const decoded = jwt2.verify(token, secret);
    if (typeof decoded !== "object" || decoded === null || typeof decoded.id !== "number" || typeof decoded.role !== "string") {
      return res.status(401).json({
        success: false,
        message: "Unauthorized: invalid token"
      });
    }
    req.user = { id: decoded.id, role: decoded.role };
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: invalid or expired token"
    });
  }
};
var requireOrganizer = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Unauthorized: authentication token is required"
    });
  }
  if (req.user.role !== "organizer") {
    return res.status(403).json({
      success: false,
      message: "Forbidden: organizer role required"
    });
  }
  next();
};

// src/modules/event/event.route.ts
var router3 = Router3();
router3.post("/", authenticate2, requireOrganizer, eventController.createEvent);
router3.get("/", eventController.getAllEvents);
router3.get("/:id", eventController.getSingleEvent);
router3.patch(
  "/:id",
  authenticate2,
  requireOrganizer,
  eventController.updateEvent
);
router3.delete(
  "/:id",
  authenticate2,
  requireOrganizer,
  eventController.deleteEvent
);
var eventRoutes = router3;

// src/modules/booking/booking.route.ts
import { Router as Router4 } from "express";

// src/modules/booking/booking.service.ts
var rollbackWith = async (client, result) => {
  await client.query("ROLLBACK");
  return result;
};
var createBookingInDB = async (payload, attendeeId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [payload.event_id]
    );
    const event = eventResult.rows[0];
    if (!event) {
      return rollbackWith(client, { status: "event_not_found" });
    }
    if (event.organizer_id === attendeeId) {
      return rollbackWith(client, { status: "own_event" });
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      return rollbackWith(client, { status: "event_passed" });
    }
    if (event.available_seats < payload.tickets_booked) {
      return rollbackWith(client, { status: "insufficient_seats" });
    }
    const totalPrice = (Number(event.price) * payload.tickets_booked).toFixed(2);
    await client.query(
      `UPDATE events
          SET available_seats = available_seats - $1,
              updated_at = NOW()
        WHERE id = $2`,
      [payload.tickets_booked, payload.event_id]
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
        totalPrice
      ]
    );
    await client.query("COMMIT");
    return { status: "ok", booking: bookingResult.rows[0] };
  } catch (error) {
    await rollbackWith(client, null);
    throw error;
  } finally {
    client.release();
  }
};
var getUserBookingsFromDB = async (userId) => {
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
    [userId]
  );
  return result;
};
var cancelBookingInDB = async (bookingId, userId) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const bookingResult = await client.query(
      `SELECT * FROM bookings WHERE id = $1 FOR UPDATE`,
      [bookingId]
    );
    const booking = bookingResult.rows[0];
    if (!booking) {
      return rollbackWith(client, {
        status: "booking_not_found"
      });
    }
    if (booking.attendee_id !== userId) {
      return rollbackWith(client, { status: "forbidden" });
    }
    if (booking.status === "cancelled") {
      return rollbackWith(client, { status: "already_cancelled" });
    }
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [booking.event_id]
    );
    const event = eventResult.rows[0];
    if (!event) {
      return rollbackWith(client, { status: "event_not_found" });
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      return rollbackWith(client, { status: "event_passed" });
    }
    const updatedBooking = await client.query(
      `UPDATE bookings
          SET status = 'cancelled',
              updated_at = NOW()
        WHERE id = $1
        RETURNING *`,
      [bookingId]
    );
    await client.query(
      `UPDATE events
          SET available_seats = available_seats + $1,
              updated_at = NOW()
        WHERE id = $2`,
      [booking.tickets_booked, booking.event_id]
    );
    await client.query("COMMIT");
    return {
      status: "ok",
      booking: updatedBooking.rows[0]
    };
  } catch (error) {
    await rollbackWith(client, null);
    throw error;
  } finally {
    client.release();
  }
};
var bookingService = {
  createBookingInDB,
  getUserBookingsFromDB,
  cancelBookingInDB
};

// src/modules/booking/booking.validation.ts
var isPositiveInteger = (value) => typeof value === "number" && Number.isInteger(value) && value > 0;
var validateCreateBooking = (body) => {
  const data = body ?? {};
  const errors = [];
  if (!isPositiveInteger(data.event_id)) {
    errors.push({
      field: "event_id",
      message: "event_id is required and must be a positive integer"
    });
  }
  if (!isPositiveInteger(data.tickets_booked)) {
    errors.push({
      field: "tickets_booked",
      message: "tickets_booked is required and must be a positive integer"
    });
  }
  return errors;
};
var parseBookingId = (value) => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return id > 0 ? id : null;
};

// src/modules/booking/booking.controller.ts
var getAuthenticatedUserId2 = (req, res) => {
  if (!req.user) {
    res.status(401).json({
      success: false,
      message: "Unauthorized: authentication token is required"
    });
    return null;
  }
  return req.user.id;
};
var bookEventTickets = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId2(req, res);
    if (userId === null) return;
    const errors = validateCreateBooking(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Validation Error",
        errors
      });
    }
    const result = await bookingService.createBookingInDB(
      req.body,
      userId
    );
    switch (result.status) {
      case "event_not_found":
        return res.status(404).json({
          success: false,
          message: "Event not found"
        });
      case "own_event":
        return res.status(403).json({
          success: false,
          message: "Organizers cannot book tickets for their own events"
        });
      case "event_passed":
        return res.status(400).json({
          success: false,
          message: "Event has already passed"
        });
      case "insufficient_seats":
        return res.status(400).json({
          success: false,
          message: "Insufficient available seats for this event"
        });
      case "ok":
        return res.status(201).json({
          success: true,
          message: "Tickets booked successfully",
          data: result.booking
        });
    }
  } catch (error) {
    console.error("BOOKING ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var getUserBookings = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId2(req, res);
    if (userId === null) return;
    const result = await bookingService.getUserBookingsFromDB(userId);
    return res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result.rows.map((row) => ({
        id: row.id,
        event: {
          id: row.event_id,
          title: row.event_title,
          date: row.event_date,
          location: row.event_location
        },
        tickets_booked: row.tickets_booked,
        total_price: row.total_price,
        status: row.status,
        created_at: row.created_at
      }))
    });
  } catch (error) {
    console.error("BOOKING ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var cancelBooking = async (req, res) => {
  try {
    const userId = getAuthenticatedUserId2(req, res);
    if (userId === null) return;
    const bookingId = parseBookingId(req.params.id);
    if (bookingId === null) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking id"
      });
    }
    const result = await bookingService.cancelBookingInDB(bookingId, userId);
    switch (result.status) {
      case "booking_not_found":
        return res.status(404).json({
          success: false,
          message: "Booking not found"
        });
      case "event_not_found":
        return res.status(404).json({
          success: false,
          message: "Event not found"
        });
      case "forbidden":
        return res.status(403).json({
          success: false,
          message: "Forbidden: this booking belongs to another user"
        });
      case "already_cancelled":
        return res.status(409).json({
          success: false,
          message: "Booking is already cancelled"
        });
      case "event_passed":
        return res.status(400).json({
          success: false,
          message: "Event has already passed and cannot be cancelled"
        });
      case "ok":
        return res.status(200).json({
          success: true,
          message: "Booking cancelled successfully",
          data: result.booking
        });
    }
  } catch (error) {
    console.error("BOOKING ERROR:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error"
    });
  }
};
var bookingController = {
  bookEventTickets,
  getUserBookings,
  cancelBooking
};

// src/modules/booking/booking.route.ts
var router4 = Router4();
router4.post("/", authenticate, bookingController.bookEventTickets);
router4.get("/", authenticate, bookingController.getUserBookings);
router4.patch("/:id/cancel", authenticate, bookingController.cancelBooking);
var bookingRoutes = router4;

// src/app.ts
var app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "This is root route", author: "PH" });
});
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);
var app_default = app;

// src/server.ts
var port = process.env.PORT ? Number(process.env.PORT) : 5e3;
var startServer = async () => {
  await initDB();
  app_default.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
  });
};
startServer();
//# sourceMappingURL=server.js.map