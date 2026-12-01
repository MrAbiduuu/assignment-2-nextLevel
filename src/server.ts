import express, { type Request, type Response } from "express";
import { Pool } from "pg";

const app = express();

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

const port = 5000;

app.get("/", (req: Request, res: Response) => {
  res
    .status(200)
    .json({ success: true, message: "This is root route", author: "PH" });
});

app.post("/", async (req: Request, res: Response) => {
  const body = req.body;
  res.status(200).json({
    success: true,
    message: "This is test api",
    data: body,
  });
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
