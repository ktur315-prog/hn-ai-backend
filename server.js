
const express = require("express");
const OpenAI = require("openai");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

app.get("/", (req, res) => {
  res.send("HN AI Backend is running!");
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, mode, history } = req.body;

    if (!message || typeof message !== "string") {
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
        content: item.content
      })),
      { role: "user", content: message.slice(0, 8000) }
    ];

    const thinking = mode === "thinking";

    const response = await openai.responses.create({
      model: thinking ? "gpt-6.3-astra" : "gpt-6-luna",
      input,
      instructions:
        "Sən HN AI adlı faydalı, dəqiq və mehriban süni intellektsən. İstifadəçinin dilində cavab ver.",
      ...(thinking
        ? { reasoning: { effort: "high" } }
        : {})
    });

    res.json({
      answer: response.output_text || "Cavab alınmadı."
    });

  } catch (error) {
    console.error("HN AI error:", error.message);

    res.status(500).json({
      error: "AI cavab verə bilmədi. Bir az sonra yenidən yoxla."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("HN AI Backend started on port " + PORT);
});
