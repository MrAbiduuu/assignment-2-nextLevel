import { pool } from "../../db";
import type { Iuser } from "./user.interface";

const createUserIntoDB = async (payload: Iuser) => {
  const { name, email, password, role } = payload;
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, $4) RETURNING *`,
    [name, email, password, role],
  );
  return result;
};

const getAllUsersFromDB = async () => {
  const result = await pool.query(
    `SELECT id, name, email, role, created_at, updated_at
       FROM users
       ORDER BY id ASC`,
  );
  return result;
};

const getSingleUserFromDB = async (id: number) => {
  const result = await pool.query(
    `SELECT id, name, email, role, created_at, updated_at
       FROM users
       WHERE id = $1`,
    [id],
  );
  return result;
};

const updateUserInDB = async (payload: Partial<Iuser>, id: number) => {
  const { name, email, password } = payload;
  const result = await pool.query(
    `UPDATE users
       SET name = COALESCE($1, name),
           email = COALESCE($2, email),
           password = COALESCE($3, password),
           updated_at = NOW()
       WHERE id = $4
       RETURNING id, name, email, role, created_at, updated_at`,
    [name, email, password, id],
  );
  return result;
};

export const userService = {
  createUserIntoDB,
  getAllUsersFromDB,
  getSingleUserFromDB,
  updateUserInDB,
};
