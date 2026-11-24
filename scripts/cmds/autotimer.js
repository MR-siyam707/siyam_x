const moment = require("moment-timezone");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const AUTHOR_LOCK = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const cacheDir = path.join(__dirname, "cache");
const statusFile = path.join(__dirname, "autotimer_status.json");


const timerData = {
  "12:00 AM": { text: "🌌 রাত ১২টা বাজে ✦ নতুন দিন শকার জন্য এখনো জেগে আছো?🤨", url: "https://files.catbox.moe/rhamfo.mp4" },
  "01:00 AM": { text: "🌙 রাত ১টা বাজে ❖ গভীর রাত এবার হাত মেরে ঘুমাও সবাই 🤫", url: "https://files.catbox.moe/fo60go.mp4" },
  "02:00 AM": { text: "🖤 রাত ২টা বাজে ✧ কার কথা ভেবে কান্না করো🥺🥀", url: "https://files.catbox.moe/wpxoiz.mp4" },
  "03:00 AM": { text: "💤 রাত ৩টা বাজে ✪ এখনো জেগেআছো? হবু বউয়ের স্বপ্ন দেখছো নাকি 😂", url: "https://files.catbox.moe/lzdjnc.mp4" },
  "04:00 AM": { text: "🕌 ভোর ৪টা বাজে ✫ তাহাজ্জুদ কিংবা ফজরের প্রস্তুতি নাও 🤲", url: "https://files.catbox.moe/h11vzu.mp4" },
  "05:00 AM": { text: "🌅 ভোর ৫টা বাজে ✬ শুভ সকাল! নতুন দিনের শুভেচ্ছা সারাদিন ভালো কাটুক☕", url: "https://files.catbox.moe/zuvn1n.mp4" },
  "06:00 AM": { text: "🌞 সকাল ৬টা বাজে ✭ ঘুম থেকে ওঠো জান দেখো কত সকাল! 🌸", url: "https://tmpfiles.org/dl/weAaaCc17ZbR/catbox_1795555842743.mp4" },
  "07:00 AM": { text: "🍞 সকাল ৭টা বাজে ✮ জলদি ব্রেকফাস্ট করে নাও 🍳", url: "https://files.catbox.moe/660b76.mp4" },
  "08:00 AM": { text: "✨ সকাল ৮টা বাজে ✯ অলসতা ছেড়ে কাজে লেগে পড়ো 💪", url: "https://files.catbox.moe/n7ky6n.mp4" },
  "09:00 AM": { text: "🕘 সকাল ৯টা বাজে ✰ স্কুলে যাওয়ার সময় হয়ে গেছে স্কুলে যাও যাও🫰🤨", url: "https://files.catbox.moe/tbmhwu.mp4" },
  "10:00 AM": { text: "☀️ সকাল ১০টা বাজে ❂ কেমন কাটছে সবার সকাল? পানি খেয়েছো? 💧", url: "https://tmpfiles.org/dl/wNA6arcS0ZuP/catbox_1795555809688.mp4" },
  "11:00 AM": { text: "😌 সকাল ১১টা বাজে ❃ কাজের ফাঁকে একটু জিরিয়ে নাও ✨", url: "https://tmpfiles.org/dl/wCAlaLcI0Jv5/catbox_1795555803285.mp4" },
  "12:00 PM": { text: "❤️ দুপুর ১২টা বাজে ❋ কার ক্রাশের মেসেজ আসার কথা এই সময়ে? 🥰", url: "https://files.catbox.moe/xmrihd.mp4" },
  "01:00 PM": { text: "🤲 দুপুর ১টা বাজে ✺ জোহরের আজান দিয়েছে, নামাজ পড়ে নাও 🕌", url: "https://files.catbox.moe/f16gyx.mp4" },
  "02:00 PM": { text: "🍛 দুপুর ২টা বাজে ✹ পেটপুরে ভাত খেয়ে কার কার ঘুম পাচ্ছে? 😴", url: "https://files.catbox.moe/z5m6e5.mp4" },
  "03:00 PM": { text: "☀️ বিকেল ৩টা বাজে ✸ এক কাপ চা খেয়ে আবার কাজে ফোকাস করো ☕", url: "https://files.catbox.moe/kf5lwd.mp4" },
  "04:00 PM": { text: "🥀 বিকেল ৪টা বাজে ✷ আসরের নামাজ আদায় করে নাও 🤲", url: "https://files.catbox.moe/3zoeba.mp4" },
  "05:00 PM": { text: "🌆 বিকেল ৫টা বাজে ✶ বিকেলের মিষ্টি হাওয়া উপভোগ করো 🎶", url: "https://tmpfiles.org/dl/wLAdawcfoZS7/catbox_1795555680458.mp4" },
  "06:00 PM": { text: "🌇 সন্ধ্যা ৬টা বাজে ❁ ব্যস্ততা শেষে একটু আড্ডা দাও সবার সাথে 😄", url: "https://files.catbox.moe/1v6bt6.mp4" },
  "07:00 PM": { text: "🌃 সন্ধ্যা ৭টা বাজে ❀ মাগরিব শেষ এবার পড়াশোনা বা কাজ করো ❤️", url: "https://files.catbox.moe/54a6z6.mp4" },
  "08:00 PM": { text: "🧖 রাত ৮টা বাজে ✿ আজকের বাকি কাজগুলো শেষ করে ফেলো 🎯", url: "https://files.catbox.moe/2pyaps.mp4" },
  "09:00 PM": { text: "🌙 রাত ৯টা বাজে ✾ রাতের খাবার খেয়ে নাও জলদি 😋", url: "https://files.catbox.moe/sz7tfg.mp4" },
  "10:00 PM": { text: "💤 রাত ১০টা বাজে ➤ ভন্ডামি বাদ দিয়ে এবার ঘুমিয়ে পড়ো 🌟", url: "https://files.catbox.moe/dhu2nu.mp4" },
  "11:00 PM": { text: "🌌 রাত ১১টা বাজে ◈ আজকের মতো দিন শেষ শুভ রাত্রি! 🥰", url: "https://files.catbox.moe/or88xd.mp4" }
};

