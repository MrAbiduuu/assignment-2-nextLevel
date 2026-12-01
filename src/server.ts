import "dotenv/config";
import app from "./app";
import { initDB } from "./db";

const port = process.env.PORT ? Number(process.env.PORT) : 5000;

const startServer = async () => {
  await initDB();
  app.listen(port, () => {
    console.log(`Example app listening on port ${port}`);
  });
};

startServer();
