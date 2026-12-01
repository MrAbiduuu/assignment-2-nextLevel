import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import "dotenv/config";
import { userRoutes } from "./modules/users/user.route";

export const app: Application = express();

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

// connection with the server

const port = 5000;

app.get("/", (req: Request, res: Response) => {
  res
    .status(200)
    .json({ success: true, message: "This is root route", author: "PH" });
});

app.use("/api/v1/users", userRoutes);

export default app;
