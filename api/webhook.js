// api/webhook.js
const fetch = require("node-fetch"); // pastikan node-fetch@2 ada di dependencies

module.exports = async (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
  const PHONE_NUMBER_ID = process.env.PHONE_NUMBER_ID;
  const ACCESS_TOKEN = process.env.ACCESS_TOKEN;

  // GET -> Verifikasi webhook dari Meta
  if (req.method === "GET") {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode && token === VERIFY_TOKEN) {
      return res.status(200).send(challenge);
    } else {
      return res.status(403).send("Forbidden");
    }
  }

  // POST -> Event dari WhatsApp (pesan masuk dll)
  if (req.method === "POST") {
    try {
      const data = req.body;
      console.log("Webhook POST body:", JSON.stringify(data, null, 2));

      // cek apakah ada pesan masuk
      const messages = data.entry?.[0]?.changes?.[0]?.value?.messages;
      if (messages && messages.length > 0) {
        const message = messages[0];
        const from = message.from;
        const text = message.text?.body || "";

        // balas simple (async, jangan tunggu lama)
        const url = `https://graph.facebook.com/v20.0/${PHONE_NUMBER_ID}/messages`;
        await fetch(url, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${ACCESS_TOKEN}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: from,
            type: "text",
            text: { body: `Bot menerima: ${text}` }
          })
        }).catch(err => console.error("Error sending message:", err));
      }

      return res.status(200).send("EVENT_RECEIVED");
    } catch (err) {
      console.error("Webhook POST error:", err);
      return res.status(500).send("Server Error");
    }
  }

  // method lain tidak diizinkan
  res.setHeader("Allow", "GET,POST");
  return res.status(405).send("Method Not Allowed");
};
