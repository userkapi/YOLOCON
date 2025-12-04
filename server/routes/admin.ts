import { Router, Request, Response } from "express";

const SUPABASE_URL = "https://ymggggposifopmoynyxx.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InltZ2dnZ3Bvc2lmb3Btb3lueXh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQwOTUzNDAsImV4cCI6MjA3OTY3MTM0MH0.lSWddrb9A6Z0MIvbXhkwZuU6de0f5sZYZB_USD-eCgs";

const router = Router();

// Simple hash function for password verification
// In production, use bcrypt or argon2
function hashPassword(password: string): string {
  const crypto = require("crypto");
  return crypto
    .createHash("sha256")
    .update(password)
    .digest("hex");
}

// POST /api/admin/login
router.post("/login", async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: "Email and password are required",
      });
    }

    // Fetch admin from Supabase by email
    const fetchUrl = `${SUPABASE_URL}/rest/v1/admins?email=eq.${encodeURIComponent(email)}`;
    const fetchResponse = await fetch(fetchUrl, {
      method: "GET",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
    });

    if (!fetchResponse.ok) {
      console.error("Supabase error:", await fetchResponse.text());
      return res.status(401).json({
        success: false,
        error: "Admin not found",
      });
    }

    const admins = await fetchResponse.json();

    if (!admins || admins.length === 0) {
      return res.status(401).json({
        success: false,
        error: "Invalid credentials",
      });
    }

    const admin = admins[0];

    // Check if admin is active
    if (admin.estado !== "activo") {
      return res.status(401).json({
        success: false,
        error: "Admin account is inactive",
      });
    }

    // Verify password by hashing the provided password and comparing with stored hash
    const passwordHash = hashPassword(password);

    if (passwordHash !== admin.password_hash) {
      console.log(`[Auth] Failed login attempt for ${email}`);
      return res.status(401).json({
        success: false,
        error: "Invalid credentials",
      });
    }

    // Return admin data (without password)
    const { password_hash, ...adminData } = admin;

    console.log(`[Auth] Successful login for ${email}`);

    return res.json({
      success: true,
      admin: adminData,
    });
  } catch (error) {
    console.error("Admin login error:", error);
    res.status(500).json({
      success: false,
      error: "Login failed",
    });
  }
});

export default router;
