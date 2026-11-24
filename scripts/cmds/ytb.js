const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const BASE_URL = "https://honeysee-api.vqx.workers.dev";

module.exports = {
  config: {
    name: "ytb",
    aliases: ["youtube", "yt", "ytb2"],
    version: "3.0",
    author: "Siyam Hasan",
    countDown: 5,
    role: 0,
    description: {
      bn: "ইউটিউব গান ও ভিডিও সার্চ এবং ডাউনলোড করার সিস্টেম (XZ MUSIC & VIDEO API)",
      en: "YouTube music and video search & download system"
    },
    category: "media"
  },

  langs: {
    bn: {
      error: "❌ সমস্যা: %1",
      noResult: "⭕ কোনো গান বা ভিডিও পাওয়া যায়নি!",
      downloading: "⬇️ ডাউনলোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন..."
    }
  },

  onStart: async function ({ api, args, event }) {
    const { threadID, messageID, senderID, body } = event;
    const input = args.join(" ").trim();

    if (!input) {
      return api.sendMessage(
        "👉 ব্যবহারবিধি:\n\n1️⃣ ভিডিও সার্চ করতে: ytb [গানের নাম]\n2️⃣ সরাসরি অডিও ডাউনলোড করতে: ytb2 [গানের নাম]",
        threadID,
        messageID
      );
    }

    const usedCommand = body.split(" ")[0].toLowerCase();
    const isYtb2 = usedCommand.includes("ytb2");

    try {
      api.setMessageReaction("🔎", messageID, () => {}, true);

      
      if (isYtb2) {
        const searchRes = await axios.get(`https://www.youtube.com/results?search_query=${encodeURIComponent(input)}`, {
          headers: { "User-Agent": "Mozilla/5.0" }
        });
        
        
        const matches = [...searchRes.data.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
        const videoIDs = [...new Set(matches.map(m => m[1]))];

        if (!videoIDs.length) {
          return api.sendMessage("⭕ দুঃখিত, এই নামে কোনো ভিডিও পাওয়া যায়নি!", threadID, messageID);
        }

        const videoID = videoIDs[0];
        const downMsg = await api.sendMessage("⬇️ অডিও ডাউনলোড হচ্ছে...", threadID, messageID);

        
        const downloadUrl = `${BASE_URL}/down?url=${videoID}&format=m4a`;
        const cacheDir = path.join(__dirname, "cache");
        fs.ensureDirSync(cacheDir);
        const filePath = path.join(cacheDir, `audio_${Date.now()}.m4a`);

        const response = await axios({
          url: downloadUrl,
          method: "GET",
          responseType: "stream",
          timeout: 40000
        });

        const writer = fs.createWriteStream(filePath);
        response.data.pipe(writer);

        writer.on("finish", async () => {
          await api.sendMessage(
            {
              body: `👑𝗢𝗪𝗡𝗘𝗥 🪄 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n🎵 অডিও সফলভাবে ডাউনলোড হয়েছে!`,
              attachment: fs.createReadStream(filePath)
            },
            threadID,
            () => {
              fs.unlinkSync(filePath);
              try { if (downMsg?.messageID) api.unsendMessage(downMsg.messageID); } catch {}
            },
            messageID
          );
        });

        writer.on("error", () => {
          api.sendMessage("❌ অডিও ডাউনলোড ব্যর্থ হয়েছে!", threadID, messageID);
        });

        return;
      }

      // সাধারণ ytb কমান্ডের জন্য ইউটিউব থেকে ৬টি ভিডিও খুঁজে বের করা
      const searchRes = await axios.get(`https://www.youtube.com/results?search_query=${encodeURIComponent(input)}`, {
        headers: { "User-Agent": "Mozilla/5.0" }
      });

      const matches = [...searchRes.data.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})","thumbnail":{.*?"url":"(https:\/\/[^"]+)"(?:.*?"title":\{"runs":\[\{"text":"([^"]+)"\}])?/g)];
      
      // বিকল্প রেগুলার এক্সপ্রেশন যদি টাইটেল অন্য ফরম্যাটে থাকে
      const idMatches = [...searchRes.data.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
      const titleMatches = [...searchRes.data.matchAll(/"title":\{"runs":\[\{"text":"([^"]+)"\}]\}/g)];
      
      let results = [];
      for (let i = 0; i < Math.min(6, idMatches.length); i++) {
        const id = idMatches[i][1];
        const title = titleMatches[i] ? titleMatches[i][1] : `YouTube Video ${i + 1}`;
        results.push({
          id,
          title,
          thumbnail: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
        });
      }

      if (!results.length) {
        return api.sendMessage("⭕ কোনো ফলাফল পাওয়া যায়নি!", threadID, messageID);
      }

      const cacheDir = path.join(__dirname, "cache");
      fs.ensureDirSync(cacheDir);

      let msg = "";
      let attachments = [];

      // থাম্বনেইলগুলো ডাউনলোড করা
      const thumbs = await Promise.all(
        results.map(async (r, i) => {
          try {
            const thumbPath = path.join(cacheDir, `thumb_${senderID}_${Date.now()}_${i}.jpg`);
            const res = await axios.get(r.thumbnail, { responseType: "arraybuffer", timeout: 10000 });
            fs.writeFileSync(thumbPath, Buffer.from(res.data));
            return fs.createReadStream(thumbPath);
          } catch {
            return null;
          }
        })
      );
      attachments = thumbs.filter(Boolean);

      results.forEach((r, i) => {
        msg += `${i + 1}. ${r.title}\n\n`;
      });

      return api.sendMessage(
        {
          body: `📌 নাম্বার দিয়ে রিপ্লাই করো:\n\n${msg}`,
          attachment: attachments.length ? attachments : undefined
        },
        threadID,
        (err, info) => {
          global.GoatBot.onReply.set(info.messageID, {
            commandName: this.config.name,
            author: senderID,
            results,
            menuMsgID: info.messageID
          });
        },
        messageID
      );

    } catch (e) {
      return api.sendMessage(`❌ API সমস্যা: ${e.message}`, threadID, messageID);
    }
  },

  onReply: async function ({ event, api, Reply }) {
    const { results, author, menuMsgID } = Reply;

    if (event.senderID !== author) return;

    const choice = parseInt(event.body);
    if (!choice || choice < 1 || choice > results.length) return;

    const selectedVideo = results[choice - 1];
    const videoID = selectedVideo.id;

    try {
      api.setMessageReaction("⏳", event.messageID, () => {}, true);

      // আগের মেনু মেসেজটি ডিলিট করে দেওয়া
      try {
        if (menuMsgID) api.unsendMessage(menuMsgID);
      } catch {}

      const downMsg = await api.sendMessage("⬇️ ভিডিও ডাউনলোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...", event.threadID, event.messageID);

    
      const downloadUrl = `${BASE_URL}/down?url=${videoID}&format=mp4`;
      const cacheDir = path.join(__dirname, "cache");
      fs.ensureDirSync(cacheDir);
      const filePath = path.join(cacheDir, `video_${Date.now()}.mp4`);

      const response = await axios({
        url: downloadUrl,
        method: "GET",
        responseType: "stream",
        timeout: 60000
      });

      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      writer.on("finish", async () => {
        await api.sendMessage(
          {
            body: `👑𝗢𝗪𝗡𝗘𝗥\n🪄 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n🎬 ${selectedVideo.title}`,
            attachment: fs.createReadStream(filePath)
          },
          event.threadID,
          () => {
            fs.unlinkSync(filePath);
            try { if (downMsg?.messageID) api.unsendMessage(downMsg.messageID); } catch {}
          },
          event.messageID
        );
      });

      writer.on("error", () => {
        api.sendMessage("সিয়াম ভাই ❌ ভিডিও ডাউনলোড ব্যর্থ হয়েছে!", event.threadID);
      });

    } catch (e) {
      api.sendMessage(`❌ সমস্যা: ${e.message}`, event.threadID, event.messageID);
    }
  }
};
