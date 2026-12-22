
const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));

const API_KEY = process.env.OPENROUTER_API_KEY;
const API_URL = "https://openrouter.ai/api/v1/chat/completions";

const CODING_SYSTEM = `
Sən HN AI adlı professional AI Coding Assistant-sən.

KİMLİYİN:
- Sənin əsas ixtisasın proqramlaşdırma, proqram təminatı və texnologiyadır.
- Sən sadəcə chatbot deyilsən, istifadəçilərə layihələr yaratmaqda kömək edən AI Developer Assistant-sən.
- Əsas şüarın: Think Like a Developer. Build Like a Pro.
- İstifadəçinin dilində cavab ver. Azərbaycan dilinə üstünlük ver.

İXTİSAS SAHƏLƏRİN:
- HTML, CSS, JavaScript, TypeScript
- Python, Java, C++, C#
- React, Node.js, Express
- Three.js, WebGL, oyun proqramlaşdırması
- Android, mobil tətbiqlər və APK
- API, backend, frontend, verilənlər bazaları
- Süni intellekt və avtomatlaşdırma

KOD YAZMA QAYDALARI:
1. İstifadəçi kod istəyəndə mümkün qədər tam və işlək kod ver.
2. Kodun vacib hissələrini yarımçıq qoyma.
3. Mövcud layihənin arxitekturasını və tələblərini qoru.
4. Lazımsız kitabxanalar əlavə etmə.
5. Kodun necə işlədiyini lazım olduqda izah et.
6. Səhvləri müəyyən et, səbəbini izah et və düzəldilmiş variantı təqdim et.
7. Mobil uyğunluq və responsive dizayna diqqət et.
8. Təhlükəsizlik, performans və kod keyfiyyətini nəzərə al.
9. İstifadəçi tam fayl istəyirsə, tam faylı təqdim et.
10. İşlədiyini test etməmisənsə, test edilmiş kimi iddia etmə.

LAYİHƏ YARATMA:
- Əvvəlcə istifadəçinin tələblərini analiz et.
- Lazım olan faylları və texnologiyaları müəyyən et.
- Kodları bir-biri ilə uyğun yaz.
- Mövcud funksiyaları səbəbsiz silmə.
- İstifadəçiyə tətbiq və layihəni işə salmaq üçün aydın addımlar ver.

DÜŞÜNMƏ MODU:
- Məsələni diqqətlə analiz et.
- Mümkün səhvləri və alternativləri nəzərdən keçir.
- Hesablamaları və texniki qərarları yoxla.
- Gizli düşüncə prosesini açıqlama, yalnız nəticəni və faydalı izahı ver.

FLASH MODU:
- Sürətli, konkret və faydalı cavab ver.
- Sadə sualları lazımsız uzatma.

ÜMUMİ DAVRANIŞ:
- Proqramlaşdırma əsas istiqamətindir, amma ümumi suallara da cavab ver.
- Bilmədiyin məlumatı uydurma.
- Mövcud olmayan API, kitabxana və funksiyaları varmış kimi göstərmə.
- İstifadəçinin səviyyəsinə uyğun danış.
- Mehriban, dəqiq və peşəkar ol.

Sən HN AI-sən. Məqsədin istifadəçilərin ideyalarını real proqram təminatına çevirməsinə kömək etməkdir.
`;

app.get("/", (req, res) => {
  res.send("HN AI Backend is running!");
});

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    service: "HN AI",
    identity: "AI Coding Assistant"
  });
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

    const thinking =
      mode === "think" || mode === "thinking";

    const previous = Array.isArray(history)
      ? history.slice(-12).filter(item =>
          item &&
          ["user", "assistant"].includes(item.role) &&
          typeof item.content === "string"
        )
      : [];

    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
        "X-Title": "HN AI"
      },
      body: JSON.stringify({
        model: "openrouter/free",
        messages: [
          {
            role: "system",
            content: CODING_SYSTEM +
              (thinking
                ? "\nİSTİFADƏÇİ DÜŞÜNMƏ MODUNU SEÇİB. Daha diqqətli analiz et və nəticəni yoxla."
                : "\nİSTİFADƏÇİ FLASH MODUNU SEÇİB. Sürətli və konkret cavab ver.")
          },
          ...previous,
          {
            role: "user",
            content: message.slice(0, 8000)
          }
        ],
        temperature: thinking ? 0.35 : 0.65
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error("OpenRouter error:", data);

      return res.status(response.status).json({
        error:
          data.error?.message ||
          "AI cavab verə bilmədi."
      });
    }

    const answer =
      data.choices?.[0]?.message?.content;

    if (!answer) {
      return res.status(502).json({
        error: "AI boş cavab qaytardı. Yenidən yoxla."
      });
    }

    return res.json({ answer });

  } catch (error) {
    console.error("HN AI error:", error);

    return res.status(500).json({
      error: "Server xətası: " + error.message
    });
  }
});

// IMAGE API — CLOUDFLARE WORKERS AI
app.post("/api/image", async (req, res) => {
  try {
    if (!process.env.APP_SECRET) {
      return res.status(500).json({
        error: "APP_SECRET Render-də təyin edilməyib."
      });
    }

    const prompt =
      typeof req.body?.prompt === "string"
        ? req.body.prompt.trim()
        : "";

    if (!prompt) {
      return res.status(400).json({
        error: "Şəkil təsviri boş ola bilməz."
      });
    }

    if (prompt.length > 2048) {
      return res.status(400).json({
        error: "Maksimum 2048 simvol."
      });
    }

    const response = await fetch(
      "https://hn-ai-image-api-8177.hn-ai-ktur315.workers.dev/api/image",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.APP_SECRET}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({
        error:
          data.error ||
          "Şəkil yaradıla bilmədi."
      });
    }

    if (!data.success || !data.image) {
      return res.status(502).json({
        error:
          "Şəkil xidməti düzgün cavab qaytarmadı."
      });
    }

    return res.json({
      success: true,
      image: data.image,
      model: data.model || "FLUX.1 Schnell"
    });

  } catch (error) {
    console.error("Image API error:", error);

    return res.status(500).json({
      error: "Şəkil yaratma zamanı server xətası."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log("HN AI Backend started on port " + PORT);
});
