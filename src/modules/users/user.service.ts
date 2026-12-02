import { pool } from "../../db";
import { hashPassword } from "../auth/auth.service";
import type { IPublicUser, IUpdateUserPayload, IUser } from "./user.interface";

const PUBLIC_USER_COLUMNS = "id, name, email, role, created_at, updated_at";

const createUserIntoDB = async (payload: IUser): Promise<IPublicUser> => {
  const { name, email, password, role } = payload;
  const hashedPassword = await hashPassword(password);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING ${PUBLIC_USER_COLUMNS}`,
    [name.trim(), email.trim().toLowerCase(), hashedPassword, role],
  );

  return result.rows[0] as IPublicUser;
};

const getAllUsersFromDB = async () => {
  const result = await pool.query(
    `SELECT ${PUBLIC_USER_COLUMNS}
       FROM users
       ORDER BY id ASC`,
  );
  return result;
};

const getSingleUserFromDB = async (id: number) => {
  const result = await pool.query(
    `SELECT ${PUBLIC_USER_COLUMNS}
       FROM users
       WHERE id = $1`,
    [id],
  );
  return result;
};

const updateUserInDB = async (payload: IUpdateUserPayload, id: number) => {
  const hashedPassword =
    payload.password !== undefined
      ? await hashPassword(payload.password)
      : undefined;

  const changes: Array<[string, unknown]> = [
    ["name", payload.name],
    ["email", payload.email],
    ["password", hashedPassword],
    ["role", payload.role],
  ];

  const assignments: string[] = [];
  const values: unknown[] = [];

  for (const [column, value] of changes) {
    if (value === undefined) continue;
    values.push(value);
    assignments.push(`${column} = $${values.length}`);
  }

  values.push(id);

  const result = await pool.query(
    `UPDATE users
        SET ${assignments.join(", ")}, updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING ${PUBLIC_USER_COLUMNS}`,
    values,
  );

  return result;
};

export const userService = {
  createUserIntoDB,
  getAllUsersFromDB,
  getSingleUserFromDB,
  updateUserInDB,
};
