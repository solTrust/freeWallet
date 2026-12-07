import express from "express";
import cors from "cors";
import { config } from "./config.js";
import { auth } from "./routes/auth.js";
import { orders } from "./routes/orders.js";

const app = express();
app.use(cors({ origin: config.appUrl, credentials: true }));
app.use(express.json({ limit: "64kb" }));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", auth);
app.use("/api/orders", orders);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "internal" });
});

app.listen(config.port, () => {
  console.log(`freeWallet backend → http://localhost:${config.port}`);
});
