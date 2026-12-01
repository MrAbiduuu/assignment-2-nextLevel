import express, { type Request, type Response } from "express";
import { Pool } from "pg";
import "dotenv/config";

const app = express();

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

// connection with the server
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false,
  },
});

const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password TEXT NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'attendee'
          CHECK (role IN ('attendee', 'organizer')),
        created_at TIMESTAMP DEFAULT NOW(),
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    console.log("Database connected successfully");
  } catch (error) {
    console.log(error);
  }
};

initDB();

const port = 5000;

app.get("/", (req: Request, res: Response) => {
  res
    .status(200)
    .json({ success: true, message: "This is root route", author: "PH" });
});

app.post("/api/v1/users", async (req: Request, res: Response) => {
  const { name, email, password, role } = req.body;
  const body = req.body;
  const result = await pool.query(
    "INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING *",
    [name, email, password, role],
  );
  res.status(200).json({
    success: true,
    message: "User created successfully",
    data: {
      name,
      email,
      role,
    },
  });
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
