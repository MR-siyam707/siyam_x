const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const BASE_URL = "https://honeysee-api.vqx.workers.dev";

// 🔐 SAFE WRAPPER (prevents clearLine / stderr crash issues)
function safeRun(fn) {
  try {
    return fn();
  } catch (e) {
    return null;
  }
}

module.exports = {
  config: {
    name: "song",
    version: "9.3.0",
    author: "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    description: "Stable YouTube music downloader",
    prefix: true,
    category: "media",
    usages: "song <name/link>",
    cooldowns: 5
  },

  onStart: async function ({ api, event, args }) {
    const { threadID, messageID } = event;

    if (!args.length) {
      return api.sendMessage(
        "⚠️ গান নাম বা YouTube link দিন",
        threadID,
        messageID
      );
    }

    let query = args.join(" ");
    let videoID = "";

    try {
      
      if (query.includes("youtu")) {
        const match = query.match(/(?:v=|\/)([a-zA-Z0-9_-]{11})/);
        if (match && match[1]) {
          videoID = match[1];
        }
      }

      
      if (!videoID) {
        const searchRes = await axios.get(`https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`, {
          headers: { "User-Agent": "Mozilla/5.0" }
        });
        
        const matches = [...searchRes.data.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
        const videoIDs = [...new Set(matches.map(m => m[1]))];

        if (!videoIDs.length) {
          return api.sendMessage(
            "❌ গান পাওয়া যায়নি",
            threadID,
            messageID
          );
        }
        videoID = videoIDs[0];
      }

      api.setMessageReaction("⏳", messageID, () => {}, true);

      const loading = await api.sendMessage(
        "🎧 Downloading...",
        threadID
      );

      const cacheDir = path.join(__dirname, "cache");
      if (!fs.existsSync(cacheDir)) {
        fs.mkdirSync(cacheDir, { recursive: true });
      }

      const filePath = path.join(
        cacheDir,
        `song_${Date.now()}.m4a`
      );

      
      const downloadUrl = `${BASE_URL}/down?url=${videoID}&format=m4a`;

      const response = await axios({
        url: downloadUrl,
        method: "GET",
        responseType: "stream",
        timeout: 45000
      });

      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      writer.on("finish", async () => {
        api.unsendMessage(loading.messageID);
        api.setMessageReaction("✅", messageID, () => {}, true);

        const ytLink = `https://www.youtube.com/watch?v=${videoID}`;
        const title = query;

        // 🎧 send song
        return api.sendMessage(
          {
            body:
`🎵 SONG DOWNLOADED

📌 Title: ${title}
🔗 Link: ${ytLink}
👑 𝗢𝗪𝗡𝗘𝗥 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑`,

            attachment: fs.createReadStream(filePath)
          },
          threadID,
          () => {
            safeRun(() => {
              if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
            });
          },
          messageID
        );
      });

      writer.on("error", () => {
        api.unsendMessage(loading.messageID);
        api.setMessageReaction("❌", messageID, () => {}, true);
        return api.sendMessage("❌ গান ডাউনলোড ব্যর্থ হয়েছে", threadID, messageID);
      });

    } catch (err) {
      console.log("Song Error:", err);

      api.setMessageReaction("❌", messageID, () => {}, true);

      return api.sendMessage(
        "❌সমস্যা হয়েছে 🚨বস সিয়াম এর ইনবক্সে নক দাও🌚\nt.me/ri_siyam",
        threadID,
        messageID
      );
    }
  },

  run: async function (data) {
    return module.exports.onStart(data);
  }
};
          
