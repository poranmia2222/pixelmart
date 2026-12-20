import express, { type Request, type Response } from "express";
import cors from "cors";

import router from "./routes/index.js";
import globalErrorHandler from "./middlewares/globalErrorHandler.js";
import notFound from "./middlewares/notFound.js";

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1", router);

app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "PixelMart API is running",
  });
});

app.use(notFound);
app.use(globalErrorHandler);

export default app;