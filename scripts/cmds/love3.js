const axios = require('axios');
const { createCanvas, loadImage } = require('canvas');
const fs = require('fs-extra');
const path = require('path');

module.exports = {
  config: {
    name: "love3",
    aliases: ["lo3"],
    version: "1.0.1",
    author: "𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Create a romantic Love Gift Card with mentioned/replied user",
      bn: "মেনশন বা রিপ্লাই করা মানুষের সাথে সুন্দর লাভ গিফট কার্ড তৈরি করুন"
    },
    longDescription: {
      en: "Generates a premium romantic love gift card featuring two profile avatars, names, love percentage, and decorative gift frame with random cute/funny captions.",
      bn: "মেনশন বা রিপ্লাই করলে দুজনের প্রোফাইল ছবি, নাম এবং রোমান্টিক গিফট থিমসহ একটি সুন্দর লাভ কার্ড এবং রেনডম ইউনিক মেসেজ তৈরি করে।"
    },
    category: "love",
    guide: {
      en: "{pn} [@mention | reply]",
      bn: "{pn} [@মেনশন অথবা মেসেজে রিপ্লাই করুন]"
    }
  },

  onStart: async function ({ api, event, message, usersData }) {
    const { threadID, messageID, senderID, mentions, messageReply } = event;

    let targetID;
    if (messageReply) {
      targetID = messageReply.senderID;
    } else if (Object.keys(mentions).length > 0) {
      targetID = Object.keys(mentions)[0];
    } else {
      return message.reply(
        "🙆 তাকে মনের কথা জানাতে চাও?\nদয়া করে কাউকে @মেনশন অথবা তার মেসেজে রিপ্লাই করো💋🫣!"
      );
    }

    if (targetID === senderID) {
      return message.reply("🙄সর গে 🤒 নিজেকে নিজে করা যায় না 🫣 মানে মনের কথা বলা যায় না 💋 ");
    }

    const waitMsg = await message.reply("⚛️ তোমাদের জন্য রোমান্টিক কার্ড তৈরি হচ্ছে... একটু অপেক্ষা করো 💖");

    try {
      const senderName = await usersData.getName(senderID) || "Sweetheart";
      const targetName = await usersData.getName(targetID) || "My Love";

      const getAvatarUrl = (uid) =>
        `https://graph.facebook.com/${uid}/picture?width=512&height=512&access_token=6628568379%7Cc1e620fa708a1d5696fb991c1bde5662`;

      const [avatar1Res, avatar2Res] = await Promise.all([
        axios.get(getAvatarUrl(senderID), { responseType: 'arraybuffer' }),
        axios.get(getAvatarUrl(targetID), { responseType: 'arraybuffer' })
      ]);

      const avatar1 = await loadImage(Buffer.from(avatar1Res.data));
      const avatar2 = await loadImage(Buffer.from(avatar2Res.data));

      const width = 1000;
      const height = 620;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext('2d');

      const bgGrad = ctx.createLinearGradient(0, 0, width, height);
      bgGrad.addColorStop(0, '#1a051d');
      bgGrad.addColorStop(0.35, '#4a0e36');
      bgGrad.addColorStop(0.7, '#7b113a');
      bgGrad.addColorStop(1, '#240726');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      const drawGlow = (x, y, radius, color) => {
        const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
        grad.addColorStop(0, color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
      };
      drawGlow(260, 290, 260, 'rgba(255, 77, 148, 0.28)');
      drawGlow(740, 290, 260, 'rgba(255, 117, 143, 0.28)');
      drawGlow(500, 120, 200, 'rgba(255, 215, 0, 0.14)');

      ctx.save();
      for (let i = 0; i < 45; i++) {
        const sx = (i * 197) % width;
        const sy = (i * 131) % height;
        const sr = (i % 4) + 1.5;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 215, 130, 0.45)' : 'rgba(255, 150, 190, 0.45)';
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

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

      ctx.save();
      drawRoundedRect(36, 36, width - 72, height - 72, 32);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();

      const borderGrad = ctx.createLinearGradient(0, 0, width, height);
      borderGrad.addColorStop(0, '#ffd700');
      borderGrad.addColorStop(0.5, '#ff758f');
      borderGrad.addColorStop(1, '#ffd700');
      ctx.lineWidth = 4;
      ctx.strokeStyle = borderGrad;
      ctx.stroke();
      ctx.restore();

      ctx.save();
      drawRoundedRect(50, 50, width - 100, height - 100, 24);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
      ctx.stroke();
      ctx.restore();

      ctx.save();
      const ribbonGrad = ctx.createLinearGradient(470, 36, 530, 36);
      ribbonGrad.addColorStop(0, 'rgba(255, 215, 0, 0.05)');
      ribbonGrad.addColorStop(0.5, 'rgba(255, 215, 0, 0.22)');
      ribbonGrad.addColorStop(1, 'rgba(255, 215, 0, 0.05)');
      ctx.fillStyle = ribbonGrad;
      ctx.fillRect(475, 36, 50, height - 72);

      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 4;
      ctx.fillStyle = 'rgba(255, 77, 109, 0.85)';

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
      ctx.fillStyle = '#ffd700';
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.shadowColor = 'rgba(255, 77, 148, 0.8)';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#ffe5ec';
      ctx.font = 'bold 34px Sans-Serif';
      ctx.fillText('✨ SPECIAL LOVE GIFT CARD ✨', width / 2, 108);

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffd166';
      ctx.font = 'italic 19px Sans-Serif';
      ctx.fillText('A Token of Pure Affection & Endless Memories', width / 2, 140);
      ctx.restore();

      const drawAvatar = (img, cx, cy, radius) => {
        ctx.save();
        ctx.shadowColor = '#ff4d6d';
        ctx.shadowBlur = 25;
        ctx.beginPath();
        ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2);
        const ringGrad = ctx.createLinearGradient(cx - radius, cy - radius, cx + radius, cy + radius);
        ringGrad.addColorStop(0, '#ffd700');
        ringGrad.addColorStop(0.5, '#ff4d6d');
        ringGrad.addColorStop(1, '#ffd700');
        ctx.fillStyle = ringGrad;
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, cx - radius, cy - radius, radius * 2, radius * 2);
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
        ctx.restore();
      };

      drawAvatar(avatar1, 255, 290, 95);
      drawAvatar(avatar2, 745, 290, 95);

      const drawHeart = (cx, cy, size) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.shadowColor = '#ff0a54';
        ctx.shadowBlur = 28;

        const heartGrad = ctx.createLinearGradient(0, -size, 0, size);
        heartGrad.addColorStop(0, '#ff758f');
        heartGrad.addColorStop(0.5, '#ff0a54');
        heartGrad.addColorStop(1, '#a4133c');

        ctx.fillStyle = heartGrad;
        ctx.beginPath();
        ctx.moveTo(0, size * 0.35);
        ctx.bezierCurveTo(-size * 1.1, -size * 0.55, -size * 0.55, -size * 1.25, 0, -size * 0.55);
        ctx.bezierCurveTo(size * 0.55, -size * 1.25, size * 1.1, -size * 0.55, 0, size * 0.35);
        ctx.closePath();
        ctx.fill();

        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#ffd700';
        ctx.stroke();
        ctx.restore();
      };

      drawHeart(500, 305, 68);

      const loveScore = Math.floor(Math.random() * 16) + 85;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px Sans-Serif';
      ctx.fillText(`${loveScore}%`, 500, 292);
      ctx.font = 'bold 12px Sans-Serif';
      ctx.fillStyle = '#ffe5ec';
      ctx.fillText('SOULMATES', 500, 310);
      ctx.restore();

      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = 'rgba(255, 215, 0, 0.65)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(362, 290);
      ctx.lineTo(422, 290);
      ctx.moveTo(578, 290);
      ctx.lineTo(638, 290);
      ctx.stroke();
      ctx.restore();

      const drawNamePlate = (name, cx, cy, label) => {
        const displayName = name.length > 18 ? name.slice(0, 17) + '…' : name;
        ctx.save();
        drawRoundedRect(cx - 145, cy - 22, 290, 44, 22);
        ctx.fillStyle = 'rgba(255, 20, 80, 0.35)';
        ctx.fill();
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = '#ffd166';
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 21px Sans-Serif';
        ctx.fillText(displayName, cx, cy + 7);

        ctx.fillStyle = '#ffb3c6';
        ctx.font = 'bold 13px Sans-Serif';
        ctx.fillText(label, cx, cy + 40);
        ctx.restore();
      };

      drawNamePlate(senderName, 255, 430, '💝 FROM');
      drawNamePlate(targetName, 745, 430, '💖 TO MY SPECIAL ONE');

      ctx.save();
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff0f3';
      ctx.font = 'italic 20px Sans-Serif';
      ctx.fillText('"Every moment with you feels like the sweetest gift of my life."', width / 2, 522);

      ctx.fillStyle = 'rgba(255, 215, 0, 0.85)';
      ctx.font = 'bold 15px Sans-Serif';
      ctx.fillText('🎁 OFFICIAL LOVE GIFT • GOAT-BOT V2 • CREATED BY 𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍', width / 2, 558);
      ctx.restore();

      const cacheDir = path.join(__dirname, 'cache');
      await fs.ensureDir(cacheDir);
      const outputPath = path.join(cacheDir, `lovegift_${senderID}_${targetID}_${Date.now()}.png`);
      const buffer = canvas.toBuffer('image/png');
      await fs.writeFile(outputPath, buffer);

    
      const loveMessages = [
        "তুমি কি আমার হবে!🌹\n একান্তই আমার😌",
        "তোমাকে দেখলে আমার হার্টবিট🦭 ফোরজি স্পিডে দৌড়ায়!🙈",
        "বিনা নোটিশে আমার হৃদয়ে ক্রাশ খাওয়ার জন্য ধন্যবাদ!🤭",
        "তুমি এমন এক ওয়াইফাই যার নেটওয়ার্ক ছাড়া আমার জীবন পুরো অফলাইন! 🛜😂",
        "সারাদিন তোমাকেই ভাবি, আর ভাবি কত ভাগ্য নিয়ে তুমি আমার চ্যাটে এলে! 🥰",
        "তুমি আমার জীবনের সেই অ্যালার্ম, যা ছাড়া আমার সকালের ঘুমই ভাঙে না! ⏰",
        "চাঁদ লুকিয়ে পড়েছে তোমাকে দেখবে বলে, আর আমি তো পাগল হয়ে গেছি তোমাকে পেয়ে! 🌙😘",
        "তুমি যদি ভুল করে আমার হয়ে যাও, প্রমিস লাইফটা ফুল রোমান্টিক মুভিতে কাটিয়ে দেবো! 🎬🍿"
      ];

      const randomMessage = loveMessages[Math.floor(Math.random() * loveMessages.length)];

      if (waitMsg?.messageID) {
        api.unsendMessage(waitMsg.messageID);
      }

      return message.reply(
        {
          body: `╭ 𝐋𝐎𝐕𝐄 𝐆𝐈𝐅𝐓 𝐂𝐀𝐑𝐃 ╮\n┃ 💖 𝐅𝐫𝐨𝐦: ${senderName}\n┃ 💝 𝐓𝐨: ${targetName}\n┃ 💞 𝐋𝐨𝐯𝐞 𝐌𝐚𝐭𝐜𝐡: ${loveScore}%\n╰───────────────╯\n${randomMessage}`,
          mentions: [
            { tag: senderName, id: senderID },
            { tag: targetName, id: targetID }
          ],
          attachment: fs.createReadStream(outputPath)
        },
        () => fs.unlinkSync(outputPath)
      );
    } catch (error) {
      console.error(error);
      if (waitMsg?.messageID) {
        api.unsendMessage(waitMsg.messageID);
      }
      return message.reply("❌ এহ্ বানাতে পারি নাই 😁।");
    }
  }
};
