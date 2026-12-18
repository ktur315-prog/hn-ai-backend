
const express = require("express");
const OpenAI = require("openai");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Backend yoxlama
app.get("/", (req, res) => {
  res.send("HN AI Backend is running!");
});

app.get("/health", (req, res) => {
  res.json({
    ok: true,
    service: "HN AI Backend"
  });
});

// CHAT API
app.post("/api/chat", async (req, res) => {
  try {
    const { message, mode, history } = req.body || {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        error: "Mesaj boş ola bilməz."
      });
    }

    const previous = Array.isArray(history)
      ? history.slice(-12).filter(item =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
        )
      : [];

    const input = [
      ...previous.map(item => ({
        role: item.role,
        content: item.content.slice(0, 8000)
      })),
      {
        role: "user",
        content: message.trim().slice(0, 8000)
      }
    ];

    // Hər iki rejim adını qəbul edir
    const thinking =
      mode === "think" || mode === "thinking";

    const response = await openai.responses.create({
      model: thinking ? "gpt-6.3-astra" : "gpt-6-luna",

      input,

      instructions:
        "Sən HN AI adlı faydalı, dəqiq və mehriban süni intellektsən. İstifadəçinin dilində cavab ver. Kod yazanda dili göstərilən Markdown code block istifadə et.",

      ...(thinking
        ? {
            reasoning: {
              effort: "high"
            }
          }
        : {})
    });

    const answer = response.output_text || "";

    if (!answer) {
      return res.status(502).json({
        error: "Model boş cavab qaytardı."
      });
    }

    res.json({ answer });

  } catch (error) {
    console.error("HN AI Chat Error:", error);

    res.status(500).json({
      error: error.message || "AI cavab verə bilmədi."
    });
  }
});

// AI IMAGE GENERATION API
app.post("/api/image", async (req, res) => {
  try {
    const { prompt } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        error: "Şəkil təsviri boş ola bilməz."
      });
    }

    if (prompt.length > 4000) {
      return res.status(400).json({
        error: "Təsvir maksimum 4000 simvol ola bilər."
      });
    }

    const result = await openai.images.generate({
      model: "gpt-image-2",
      prompt: prompt.trim(),
      size: "1024x1024",
      quality: "high"
    });

    const image = result.data?.[0]?.b64_json;

    if (!image) {
      return res.status(502).json({
        error: "Şəkil nəticəsi alınmadı."
      });
    }

    res.json({
      image: "data:image/png;base64," + image
    });

  } catch (error) {
    console.error("HN AI Image Error:", error);

    res.status(500).json({
      error: error.message || "Şəkil yaratmaq mümkün olmadı."
    });
  }
});

// SERVER START
const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("HN AI Backend started on port " + PORT);
});
