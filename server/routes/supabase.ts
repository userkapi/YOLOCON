import { Router, Request, Response } from "express";

const SUPABASE_URL = "https://ymggggposifopmoynyxx.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InltZ2dnZ3Bvc2lmb3Btb3lueXh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQwOTUzNDAsImV4cCI6MjA3OTY3MTM0MH0.lSWddrb9A6Z0MIvbXhkwZuU6de0f5sZYZB_USD-eCgs";

const router = Router();

// Generic proxy for Supabase REST API
router.get("/:table", async (req: Request, res: Response) => {
  try {
    const { table } = req.params;
    const queryString = Object.keys(req.query)
      .map((key) => `${key}=${encodeURIComponent(String(req.query[key]))}`)
      .join("&");

    const url = `${SUPABASE_URL}/rest/v1/${table}${queryString ? "?" + queryString : ""}`;

    console.log(`[Supabase Proxy] GET ${table} - Full URL: ${url}`);

    const response = await fetch(url, {
      method: "GET",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `[Supabase Proxy] HTTP ${response.status} error for ${table}:`,
        errorText
      );
      return res.status(response.status).json({
        error: `Supabase API error: ${errorText}`,
      });
    }

    const data = await response.json();
    console.log(`[Supabase Proxy] Success: Got ${Array.isArray(data) ? data.length : 'object'} items from ${table}`);
    res.json(data);
  } catch (error) {
    console.error("[Supabase Proxy] Fetch error:", error);
    res.status(500).json({
      error: "Failed to fetch from Supabase",
    });
  }
});

// POST - Create
router.post("/:table", async (req: Request, res: Response) => {
  try {
    const { table } = req.params;
    const url = `${SUPABASE_URL}/rest/v1/${table}`;

    const response = await fetch(url, {
      method: "POST",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(req.body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `Supabase POST error (${response.status}):`,
        errorText
      );
      return res.status(response.status).json({
        error: `Supabase API error: ${errorText}`,
      });
    }

    const data = await response.json();
    res.status(201).json(data);
  } catch (error) {
    console.error("Supabase POST proxy error:", error);
    res.status(500).json({
      error: "Failed to create in Supabase",
    });
  }
});

// PATCH - Update
router.patch("/:table", async (req: Request, res: Response) => {
  try {
    const { table } = req.params;
    const queryString = Object.keys(req.query)
      .map((key) => `${key}=${encodeURIComponent(String(req.query[key]))}`)
      .join("&");

    const url = `${SUPABASE_URL}/rest/v1/${table}${queryString ? "?" + queryString : ""}`;

    const response = await fetch(url, {
      method: "PATCH",
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify(req.body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(
        `Supabase PATCH error (${response.status}):`,
        errorText
      );
      return res.status(response.status).json({
        error: `Supabase API error: ${errorText}`,
      });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Supabase PATCH proxy error:", error);
    res.status(500).json({
      error: "Failed to update in Supabase",
    });
  }
});

export default router;
