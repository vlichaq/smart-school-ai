// =====================================
// SMART SCHOOL AI — SERVER 1.0
// OpenRouter FREE AI
// =====================================

const http = require("http");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = process.env.OPENROUTER_MODEL || "openrouter/free";

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  res.setHeader("Content-Type", "application/json; charset=utf-8");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.method === "GET" && req.url === "/") {
    res.writeHead(200);
    return res.end(JSON.stringify({
      status: "online",
      name: "SMART SCHOOL AI",
      version: "1.0"
    }));
  }

  if (req.method !== "POST" || req.url !== "/api/chat") {
    res.writeHead(404);
    return res.end(JSON.stringify({
      error: "Not found"
    }));
  }

  if (!API_KEY) {
    res.writeHead(500);
    return res.end(JSON.stringify({
      error: "OPENROUTER_API_KEY is not configured"
    }));
  }

  try {
    let body = "";

    for await (const chunk of req) {
      body += chunk;

      if (body.length > 100000) {
        res.writeHead(413);
        return res.end(JSON.stringify({
          error: "Message too large"
        }));
      }
    }

    const data = JSON.parse(body);
    const messages = data.messages;

    if (!Array.isArray(messages) || messages.length === 0) {
      res.writeHead(400);
      return res.end(JSON.stringify({
        error: "Send messages as an array"
      }));
    }

    const safeMessages = messages
      .filter(m =>
        m &&
        ["user", "assistant"].includes(m.role) &&
        typeof m.content === "string"
      )
      .slice(-20);

    if (safeMessages.length === 0) {
      res.writeHead(400);
      return res.end(JSON.stringify({
        error: "No valid messages"
      }));
    }

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
          "X-Title": "SMART SCHOOL AI"
        },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            {
              role: "system",
              content:
                "Ты — SMART SCHOOL AI, дружелюбный школьный помощник. " +
                "Помогай ученику с математикой, русским, английским " +
                "и другими школьными предметами. " +
                "Объясняй понятно и пошагово. " +
                "Помогай выполнять домашние задания. " +
                "Не выдумывай факты. Отвечай на русском языке."
            },
            ...safeMessages
          ],
          temperature: 0.7,
          max_tokens: 700
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      console.error("OpenRouter error:", result);

      res.writeHead(response.status);
      return res.end(JSON.stringify({
        error: result.error?.message || "AI request failed"
      }));
    }

    const answer = result.choices?.[0]?.message?.content;

    res.writeHead(200);
    res.end(JSON.stringify({
      answer: answer || "Не удалось получить ответ."
    }));

  } catch (error) {
    console.error("Server error:", error);

    res.writeHead(500);
    res.end(JSON.stringify({
      error: "Server error"
    }));
  }
});

server.listen(PORT, () => {
  console.log(`SMART SCHOOL AI running on port ${PORT}`);
});
