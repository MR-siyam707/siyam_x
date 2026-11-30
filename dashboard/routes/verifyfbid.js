const express = require("express");
const router = express.Router();
const { findUid, getText } = global.utils;

module.exports = function ({
	isAuthenticated,
	randomNumberApikey,
	expireVerifyCode,
	isVerifyRecaptcha,
	dashBoardData,
	api,
	createLimiter,
	config
}) {
	const saveSession = (req) => new Promise((resolve, reject) => {
		req.session.save(err => err ? reject(err) : resolve());
	});

	router
		.get("/", isAuthenticated, (req, res) => {
			req.session.redirectTo =
				typeof req.query.redirect === "string" &&
				req.query.redirect.startsWith("/") &&
				!req.query.redirect.startsWith("//")
					? req.query.redirect
					: "/dashboard";

			res.render("verifyfbid");
		})

		.get("/submit-code", isAuthenticated, (req, res) => {
			const pending = req.session.waitVerify;

			if (!pending || pending.expiresAt <= Date.now())
				return res.redirect("/verifyfbid");

			res.render("verifyfbid-submit-code");
		})

		.post("/", isAuthenticated, createLimiter(1000 * 60 * 5, 10), async (req, res) => {
			try {
				if (!await isVerifyRecaptcha(req.body["g-recaptcha-response"]))
					return res.status(400).json({
						errors: [{ msg: "Recaptcha is not correct" }]
					});

				if (!api)
					return res.status(503).json({
						errors: [{ msg: "Bot is currently unavailable" }]
					});

				let { fbid } = req.body;

				if (typeof fbid !== "string" || !fbid.trim())
					return res.status(400).json({
						errors: [{ msg: "Please enter Facebook ID or profile URL" }]
					});

				fbid = fbid.trim();

				try {
					if (!/^\d+$/.test(fbid))
						fbid = await findUid(fbid);

					if (!fbid || !/^\d+$/.test(String(fbid)))
						throw new Error("Invalid ID");
				}
				catch (e) {
					return res.status(400).json({
						errors: [{ msg: "Facebook ID or profile URL does not exist" }]
					});
				}

				const code = randomNumberApikey(6);

				req.session.waitVerify = {
					fbid: String(fbid),
					code,
					email: req.user.email,
					expiresAt: Date.now() + expireVerifyCode
				};

				await saveSession(req);

				try {
					await api.sendMessage(
						getText(
							"verifyfbid",
							"sendCode",
							code,
							config.dashBoard.expireVerifyCode / 60000,
							global.GoatBot.config.language
						),
						fbid
					);
				}
				catch (e) {
					delete req.session.waitVerify;
					await saveSession(req).catch(() => {});

					const msg = e.blockedAction
						? "Bot is currently blocked from sending messages. Please try again later."
						: "Unable to send verification code. Please check your message request settings.";

					return res.status(400).json({
						status: "error",
						errors: [{ msg }],
						message: msg
					});
				}

				return res.json({
					status: "success",
					message: "Verification code has been sent. Please check your messages."
				});
			}
			catch (err) {
				console.error("Verify FBID error:", err);
				return res.status(500).json({
					errors: [{ msg: "Internal server error" }]
				});
			}
		})

		.post(
			"/submit-code",
			isAuthenticated,
			createLimiter(1000 * 60 * 5, 20),
			async (req, res) => {
				try {
					const pending = req.session.waitVerify;

					if (!pending || pending.expiresAt <= Date.now()) {
						delete req.session.waitVerify;
						await saveSession(req).catch(() => {});
						return res.status(400).json({
							msg: "Verification code expired. Please try again."
						});
					}

					if (pending.email !== req.user.email)
						return res.status(403).json({
							msg: "Verification session mismatch."
						});

					const { code } = req.body;

					if (typeof code !== "string" || code !== pending.code)
						return res.status(400).json({
							msg: "Invalid verification code."
						});

					const user = await dashBoardData.get(req.user.email);

					if (!user)
						return res.status(404).json({
							msg: "User not found."
						});

					const fbid = pending.fbid;

					await dashBoardData.set(req.user.email, {
						facebookUserID: fbid
					});

					delete req.session.waitVerify;
					await saveSession(req);

					console.log(`User ${user.email} verified Facebook ID`);

					req.flash("success", {
						msg: "Facebook ID verification successful."
					});

					return res.json({
						status: "success",
						message: "Facebook ID verification successful.",
						redirectLink: req.session.redirectTo || "/dashboard"
					});
				}
				catch (err) {
					console.error("Verify FBID submit error:", err);
					return res.status(500).json({
						msg: "Internal server error"
					});
				}
			}
		);

	return router;
};
