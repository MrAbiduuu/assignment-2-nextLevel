import bcrypt from "bcrypt";
import { pool } from "../../db";
import type {
  ILoginResult,
  ILoginPayload,
  IPublicUser,
  ISignupPayload,
  IUser,
} from "./auth.interface";
import { signToken, toPublicUser } from "./auth.utils";

const SALT_ROUNDS = 10;

export const hashPassword = (password: string): Promise<string> =>
  bcrypt.hash(password, SALT_ROUNDS);

export const comparePassword = (
  plainPassword: string,
  storedPassword: string,
): Promise<boolean> => bcrypt.compare(plainPassword, storedPassword);

const signupUserIntoDB = async (payload: ISignupPayload): Promise<IPublicUser> => {
  const { name, email, password, role = "attendee" } = payload;

  const hashedPassword = await hashPassword(password);

  const result = await pool.query(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name.trim(), email.trim().toLowerCase(), hashedPassword, role],
  );

  return result.rows[0] as IPublicUser;
};

const findUserByEmail = async (email: string): Promise<IUser | null> => {
  const result = await pool.query(`SELECT * FROM users WHERE email = $1`, [
    email.trim().toLowerCase(),
  ]);

  return (result.rows[0] as IUser | undefined) ?? null;
};

const loginUserFromDB = async (
  payload: ILoginPayload,
): Promise<ILoginResult | null> => {
  const user = await findUserByEmail(payload.email);
  if (!user) return null;

  const isPasswordValid = await comparePassword(payload.password, user.password);
  if (!isPasswordValid) return null;

  const token = signToken({ id: user.id, role: user.role });

  const { id, name, email, role } = toPublicUser(user);
  return { token, user: { id, name, email, role } };
};

export const authService = {
  signupUserIntoDB,
  loginUserFromDB,
};
