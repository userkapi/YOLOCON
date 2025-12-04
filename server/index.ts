import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import paymentRoutes from "./routes/payments";
import emailRoutes from "./routes/email";
import supabaseRoutes from "./routes/supabase";
import adminRoutes from "./routes/admin";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  // Admin routes
  app.use("/api/admin", adminRoutes);

  // Supabase proxy routes
  app.use("/api/db", supabaseRoutes);

  // Payment routes
  app.use("/api/payments", paymentRoutes);

  // Email notification routes
  app.use("/api/email", emailRoutes);

  return app;
}
