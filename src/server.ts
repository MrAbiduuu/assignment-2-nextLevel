import "dotenv/config";
import app from "./app.js";

const port = process.env.PORT ? Number(process.env.PORT) : 5000;

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
