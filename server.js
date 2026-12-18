
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

const API_KEY = process.env.OPENROUTER_API_KEY;
const API_URL = "https://openrouter.ai/api/v1/chat/completions";

app.get("/", (req, res) => {
  res.send("HN AI Backend is running!");
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "HN AI" });
});

// CHAT API
app.post("/api/chat", async (req, res) => {
  try {
    if (!API_KEY) {
      return res.status(500).json({
        error: "OPENROUTER_API_KEY Render-də təyin edilməyib."
      });
    }

    const { message, mode, history } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Mesaj boş ola bilməz."
      });
    }

    const thinking = mode === "think" || mode === "thinking";

    const previous = Array.isArray(history)
      ? history.slice(-12).filter(item =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
        )
      : [];

    const messages = [
      {
        role: "system",
        content: thinking
          ? "Sən HN AI adlı dəqiq və ağıllı köməkçisən. Sualları diqqətlə təhlil et, hesablamaları yoxla və cavabı əsaslandırılmış, aydın şəkildə ver. Gizli düşüncə prosesini açıqlama."
          : "Sən HN AI adlı sürətli, faydalı və mehriban köməkçisən. İstifadəçinin dilində qısa və dəqiq cavab ver."
      },
      ...previous,
      {
        role: "user",
        content: message.slice(0, 8000)
      }
    ];

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
        "X-Title": "HN AI"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages,
        temperature: thinking ? 0.4 : 0.7
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenRouter error:", data);

      return res.status(response.status).json({
        error: data.error?.message || "AI cavab verə bilmədi."
      });
    }

    const answer = data.choices?.[0]?.message?.content;

    if (!answer) {
      return res.status(502).json({
        error: "AI boş cavab qaytardı. Yenidən yoxla."
      });
    }

    res.json({ answer });

  } catch (error) {
    console.error("HN AI error:", error);

    res.status(500).json({
      error: "Server xətası: " + error.message
    });
  }
});

// IMAGE API — hələlik deaktivdir
app.post("/api/image", (req, res) => {
  res.status(503).json({
    error: "Şəkil yaratma üçün ayrıca şəkil modeli qoşulmalıdır. Bu funksiya hələ aktiv deyil."
  });
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("HN AI Backend started on port " + PORT);
});
