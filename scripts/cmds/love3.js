
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const GIFEncoder = require("gifencoder");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "love3",
    aliases: ["lo3"],
    version: "2.0.0",
    author: "𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Create an animated romantic Love Gift Card",
      bn: "রোমান্টিক অ্যানিমেটেড লাভ গিফট কার্ড"
    },
    longDescription: {
      en: "Creates a romantic animated GIF gift card with profile pictures, names and random messages.",
      bn: "প্রোফাইল ছবি, নাম এবং রেনডম বাংলা মেসেজসহ অ্যানিমেটেড লাভ কার্ড তৈরি করে।"
    },
    category: "love",
    guide: {
      en: "{pn} [@mention | reply]",
      bn: "{pn} [@মেনশন অথবা রিপ্লাই]"
    }
  },

  onStart: async function ({ api, event, message, usersData }) {
    const {
      threadID,
      senderID,
      mentions = {},
      messageReply
    } = event;

    let targetID;

    if (messageReply) {
      targetID = messageReply.senderID;
    } else if (Object.keys(mentions).length > 0) {
      targetID = Object.keys(mentions)[0];
    } else {
      return message.reply(
        "🙆 তাকে মনের কথা জানাতে চাও?\nদয়া করে কাউকে @মেনশন অথবা তার মেসেজে রিপ্লাই করো 💋🫣!"
      );
    }

    if (targetID === senderID) {
      return message.reply(
        "🙄 নিজেকে নিজে লাভ গিফট দেওয়া যায় না! 🤒💋"
      );
    }

    const waitMsg = await message.reply(
      "💖 তোমাদের জন্য প্রিমিয়াম Animated Love Gift Card তৈরি হচ্ছে..."
    );

    let outputPath;

    try {
      const senderName =
        await usersData.getName(senderID) || "Sweetheart";

      const targetName =
        await usersData.getName(targetID) || "My Love";

      const loveMessages = [
        "তুমি কি আমার হবে! 🌹\nএকান্তই আমার! 😌",
        "তোমাদের দুজনকে একসাথে দেখে মনে হচ্ছে প্রেমের সিনেমা শুরু হয়ে গেছে! 🎬😂",
        "তোমাকে দেখলে হার্টবিট ফোরজি স্পিডে দৌড়ায়! 🙈",
        "বিনা নোটিশে একে অপরের হৃদয়ে ক্রাশ খাওয়ার জন্য ধন্যবাদ! 🤭",
        "তোমরা দুজন একসাথে থাকলে কিউপিডও লজ্জা পাবে! 🏹😂",
        "তোমাদের জুটি দেখে সিঙ্গেলদের WiFi পর্যন্ত বন্ধ হয়ে যাচ্ছে! 📶🤣",
        "চাঁদ আর তারার মতো তোমাদের জুটিটাও বেশ মানিয়েছে! 🌙💖",
        "এমন জুটি সচরাচর দেখা যায় না, নজর লাগা থেকে সাবধান! 🧿",
        "একজন আরেকজনকে দেখে হাসে, আর আমরা বসে বসে প্রেমের হিসাব করি! 😂",
        "তোমাদের দুজনকে দেখে মনে হচ্ছে ভাগ্য নিজেই ম্যাচমেকিং করেছে! 💍",
        "তুমি যদি আমার হয়ে যাও, জীবনটা ফুল রোমান্টিক মুভি বানিয়ে দেবো! 🎬❤️",
        "এই জুটি ভাঙার চেষ্টা করলে কিউপিড নিজেই মামলা করবে! 😂💘",
        "তোমাদের কেমিস্ট্রি দেখে বিজ্ঞানীরাও গবেষণা শুরু করবে! 🧪💕",
        "দুজনের হাসি একসাথে হলে পৃথিবীটাও সুন্দর লাগে! 🌸"
      ];

      const randomMessage =
        loveMessages[Math.floor(Math.random() * loveMessages.length)];

      const loveScore = Math.floor(Math.random() * 16) + 85;

      const getAvatarUrl = (uid) =>
        `https://graph.facebook.com/${uid}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

      async function getProfile(uid) {
        const response = await axios.get(getAvatarUrl(uid), {
          responseType: "arraybuffer",
          timeout: 20000,
          headers: {
            "User-Agent": "Mozilla/5.0",
            Accept: "image/*"
          }
        });

        const buffer = Buffer.from(response.data);

        if (buffer.length < 1000) {
          throw new Error("Invalid profile image");
        }

        const image = await loadImage(buffer);

        if (!image.width || !image.height) {
          throw new Error("Invalid avatar dimensions");
        }

        return image;
      }

      const [avatar1, avatar2] = await Promise.all([
        getProfile(senderID),
        getProfile(targetID)
      ]);

      const width = 1000;
      const height = 620;

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);

      outputPath = path.join(
        cacheDir,
        `lovegift_${senderID}_${targetID}_${Date.now()}.gif`
      );

      const encoder = new GIFEncoder(width, height);

      const outputStream = fs.createWriteStream(outputPath);

      encoder.createReadStream().pipe(outputStream);

      const particles = Array.from({ length: 65 }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 3 + 1,
        speed: Math.random() * 2 + 0.5,
        phase: Math.random() * 10
      }));

      const drawRoundedRect = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
      };

      function drawBackground(frame) {
        const bgGrad = ctx.createLinearGradient(
          frame * 3,
          0,
          width - frame * 2,
          height
        );

        bgGrad.addColorStop(0, "#1a051d");
        bgGrad.addColorStop(0.35, "#4a0e36");
        bgGrad.addColorStop(0.7, "#7b113a");
        bgGrad.addColorStop(1, "#240726");

        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        function glow(x, y, radius, color) {
          const grad = ctx.createRadialGradient(
            x, y, 0, x, y, radius
          );

          grad.addColorStop(0, color);
          grad.addColorStop(1, "rgba(0,0,0,0)");

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(x, y, radius, 0, Math.PI * 2);
          ctx.fill();
        }

        glow(260, 290, 260, "rgba(255,77,148,0.28)");
        glow(740, 290, 260, "rgba(255,117,143,0.28)");

        particles.forEach((p, i) => {
          const x = (p.x + frame * p.speed) % width;
          const y =
            (p.y - frame * p.speed * 0.7 + height) % height;

          ctx.beginPath();
          ctx.arc(
            x,
            y,
            p.size,
            0,
            Math.PI * 2
          );

          ctx.fillStyle =
            i % 2 === 0
              ? "rgba(255,215,130,0.7)"
              : "rgba(255,150,190,0.7)";

          ctx.shadowColor = "#ffd700";
          ctx.shadowBlur = 12;
          ctx.fill();
        });

        ctx.shadowBlur = 0;
      }

      function drawBorder(frame) {
        ctx.save();

        drawRoundedRect(36, 36, width - 72, height - 72, 32);

        ctx.fillStyle = "rgba(255,255,255,0.06)";
        ctx.fill();

        const gradient = ctx.createLinearGradient(
          0, 0, width, height
        );

        gradient.addColorStop(0, "#ffd700");
        gradient.addColorStop(0.5, "#ff758f");
        gradient.addColorStop(1, "#ffd700");

        ctx.lineWidth = 4;
        ctx.strokeStyle = gradient;
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = 12;
        ctx.stroke();

        // Moving border light

        const position = (frame * 15) % 1000;

        ctx.beginPath();
        ctx.moveTo(50 + position, 37);
        ctx.lineTo(140 + position, 37);

        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 5;
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = 25;
        ctx.stroke();

        ctx.restore();

        ctx.save();

        drawRoundedRect(50, 50, width - 100, height - 100, 24);

        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(255,215,0,0.4)";
        ctx.stroke();

        ctx.restore();
      }

      function drawRibbon() {
        ctx.save();

        const ribbonGrad = ctx.createLinearGradient(
          470, 36, 530, 36
        );

        ribbonGrad.addColorStop(
          0, "rgba(255,215,0,0.05)"
        );
        ribbonGrad.addColorStop(
          0.5, "rgba(255,215,0,0.22)"
        );
        ribbonGrad.addColorStop(
          1, "rgba(255,215,0,0.05)"
        );

        ctx.fillStyle = ribbonGrad;
        ctx.fillRect(475, 36, 50, height - 72);

        ctx.strokeStyle = "#ffd700";
        ctx.lineWidth = 4;
        ctx.fillStyle = "rgba(255,77,109,0.85)";

        ctx.beginPath();
        ctx.ellipse(472, 42, 26, 14, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(528, 42, 26, 14, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(500, 44, 11, 0, Math.PI * 2);
        ctx.fillStyle = "#ffd700";
        ctx.fill();

        ctx.restore();
      }

      function drawHeader() {
        ctx.save();

        ctx.textAlign = "center";
        ctx.shadowColor = "rgba(255,77,148,0.8)";
        ctx.shadowBlur = 15;
        ctx.fillStyle = "#ffe5ec";
        ctx.font = "bold 34px Sans-Serif";

        ctx.fillText(
          "✨ SPECIAL LOVE GIFT CARD ✨",
          width / 2,
          108
        );

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#ffd166";
        ctx.font = "italic 19px Sans-Serif";

        ctx.fillText(
          "A Token of Pure Affection & Endless Memories",
          width / 2,
          140
        );

        ctx.restore();
      }

      function drawAvatar(img, cx, cy, radius, frame, reverse) {
        ctx.save();

        // Rotating golden ring

        ctx.translate(cx, cy);

        ctx.rotate(
          (frame * 0.13) * (reverse ? -1 : 1)
        );

        const ringColors = [
          "#ffd700",
          "#ffffff",
          "#ff758f",
          "#ffd700"
        ];

        ringColors.forEach((color, i) => {
          ctx.beginPath();

          ctx.arc(
            0,
            0,
            radius + 8,
            i * Math.PI / 2,
            i * Math.PI / 2 + Math.PI * 0.7
          );

          ctx.strokeStyle = color;
          ctx.lineWidth = 5;
          ctx.shadowColor = color;
          ctx.shadowBlur = 22;
          ctx.stroke();
        });

        // Moving light

        ctx.beginPath();
        ctx.arc(radius + 8, 0, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = 25;
        ctx.fill();

        ctx.restore();

        // HD profile image

        ctx.save();

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        const scale = Math.max(
          (radius * 2) / img.width,
          (radius * 2) / img.height
        );

        const iw = img.width * scale;
        const ih = img.height * scale;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        ctx.drawImage(
          img,
          cx - iw / 2,
          cy - ih / 2,
          iw,
          ih
        );

        ctx.restore();

        ctx.save();

        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);

        ctx.lineWidth = 3;
        ctx.strokeStyle = "#ffffff";
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = 15;
        ctx.stroke();

        ctx.restore();
      }

      function drawHeart(cx, cy, size, frame) {
        ctx.save();

        const pulse =
          1 + Math.sin(frame * 0.35) * 0.13;

        ctx.translate(cx, cy);
        ctx.scale(pulse, pulse);

        ctx.shadowColor = "#ff0a54";
        ctx.shadowBlur = 28;

        const heartGrad = ctx.createLinearGradient(
          0, -size, 0, size
        );

        heartGrad.addColorStop(0, "#ff758f");
        heartGrad.addColorStop(0.5, "#ff0a54");
        heartGrad.addColorStop(1, "#a4133c");

        ctx.fillStyle = heartGrad;

        ctx.beginPath();
        ctx.moveTo(0, size * 0.35);

        ctx.bezierCurveTo(
          -size * 1.1,
          -size * 0.55,
          -size * 0.55,
          -size * 1.25,
          0,
          -size * 0.55
        );

        ctx.bezierCurveTo(
          size * 0.55,
          -size * 1.25,
          size * 1.1,
          -size * 0.55,
          0,
          size * 0.35
        );

        ctx.closePath();
        ctx.fill();

        ctx.lineWidth = 2.5;
        ctx.strokeStyle = "#ffd700";
        ctx.stroke();

        ctx.restore();
      }

      function drawScore() {
        ctx.save();

        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 24px Sans-Serif";

        ctx.fillText(`${loveScore}%`, 500, 292);

        ctx.font = "bold 12px Sans-Serif";
        ctx.fillStyle = "#ffe5ec";

        ctx.fillText("SOULMATES", 500, 310);

        ctx.restore();
      }

      function drawLines() {
        ctx.save();

        ctx.setLineDash([6, 6]);
        ctx.strokeStyle = "rgba(255,215,0,0.65)";
        ctx.lineWidth = 2.5;

        ctx.beginPath();
        ctx.moveTo(362, 290);
        ctx.lineTo(422, 290);
        ctx.moveTo(578, 290);
        ctx.lineTo(638, 290);
        ctx.stroke();

        ctx.restore();
      }

      function drawNamePlate(name, cx, cy, label) {
        const displayName =
          name.length > 18
            ? name.slice(0, 17) + "…"
            : name;

        ctx.save();

        drawRoundedRect(
          cx - 145,
          cy - 22,
          290,
          44,
          22
        );

        ctx.fillStyle = "rgba(255,20,80,0.35)";
        ctx.fill();

        ctx.lineWidth = 1.8;
        ctx.strokeStyle = "#ffd166";
        ctx.stroke();

        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 21px Sans-Serif";

        ctx.fillText(displayName, cx, cy + 7);

        ctx.fillStyle = "#ffb3c6";
        ctx.font = "bold 13px Sans-Serif";

        ctx.fillText(label, cx, cy + 40);

        ctx.restore();
      }

      function drawFooter() {
        ctx.save();

        ctx.textAlign = "center";
        ctx.fillStyle = "#fff0f3";
        ctx.font = "italic 20px Sans-Serif";

        ctx.fillText(
          '"Every moment with you feels like the sweetest gift of my life."',
          width / 2,
          522
        );

        ctx.fillStyle = "rgba(255,215,0,0.85)";
        ctx.font = "bold 15px Sans-Serif";

        ctx.fillText(
          "🎁 OFFICIAL LOVE GIFT • GOAT-BOT V2 • CREATED BY 𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍",
          width / 2,
          558
        );

        ctx.restore();
      }

      function renderFrame(frame) {
        ctx.clearRect(0, 0, width, height);

        drawBackground(frame);
        drawBorder(frame);
        drawRibbon();
        drawHeader();

        drawAvatar(
          avatar1,
          255,
          290,
          95,
          frame,
          false
        );

        drawAvatar(
          avatar2,
          745,
          290,
          95,
          frame,
          true
        );

        drawLines();

        drawHeart(500, 305, 68, frame);
        drawScore();

        drawNamePlate(senderName, 255, 430, "💝 FROM");
        drawNamePlate(targetName, 745, 430, "💖 TO MY SPECIAL ONE");

        drawFooter();
      }

      encoder.start();
      encoder.setRepeat(0);
      encoder.setDelay(90);
      encoder.setQuality(1);

      for (let frame = 0; frame < 36; frame++) {
        renderFrame(frame);
        encoder.addFrame(ctx);
      }

      encoder.finish();

      await new Promise((resolve, reject) => {
        outputStream.on("finish", resolve);
        outputStream.on("error", reject);
      });

      if (waitMsg?.messageID) {
        await api.unsendMessage(waitMsg.messageID).catch(() => {});
      }

      return message.reply(
        {
          body:
            `╭ 𝐋𝐎𝐕𝐄 𝐆𝐈𝐅𝐓 𝐂𝐀𝐑𝐃 ╮\n` +
            `┃ 💖 𝐅𝐫𝐨𝐦: ${senderName}\n` +
            `┃ 💝 𝐓𝐨: ${targetName}\n` +
            `┃ 💞 𝐋𝐨𝐯𝐞 𝐌𝐚𝐭𝐜𝐡: ${loveScore}%\n` +
            `╰───────────────╯\n` +
            randomMessage +
            `\n\n👑 OWNER: SIYAM HASAN`,

          mentions: [
            { tag: senderName, id: senderID },
            { tag: targetName, id: targetID }
          ],

          attachment: fs.createReadStream(outputPath)
        },
        async (err) => {
          await fs.remove(outputPath).catch(() => {});
          if (err) console.error(err);
        }
      );

    } catch (error) {
      console.error("LOVE3 ERROR:", error);

      if (waitMsg?.messageID) {
        await api.unsendMessage(waitMsg.messageID).catch(() => {});
      }

      if (outputPath) {
        await fs.remove(outputPath).catch(() => {});
      }

      return message.reply(
        "❌ লাভ GIF তৈরি করতে সমস্যা হয়েছে! প্রোফাইল ছবি অথবা GIF Encoder পরীক্ষা করো।"
      );
    }
  }
};
      
