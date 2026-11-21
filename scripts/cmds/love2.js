
const { createCanvas, loadImage } = require("canvas");
const GIFEncoder = require("gifencoder");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒َان";

module.exports = {
  config: {
    name: "love2",
    aliases: ["match", "pair", "প্রেম"],
    version: "4.0",
    author: AUTHOR,
    role: 0,
    category: "fun",
    guide: "love @mention1 @mention2 (অথবা ১ জনকে মেনশন করুন)",
    countDown: 5
  },

  onStart: async function ({ api, event, args }) {
    try {
      if (module.exports.config.author !== AUTHOR) {
        return api.sendMessage(
          "⛔ This file is locked!\nAuthor change detected.",
          event.threadID
        );
      }

      const mentions = Object.keys(event.mentions || {});

      if (mentions.length === 0) {
        return api.sendMessage(
          "⚠️ ভালোবাসার ফিউচারিস্টিক কার্ড তৈরি করতে অন্তত ১ বা ২ জনকে মেনশন (@mention) করুন!",
          event.threadID
        );
      }

      let id1, id2, name1, name2;

      if (mentions.length === 1) {
        id1 = event.senderID;
        name1 = "আপনি";
        id2 = mentions[0];
        name2 = event.mentions[id2].replace("@", "");
      } else {
        id1 = mentions[0];
        name1 = event.mentions[id1].replace("@", "");
        id2 = mentions[1];
        name2 = event.mentions[id2].replace("@", "");
      }

      const combined = (id1 + id2).toString();
      let sum = 0;

      for (let i = 0; i < combined.length; i++) {
        sum += parseInt(combined[i]) || 7;
      }

      const percentage = (sum % 56) + 45;

      const totalBlocks = 10;
      const filledBlocks = Math.round(
        (percentage / 100) * totalBlocks
      );

      const progressBar =
        "█".repeat(filledBlocks) +
        "░".repeat(totalBlocks - filledBlocks);

      let matchBadge = "";
      let comment = "";

      if (percentage >= 90) {
        matchBadge = "✨ DESTINED SOULMATES ✨";
        comment = "💞 সেরা জুটি! এদের আত্মায় আত্মায় মিলন।";
      } else if (percentage >= 78) {
        matchBadge = "🔥 PERFECT MATCH 🔥";
        comment = "💖 চরম রোমান্টিক একজোড়া পাখি!";
      } else if (percentage >= 60) {
        matchBadge = "⚡ SWEET BOND ⚡";
        comment = "💗 একটু ঝগড়া হলেও প্রেম কানায় কানায় ভরা।";
      } else {
        matchBadge = "💫 CRAZY DUO 💫";
        comment = "❤️‍🩹 টক-মিষ্টি অদ্ভুত সুন্দর এক সম্পর্ক!";
      }

      const avatarUrl1 =
        `https://graph.facebook.com/${id1}/picture?height=500&width=500&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

      const avatarUrl2 =
        `https://graph.facebook.com/${id2}/picture?height=500&width=500&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

      const width = 900;
      const height = 520;

      const themes = [
        {
          bg1: "#2d001e",
          bg2: "#0f000b",
          bg3: "#030005",
          pink: "#ff007f",
          cyan: "#00f0ff",
          gold: "#ffd700",
          border: "#ff0080",
          particle: "255,0,128"
        },
        {
          bg1: "#16002e",
          bg2: "#080b28",
          bg3: "#02000b",
          pink: "#bd52ff",
          cyan: "#00eaff",
          gold: "#ffe08a",
          border: "#a855f7",
          particle: "0,220,255"
        },
        {
          bg1: "#390c20",
          bg2: "#170014",
          bg3: "#070008",
          pink: "#ff6b9d",
          cyan: "#ffb86b",
          gold: "#ffe5a0",
          border: "#ff719f",
          particle: "255,180,120"
        }
      ];

      const theme = themes[
        Math.floor(Math.random() * themes.length)
      ];

      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);

      const timestamp = Date.now();

      const imgPath = path.join(
        cacheDir,
        `love_hd_${id1}_${id2}_${timestamp}.gif`
      );

      // Profile image loading

      async function getProfile(url) {
        const response = await axios.get(url, {
          responseType: "arraybuffer",
          timeout: 20000,
          maxRedirects: 5,
          headers: {
            "User-Agent": "Mozilla/5.0",
            Accept: "image/*"
          }
        });

        const buffer = Buffer.from(response.data);

        if (buffer.length < 1000) {
          throw new Error("Profile image is too small");
        }

        const image = await loadImage(buffer);

        if (!image.width || !image.height) {
          throw new Error("Invalid profile image");
        }

        return image;
      }

      const [img1, img2] = await Promise.all([
        getProfile(avatarUrl1),
        getProfile(avatarUrl2)
      ]);

      // Background animation

      const particles = Array.from(
        { length: 65 },
        () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: Math.random() * 3 + 1,
          speed: Math.random() * 2 + 0.5,
          phase: Math.random() * 10
        })
      );

      function drawBackground(frame) {
        const bg = ctx.createRadialGradient(
          width / 2 + Math.sin(frame * 0.04) * 70,
          height / 2 + Math.cos(frame * 0.04) * 40,
          30,
          width / 2,
          height / 2,
          550
        );

        bg.addColorStop(0, theme.bg1);
        bg.addColorStop(0.6, theme.bg2);
        bg.addColorStop(1, theme.bg3);

        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, width, height);

        particles.forEach((p, i) => {
          const x =
            (p.x + frame * p.speed) % width;

          const y =
            (p.y + Math.sin(frame * 0.08 + p.phase) * 18 + height) %
            height;

          ctx.beginPath();
          ctx.arc(
            x,
            y,
            p.radius,
            0,
            Math.PI * 2
          );

          ctx.fillStyle =
            `rgba(${theme.particle},${0.15 + Math.abs(Math.sin(frame * 0.1 + i)) * 0.4})`;

          ctx.shadowColor = theme.pink;
          ctx.shadowBlur = 12;
          ctx.fill();
        });

        ctx.shadowBlur = 0;
      }

      // Animated border

      function drawBorder(frame) {
        ctx.save();

        ctx.fillStyle = "rgba(255,255,255,0.03)";
        ctx.strokeStyle = theme.border;
        ctx.lineWidth = 2;
        ctx.shadowColor = theme.pink;
        ctx.shadowBlur = 20;

        ctx.beginPath();
        ctx.roundRect(40, 40, width - 80, height - 80, 25);
        ctx.fill();
        ctx.stroke();

        const colors = [
          theme.pink,
          theme.cyan,
          theme.gold
        ];

        colors.forEach((color, i) => {
          const position =
            (frame * 13 + i * 300) % 700;

          ctx.beginPath();
          ctx.moveTo(60 + position, 41);
          ctx.lineTo(145 + position, 41);

          ctx.strokeStyle = color;
          ctx.lineWidth = 4;
          ctx.shadowColor = color;
          ctx.shadowBlur = 22;
          ctx.stroke();
        });

        ctx.restore();
      }

      // Golden rotating profile rings

      function drawGoldenRing(x, y, radius, frame, reverse) {
        ctx.save();

        ctx.translate(x, y);

        const direction = reverse ? -1 : 1;

        ctx.rotate(frame * 0.12 * direction);

        const ringColors = [
          "#ffd700",
          "#fff5b5",
          "#ffae00",
          "#ffffff",
          "#ffd700"
        ];

        ringColors.forEach((color, i) => {
          ctx.beginPath();

          ctx.arc(
            0,
            0,
            radius + 8,
            i * Math.PI / 2,
            i * Math.PI / 2 + Math.PI * 0.65
          );

          ctx.strokeStyle = color;
          ctx.lineWidth = 4;
          ctx.shadowColor = color;
          ctx.shadowBlur = 25;
          ctx.stroke();
        });

        // Moving golden light

        const angle = frame * 0.15 * direction;

        const lx = Math.cos(angle) * (radius + 8);
        const ly = Math.sin(angle) * (radius + 8);

        ctx.beginPath();
        ctx.arc(lx, ly, 8, 0, Math.PI * 2);

        ctx.fillStyle = "#ffffff";
        ctx.shadowColor = "#ffd700";
        ctx.shadowBlur = 30;
        ctx.fill();

        ctx.restore();
      }

      // Profile image

      function drawProfile(image, x, y, frame, color, reverse) {
        drawGoldenRing(x, y, 99, frame, reverse);

        ctx.save();

        ctx.shadowColor = color;
        ctx.shadowBlur = 35;

        ctx.beginPath();
        ctx.arc(x, y, 95, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();

        const scale = Math.max(
          190 / image.width,
          190 / image.height
        );

        const iw = image.width * scale;
        const ih = image.height * scale;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";

        ctx.drawImage(
          image,
          x - iw / 2,
          y - ih / 2,
          iw,
          ih
        );

        ctx.restore();

        ctx.save();

        ctx.beginPath();
        ctx.arc(x, y, 97, 0, Math.PI * 2);

        ctx.strokeStyle = theme.gold;
        ctx.lineWidth = 4;
        ctx.shadowColor = theme.gold;
        ctx.shadowBlur = 20;
        ctx.stroke();

        ctx.restore();
      }

      // Romantic hand holding animation

      function drawHands(frame) {
        ctx.save();

        const centerX = width / 2;
        const centerY = 325;

        // Open and hold movement

        const movement =
          (Math.sin(frame * 0.19) + 1) / 2;

        const gap = 45 * movement;

        const leftHand = centerX - gap;
        const rightHand = centerX + gap;

        // Sleeves

        const sleeveGradient = ctx.createLinearGradient(
          centerX - 90,
          centerY,
          centerX + 90,
          centerY
        );

        sleeveGradient.addColorStop(0, theme.pink);
        sleeveGradient.addColorStop(0.5, theme.gold);
        sleeveGradient.addColorStop(1, theme.cyan);

        ctx.strokeStyle = sleeveGradient;
        ctx.lineWidth = 19;
        ctx.lineCap = "round";
        ctx.shadowColor = theme.gold;
        ctx.shadowBlur = 18;

        // Left arm

        ctx.beginPath();
        ctx.moveTo(centerX - 115, centerY + 36);
        ctx.quadraticCurveTo(
          centerX - 65,
          centerY + 20,
          leftHand - 5,
          centerY
        );
        ctx.stroke();

        // Right arm

        ctx.beginPath();
        ctx.moveTo(centerX + 115, centerY + 36);
        ctx.quadraticCurveTo(
          centerX + 65,
          centerY + 20,
          rightHand + 5,
          centerY
        );
        ctx.stroke();

        // Hands

        const skin = "#ffd0a6";

        ctx.fillStyle = skin;
        ctx.strokeStyle = "#fff0d0";
        ctx.lineWidth = 2;
        ctx.shadowColor = theme.gold;
        ctx.shadowBlur = 20;

        // Left palm

        ctx.beginPath();
        ctx.ellipse(
          leftHand,
          centerY - 1,
          24,
          12,
          -0.15,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();

        // Right palm

        ctx.beginPath();
        ctx.ellipse(
          rightHand,
          centerY - 1,
          24,
          12,
          0.15,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.stroke();

        // Fingers holding each other

        ctx.lineWidth = 5;
        ctx.lineCap = "round";

        if (movement < 0.45) {
          // Hands joined

          ctx.strokeStyle = skin;

          for (let i = 0; i < 3; i++) {
            const offset = (i - 1) * 6;

            ctx.beginPath();
            ctx.moveTo(leftHand + 12, centerY + offset);
            ctx.quadraticCurveTo(
              centerX,
              centerY - 22 + offset,
              rightHand - 12,
              centerY + offset
            );
            ctx.stroke();
          }

          // Small heart when holding hands

          ctx.font = "bold 24px Arial";
          ctx.textAlign = "center";
          ctx.fillStyle = "#ff4b9b";
          ctx.shadowColor = "#ff0080";
          ctx.shadowBlur = 20;
          ctx.fillText(
            "♥",
            centerX,
            centerY - 25
          );

        } else {
          // Hands slowly separating

          ctx.strokeStyle = skin;

          ctx.beginPath();
          ctx.moveTo(leftHand + 12, centerY - 5);
          ctx.quadraticCurveTo(
            leftHand + 25,
            centerY - 22,
            leftHand + 31,
            centerY - 26
          );
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(rightHand - 12, centerY - 5);
          ctx.quadraticCurveTo(
            rightHand - 25,
            centerY - 22,
            rightHand - 31,
            centerY - 26
          );
          ctx.stroke();
        }

        ctx.restore();
      }

      // Heartbeat wave

      function drawHeartbeat(frame) {
        ctx.save();

        ctx.shadowColor = theme.cyan;
        ctx.shadowBlur = 15;
        ctx.strokeStyle = theme.cyan;
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(300, 240);
        ctx.lineTo(340, 240);
        ctx.lineTo(360, 200);
        ctx.lineTo(380, 280);
        ctx.lineTo(400, 210);
        ctx.lineTo(420, 250);
        ctx.lineTo(450, 240);
        ctx.lineTo(480, 230);
        ctx.lineTo(500, 270);
        ctx.lineTo(520, 190);
        ctx.lineTo(540, 250);
        ctx.lineTo(560, 240);
        ctx.lineTo(600, 240);
        ctx.stroke();

        ctx.restore();
      }

      // Main percentage card

      function drawPercentage() {
        ctx.save();

        ctx.shadowColor = theme.pink;
        ctx.shadowBlur = 25;
        ctx.fillStyle = "#12000e";
        ctx.strokeStyle = theme.pink;
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.roundRect(width / 2 - 80, 175, 160, 130, 18);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 46px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${percentage}%`, width / 2, 235);

        ctx.fillStyle = theme.pink;
        ctx.font = "bold 16px sans-serif";
        ctx.fillText("MATCH RATE", width / 2, 275);

        ctx.restore();
      }

      // Header

      function drawHeader() {
        ctx.save();

        ctx.textAlign = "center";
        ctx.shadowColor = theme.pink;
        ctx.shadowBlur = 15;
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 32px sans-serif";

        ctx.fillText(
          "💞 CYBER LOVE COMPATIBILITY 💞",
          width / 2,
          90
        );

        ctx.restore();
      }

      // Match badge

      function drawBadge(frame) {
        ctx.save();

        ctx.shadowColor = theme.cyan;
        ctx.shadowBlur = 20;
        ctx.fillStyle = "rgba(0,240,255,0.15)";
        ctx.strokeStyle = theme.cyan;
        ctx.lineWidth = 2;

        ctx.beginPath();
        ctx.roundRect(
          width / 2 - 180,
          385,
          360,
          45,
          22
        );

        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = theme.cyan;
        ctx.font = "bold 20px sans-serif";
        ctx.textAlign = "center";

        ctx.fillText(matchBadge, width / 2, 414);

        ctx.restore();
      }

      // Names

      function drawNames() {
        ctx.save();

        ctx.font = "bold 23px sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#ffffff";

        ctx.shadowColor = theme.pink;
        ctx.shadowBlur = 20;

        ctx.fillText(name1, 200, 370);

        ctx.shadowColor = theme.cyan;
        ctx.fillText(name2, 700, 370);

        ctx.restore();
      }

      // Footer

      function drawFooter() {
        ctx.save();

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#888888";
        ctx.font = "16px sans-serif";
        ctx.textAlign = "center";

        ctx.fillText(
          "─── 👑 OWNER: SIYAM-HASAN  |  🧚‍♀️ NIJHUM CHATBOT ───",
          width / 2,
          455
        );

        ctx.restore();
      }

      // Render every GIF frame

      function renderFrame(frame) {
        ctx.clearRect(0, 0, width, height);

        drawBackground(frame);
        drawBorder(frame);

        drawHeartbeat(frame);

        drawProfile(
          img1,
          200,
          240,
          frame,
          theme.pink,
          false
        );

        drawProfile(
          img2,
          700,
          240,
          frame,
          theme.cyan,
          true
        );

        drawPercentage();
        drawHeader();

        drawNames();
        drawHands(frame);
        drawBadge(frame);
        drawFooter();
      }

      // Create GIF

      await api.sendMessage(
        "💞 তোমাদের Romantic Animated Love Card তৈরি হচ্ছে...",
        event.threadID
      );

      const encoder = new GIFEncoder(width, height);

      const outputStream = fs.createWriteStream(imgPath);

      encoder.createReadStream().pipe(outputStream);

      encoder.start();
      encoder.setRepeat(0);
      encoder.setDelay(85);
      encoder.setQuality(1);

      const totalFrames = 36;

      for (let frame = 0; frame < totalFrames; frame++) {
        renderFrame(frame);
        encoder.addFrame(ctx);
      }

      encoder.finish();

      await new Promise((resolve, reject) => {
        outputStream.on("finish", resolve);
        outputStream.on("error", reject);
      });

      // Send GIF

      const msgText = `» 👑 𝗢𝗪𝗡𝗘𝗥 : 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
───────────────
💘 𝗖𝗬𝗕𝗘𝗥 𝗟𝗢𝗩𝗘 𝗠𝗔𝗧𝗖𝗛
───────────────
👤 ${name1}  ✕  👤 ${name2}

🔥 মিলের পরিমাণ: ${percentage}%
📊 [${progressBar}]
🏷️ স্ট্যাটাস: ${matchBadge}

» ${comment}
───────────────
» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      await new Promise((resolve, reject) => {
        const attachment = fs.createReadStream(imgPath);

        attachment.on("error", reject);

        api.sendMessage(
          {
            body: msgText,
            attachment
          },
          event.threadID,
          (err) => {
            fs.remove(imgPath).catch(() => {});

            if (err) reject(err);
            else resolve();
          }
        );
      });

    } catch (e) {
      console.error("LOVE2 ERROR:", e);

      return api.sendMessage(
        "❌ আল্ট্রা লাভ GIF তৈরি করতে সমস্যা হয়েছে!\n\n" +
        "প্রোফাইল ছবি, GIF Encoder অথবা Canvas dependency পরীক্ষা করো।",
        event.threadID
      );
    }
  }
};
