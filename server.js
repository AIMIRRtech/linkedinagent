const path = require("path");
const express = require("express");
const OpenAI = require("openai");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3000;
const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
const imageModel = process.env.OPENAI_IMAGE_MODEL || "gpt-image-1";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.post("/api/preview", async (req, res) => {
  const { topic, audience, goal, tone, cta } = req.body || {};

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({ error: "Missing OPENAI_API_KEY in environment." });
  }

  if (!topic || !topic.trim()) {
    return res.status(400).json({ error: "Please provide a topic or core input." });
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const systemPrompt = [
    "You are an expert B2B LinkedIn content strategist.",
    "Write high-engagement, revenue-oriented LinkedIn post previews.",
    "Output plain text only with clear section headers and short paragraphs.",
    "Make the post specific, practical, and engaging without hype.",
  ].join(" ");

  const userPrompt = [
    `Topic/Input: ${topic}`,
    `Target audience: ${audience || "B2B decision makers"}`,
    `Business goal: ${goal || "drive engagement and qualified conversations"}`,
    `Tone: ${tone || "professional and insightful"}`,
    `Call to action: ${cta || "Invite thoughtful comments"}`,
    "",
    "Generate:",
    "1) A headline hook (1 line)",
    "2) A full LinkedIn post preview (6-10 short paragraphs)",
    "3) 3 alternate opening hooks",
    "4) 5 hashtag suggestions",
    "5) A short engagement rationale (why this should perform)",
  ].join("\n");

  try {
    const completion = await client.chat.completions.create({
      model,
      temperature: 0.8,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    });

    const preview = completion.choices?.[0]?.message?.content?.trim();

    if (!preview) {
      return res.status(502).json({ error: "No content returned by model." });
    }

    const imagePrompt = [
      "Create a professional, modern LinkedIn post cover image.",
      "Style: clean, high-contrast, business-oriented, visually engaging.",
      "No logos, no watermarks, no text overlays.",
      `Topic: ${topic}`,
      `Audience: ${audience || "B2B decision makers"}`,
      `Goal: ${goal || "drive engagement and qualified conversations"}`,
      `Tone: ${tone || "professional and insightful"}`,
    ].join(" ");

    let imageUrl = null;
    let imageError = null;

    try {
      const imageResponse = await client.images.generate({
        model: imageModel,
        prompt: imagePrompt,
        size: "1024x1024",
      });

      const image = imageResponse.data?.[0];

      if (image?.b64_json) {
        imageUrl = `data:image/png;base64,${image.b64_json}`;
      } else if (image?.url) {
        imageUrl = image.url;
      }

      if (!imageUrl) {
        imageError = "Image generation returned no image output.";
      }
    } catch (error) {
      console.error("OpenAI image generation failed:", error);
      imageError = "Image generation failed.";
    }

    return res.json({ preview, imageUrl, imageError });
  } catch (error) {
    console.error("OpenAI generation failed:", error);
    return res.status(500).json({ error: "Failed to generate preview." });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(port, () => {
  console.log(`LinkedIn preview service running at http://localhost:${port}`);
});
