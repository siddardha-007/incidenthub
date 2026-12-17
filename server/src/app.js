import express from "express";
import helmet from "helmet";
import cors from "cors";
import { config } from "./config/env.js";
import routes from "./routes/index.js";
import { notFound } from "./middleware/notFound.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();

app.use(helmet());
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json({ limit: "10kb" }));

app.use("/api", routes);

// Order matters: 404 after all routes, error handler last.
app.use(notFound);
app.use(errorHandler);

export default app;
