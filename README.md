# 🎉 EventHive API

A scalable, modular REST API for managing community events, ticket bookings, seat inventory, and role-based event organization.

Built with **Node.js**, **TypeScript**, **Express 5**, and **PostgreSQL** using native `pg` with parameterized SQL queries.

---

## 🔗 Live Deployment

| Service | URL |
| :--- | :--- |
| **API Base URL** | [https://eventhive-api-phi.vercel.app/](https://eventhive-api-phi.vercel.app/) |
| **Root Health Check** | [https://eventhive-api-phi.vercel.app/](https://eventhive-api-phi.vercel.app/) |
| **GitHub Repository** | [https://github.com/MrAbiduuu/eventhive-api](https://github.com/MrAbiduuu/eventhive-api) |

---

## 🎤 Interview Video

> **Watch here:** [EventHive API – Technical Interview](https://drive.google.com/drive/folders/1s2sxCJul0pwFf71Ap58fF4OkTreZ13Rc)

<!-- Replace the link above with your Google Drive or YouTube (Unlisted) video URL. -->

---

## 📖 Project Overview

EventHive API powers an event and ticket booking platform. It supports two roles:

- **Attendee** — browse/search events, book tickets, view booking history, and cancel bookings.
- **Organizer** — everything an attendee can do (except booking their own events), plus create, update, and delete their own events.

Key capabilities:

- JWT-based stateless authentication
- Role-based access control (`attendee` / `organizer`)
- Automatic seat inventory management
- Atomic booking and cancellation using PostgreSQL transactions
- Case-insensitive event search by title or description
- Centralized response format and validation errors
- Automatic database schema initialization on startup

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| Runtime | Node.js (LTS) |
| Language | TypeScript (strict mode) |
| Framework | Express 5 |
| Database | PostgreSQL (`pg` / `Pool`) |
| Authentication | `jsonwebtoken` (JWT) |
| Password Hashing | `bcrypt` (10 salt rounds) |
| Build Tool | `tsup` |
| Deployment | Vercel |
| Database Hosting | Neon PostgreSQL |

---

## 📂 Project Structure

```text
src/
├── app.ts                  # Express app, middleware, and route mounting
├── server.ts               # Server bootstrap
├── config/
│   └── index.ts            # Environment configuration
├── db/
│   └── index.ts            # PostgreSQL pool and schema initialization
└── modules/
    ├── auth/               # Signup, login, JWT authentication
    ├── users/              # User management
    ├── event/              # Event CRUD and search
    └── booking/            # Ticket booking, history, cancellation
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js 22.x or newer
- npm
- A PostgreSQL database (Neon, Supabase, Aiven, or local PostgreSQL)

### 1. Clone the repository

```bash
git clone https://github.com/MrAbiduuu/eventhive-api.git
cd eventhive-api
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file from the example:

```bash
cp .env.example .env
```

Then fill in your database URL and JWT secret.

### 4. Run the development server

```bash
npm run dev
```

The API will be available at `http://localhost:5000`.

The database tables are created automatically on startup if they do not already exist.

### 5. Build and run for production

```bash
npm run build
npm start
```

---

## ⚙️ Environment Variables

| Variable | Required | Description | Example |
| :--- | :---: | :--- | :--- |
| `PORT` | No | HTTP port for the server. Defaults to `5000`. | `5000` |
| `DATABASE_URL` | Yes | PostgreSQL connection string. | `postgresql://user:password@host:5432/dbname?sslmode=require` |
| `JWT_SECRET` | Yes | Secret key used to sign and verify JWTs. | `a-long-random-secret-string` |
| `JWT_EXPIRES_IN` | No | JWT expiry duration. Defaults to `7d`. | `7d` |

### `.env.example`

```env
# Server
PORT=5000

# PostgreSQL connection string (Neon / Supabase / Aiven / local)
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require

# Authentication
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
```

> ⚠️ Never commit your real `.env` file. It is already ignored by `.gitignore`.

---

## 📡 API Reference

### Base URL

```text
Production: https://eventhive-api.vercel.app
Local:      http://localhost:5000
```

### Authentication Header

Protected endpoints accept the JWT in either format:

```http
Authorization: Bearer <JWT_TOKEN>
```

or

```http
Authorization: <JWT_TOKEN>
```

JWT payload:

```json
{
  "id": 1,
  "role": "organizer"
}
```

### Standard Success Response

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

### Standard Error Response

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [
    { "field": "tickets_booked", "message": "Must be at least 1" }
  ]
}
```

### Endpoint Summary

| # | Method | Endpoint | Access | Description |
| :-: | :--- | :--- | :--- | :--- |
| 1 | `POST` | `/api/v1/auth/signup` | Public | Register a new user |
| 2 | `POST` | `/api/v1/auth/login` | Public | Log in and receive a JWT |
| 3 | `POST` | `/api/v1/events` | Organizer | Create an event |
| 4 | `GET` | `/api/v1/events` | Public | List or search events |
| 5 | `GET` | `/api/v1/events/:id` | Public | Get a single event with organizer details |
| 6 | `PATCH` | `/api/v1/events/:id` | Organizer (owner) | Update an event |
| 7 | `DELETE` | `/api/v1/events/:id` | Organizer (owner) | Delete an event |
| 8 | `POST` | `/api/v1/bookings` | Authenticated | Book event tickets |
| 9 | `GET` | `/api/v1/bookings` | Authenticated | Get the current user's bookings |
| 10 | `PATCH` | `/api/v1/bookings/:id/cancel` | Authenticated (owner) | Cancel a booking |

---

## 🔐 Authentication Endpoints

### 1. User Registration

**`POST /api/v1/auth/signup`** · Public

`role` is optional and defaults to `attendee`. Accepted values: `attendee`, `organizer`.

**Request Body**

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

**Success Response — `201 Created`**

```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "id": 1,
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "role": "organizer",
    "created_at": "2026-11-15T09:00:00.000Z",
    "updated_at": "2026-11-15T09:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure · `409` email already registered

---

### 2. User Login

**`POST /api/v1/auth/login`** · Public

**Request Body**

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

**Success Response — `200 OK`**

```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer"
    }
  }
}
```

**Errors:** `400` validation failure · `401` invalid email or password

---

## 📅 Event Endpoints

### 3. Create Event

**`POST /api/v1/events`** · Protected · `organizer` only

**Request Body**

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

**Success Response — `201 Created`**

```json
{
  "success": true,
  "message": "Event created successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Notes**

- `organizer_id` is taken from the authenticated JWT, not from the request body.
- `available_seats` is initialized to `total_seats`.

**Errors:** `400` validation failure · `401` missing/invalid token · `403` not an organizer

---

### 4. Get All Events (with optional search)

**`GET /api/v1/events`** · Public

**Query Parameters**

| Parameter | Required | Description |
| :--- | :---: | :--- |
| `search` | No | Case-insensitive partial match on `title` or `description`. |

- Without `search`, all events are returned newest first.
- With `search`, matching events are returned newest first.
- An empty result returns `200` with `"data": []`.

**Example**

```http
GET /api/v1/events?search=TypeScript
```

**Success Response — `200 OK`**

```json
{
  "success": true,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  ]
}
```

---

### 5. Get Single Event by ID

**`GET /api/v1/events/:id`** · Public

**Success Response — `200 OK`**

```json
{
  "success": true,
  "message": "Event retrieved successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "available_seats": 50,
    "price": "1500.00",
    "organizer_id": 1,
    "organizer": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com"
    },
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T10:30:00.000Z"
  }
}
```

**Errors:** `400` invalid id · `404` event not found

---

### 6. Update Event

**`PATCH /api/v1/events/:id`** · Protected · organizer who owns the event

**Updatable fields:** `title`, `description`, `category`, `date`, `location`, `total_seats`, `price` (at least one required).

**Request Body**

```json
{
  "title": "TypeScript Masterclass",
  "total_seats": 60
}
```

**Seat adjustment rule**

- Only provided fields are updated.
- When `total_seats` changes, `available_seats` is recalculated as `new_total_seats - confirmed_tickets_sold`.
- If the new total is lower than tickets already sold, the request is rejected with `400`.
- Changing `price` affects only future bookings.

**Success Response — `200 OK`**

```json
{
  "success": true,
  "message": "Event updated successfully",
  "data": {
    "id": 1,
    "title": "TypeScript Masterclass",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 60,
    "available_seats": 60,
    "price": "1500.00",
    "organizer_id": 1,
    "created_at": "2026-11-15T10:30:00.000Z",
    "updated_at": "2026-11-15T11:00:00.000Z"
  }
}
```

**Errors:** `400` validation failure / empty body / total seats below sold · `401` · `403` not the owner · `404` event not found

---

### 7. Delete Event

**`DELETE /api/v1/events/:id`** · Protected · organizer who owns the event

An event with confirmed bookings cannot be deleted. Cancelled bookings are removed together with the event.

**Success Response — `200 OK`**

```json
{
  "success": true,
  "message": "Event deleted successfully",
  "data": null
}
```

**Errors:** `400` event has confirmed bookings · `401` · `403` not the owner · `404` event not found

---

## 🎟️ Booking Endpoints

### 8. Book Event Tickets

**`POST /api/v1/bookings`** · Protected · `attendee` or `organizer`

**Request Body**

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

**Business Rules**

1. The event must exist (`404` otherwise).
2. Organizers cannot book their own events (`403`).
3. The event date must not have passed (`400`).
4. Enough seats must be available (`400` otherwise).
5. `total_price` is calculated as `event.price × tickets_booked`.
6. `available_seats` is decremented and the booking is saved with status `confirmed` in a single transaction.

**Success Response — `201 Created`**

```json
{
  "success": true,
  "message": "Tickets booked successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "confirmed",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T11:15:00.000Z"
  }
}
```

**Errors:** `400` validation failure / insufficient seats / event already passed · `401` · `403` organizer booking own event · `404` event not found

---

### 9. Get User Bookings

**`GET /api/v1/bookings`** · Protected

Returns only the authenticated user's bookings, newest first. An empty list returns `200` with `"data": []`.

**Success Response — `200 OK`**

```json
{
  "success": true,
  "message": "Bookings retrieved successfully",
  "data": [
    {
      "id": 1,
      "event": {
        "id": 1,
        "title": "TypeScript Masterclass",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub"
      },
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z"
    }
  ]
}
```

**Errors:** `401` missing/invalid token

---

### 10. Cancel Booking

**`PATCH /api/v1/bookings/:id/cancel`** · Protected · booking owner

**Business Rules**

1. The booking must exist (`404`) and belong to the authenticated user (`403`).
2. An already cancelled booking returns `409`.
3. A booking cannot be cancelled after the event has passed (`400`).
4. On success, the booking status becomes `cancelled` and its tickets are returned to `available_seats`.

**Success Response — `200 OK`**

```json
{
  "success": true,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 1,
    "event_id": 1,
    "attendee_id": 2,
    "tickets_booked": 2,
    "total_price": "3000.00",
    "status": "cancelled",
    "created_at": "2026-11-15T11:15:00.000Z",
    "updated_at": "2026-11-15T12:00:00.000Z"
  }
}
```

**Errors:** `400` invalid id / event already passed · `401` · `403` booking belongs to another user · `404` booking not found · `409` already cancelled

---

## 📊 HTTP Status Codes

| Code | Meaning |
| :--- | :--- |
| `200 OK` | Successful `GET`, `PATCH`, or `DELETE` request |
| `201 Created` | Successful `POST` that created a resource |
| `400 Bad Request` | Validation failure, insufficient seats, passed event, invalid seat update, or deletion blocked by active bookings |
| `401 Unauthorized` | Missing, malformed, expired, or invalid JWT |
| `403 Forbidden` | Wrong role, organizer booking own event, or accessing another user's resource |
| `404 Not Found` | Event, booking, or user does not exist |
| `409 Conflict` | Duplicate email or conflicting booking state |
| `500 Internal Server Error` | Unexpected server or database failure |

---

## 🗄️ Database Schema

The schema is created automatically at startup using `CREATE TABLE IF NOT EXISTS`.

| Table | Purpose | Key Columns |
| :--- | :--- | :--- |
| `users` | Accounts and roles | `id`, `name`, `email`, `password`, `role` |
| `events` | Event details and seat inventory | `id`, `title`, `date`, `total_seats`, `available_seats`, `price`, `organizer_id` |
| `bookings` | Ticket reservations | `id`, `event_id`, `attendee_id`, `tickets_booked`, `total_price`, `status` |

Database-level constraints enforce valid roles, seat counts, prices, ticket counts, unique emails, and foreign-key relationships.

---

## 📜 Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the development server with hot reload |
| `npm run build` | Build the production bundle with `tsup` |
| `npm start` | Run the compiled server from `dist/` |
| `npm test` | Placeholder test script |

---

## 📄 License

This project is licensed under the **ISC License**.
