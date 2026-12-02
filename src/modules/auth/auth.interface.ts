export type UserRole = "attendee" | "organizer";

export interface IUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
}

export type IPublicUser = Omit<IUser, "password">;

export interface ISignupPayload {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface ILoginPayload {
  email: string;
  password: string;
}

export interface IJwtPayload {
  id: number;
  role: UserRole;
}

export interface IValidationError {
  field: string;
  message: string;
}

export interface ILoginResult {
  token: string;
  user: Pick<IPublicUser, "id" | "name" | "email" | "role">;
}