if (!fs.existsSync(cacheDir)) {
  fs.mkdirSync(cacheDir, { recursive: true });
}

if (!fs.existsSync(statusFile)) {
  fs.writeJsonSync(statusFile, { activeThreads: [] });
}

let lastSentTime = "";

module.exports = {
  config: {
    name: "autotimer",
    version: "18.0",
    role: 0,
    author: AUTHOR_LOCK,
    shortDescription: "⏰ শর্টকাট অটো টাইম নোটিফিকেশন",
    longDescription: "গ্রুপে প্রতি ঘণ্টায় শর্টকাট ভিডিও ও টেক্সট পাঠাবে।",
    category: "AutoTime",
    guide: "autotimer <on/off>"
  },

  onLoad: async function ({ api }) {
    console.log("🔥 PERFECT DESIGN AUTOTIMER LOADED");

    const checkTimeAndSend = async () => {
      try {
        if (!fs.existsSync(statusFile)) return;
        const statusData = fs.readJsonSync(statusFile);

        if (!statusData.activeThreads || statusData.activeThreads.length === 0) return;

        const currentTime = moment().tz("Asia/Dhaka");
        const minutes = currentTime.format("mm");
        const now = currentTime.format("hh:00 A");

        if (minutes !== "00") return;
        if (!timerData[now]) return;

        if (now !== lastSentTime) {
          lastSentTime = now;

          const todayDate = currentTime.format("DD-MM-YYYY");
          const currentHourData = timerData[now];
          const videoUrl = currentHourData.url;

          const videoName = `autotime_${now.replace(/:| /g, "_")}.mp4`;
          const videoPath = path.join(cacheDir, videoName);

          if (!fs.existsSync(videoPath) || fs.statSync(videoPath).size === 0) {
            const response = await axios.get(videoUrl, { responseType: "arraybuffer" });
            fs.writeFileSync(videoPath, Buffer.from(response.data));
          }

          const text = currentHourData.text;

          statusData.activeThreads.forEach((threadID, index) => {
            setTimeout(async () => {
              try {
                let participantIDs = [];
                try {
                  const threadInfo = await api.getThreadInfo(threadID);
                  participantIDs = threadInfo.participantIDs || [];
                } catch (e) {}

                let mentionList = [];
                if (participantIDs.length > 0) {
                  participantIDs.forEach(uid => {
                    mentionList.push({ tag: "@Everyone", id: uid });
                  });
                }

              
                const msgBody = 
`╭───────────────⭓
│ ⏰ 𝗔𝗨𝗧𝗢 𝗧𝗜𝗠𝗘 𝗡𝗢𝗧𝗘
├───────────────⭓
│ 🕒 𝗧𝗜𝗠𝗘 : ${now}
│ 📅 𝗗𝗔𝗧𝗘 : ${todayDate}
├───────────────⭓
│ ${currentHourData.text}
├───────────────⭓
│ 👑 𝆠𝐌𝐑_𝐒𝐈𝐘𝐀𝐌👑
╰───────────────⭓`;

                const sentMsg = await api.sendMessage(
                  {
                    body: msgBody,
                    attachment: fs.createReadStream(videoPath),
                    mentions: mentionList.length > 0 ? mentionList : undefined
                  },
                  threadID
                );
                
              
                if (sentMsg && sentMsg.messageID) {
                  setTimeout(async () => {
                    try {
                      await api.unsendMessage(sentMsg.messageID);
                    } catch (e) {}
                  }, 30 * 60 * 1000);
                }
              } catch (err) {}
            }, index * 3000);
          });
        }
      } catch (err) {}
    };

    setInterval(checkTimeAndSend, 60000);
  },

  onStart: async function ({ api, event, args }) {
    const { threadID } = event;

    if (!fs.existsSync(statusFile)) {
      fs.writeJsonSync(statusFile, { activeThreads: [] });
    }
    let statusData = fs.readJsonSync(statusFile);

    if (!args[0]) {
      const guideText = 
`★━━━━━━━━━━━━━━━★
  👑 𝐛𝐲 ➾ 𝐌𝐑_𝐒𝐈𝐘𝐀𝐌
★━━━━━━━━━━━━━━━★
 ⚙️ 𝐔𝐒𝐀𝐆𝐄 𝐆𝐔𝐈𝐃𝐄 
 🟢 চালু করতে 
 📌 autotimer on
 🔴 বন্ধ করতে 
 📌 autotimer off 
─────────────────
 👑 𝐑𝐉_𝐒𝐈𝐘𝐀𝐌`;

      return api.sendMessage(guideText, threadID);
    }

    const action = args[0].toLowerCase();

    if (action === "on") {
      if (statusData.activeThreads.includes(threadID)) {
        return api.sendMessage("⚠️ ইতিমধ্যে চালু আছে!", threadID);
      }
      statusData.activeThreads.push(threadID);
      fs.writeJsonSync(statusFile, { activeThreads: statusData.activeThreads });
      return api.sendMessage("✅ অটো-টাইমার অন করা হয়েছে!", threadID);
    }

    if (action === "off") {
      if (!statusData.activeThreads.includes(threadID)) {
        return api.sendMessage("⚠️ ইতিমধ্যে বন্ধ আছে!", threadID);
      }
      statusData.activeThreads = statusData.activeThreads.filter(id => id !== threadID);
      fs.writeJsonSync(statusFile, { activeThreads: statusData.activeThreads });
      return api.sendMessage("❌ অটো-টাইমার অফ করা হয়েছে!", threadID);
    }
  }
};
