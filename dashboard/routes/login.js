
const express = require("express");
const router = express.Router();

module.exports = function ({ unAuthenticated, isVerifyRecaptcha, Passport }) {
	router.get("/", unAuthenticated, (req, res) => {
		const redirect = req.query.redirect;

		req.session.redirectTo =
			typeof redirect === "string" &&
			redirect.startsWith("/") &&
			!redirect.startsWith("//")
				? redirect
				: "/";

		res.render("login");
	});

	router.post("/", unAuthenticated, async (req, res, next) => {
		try {
			const captchaResponse = req.body["g-recaptcha-response"];

			if (!await isVerifyRecaptcha(captchaResponse)) {
				return res.status(400).send({
					status: "error",
					errors: [{ msg: "Captcha không hợp lệ" }]
				});
			}

			Passport.authenticate("local", (err, user, info) => {
				if (err)
					return next(err);

				if (!user) {
					return res.status(400).send({
						status: "error",
						errors: [{ msg: info?.message || "Login failed" }]
					});
				}

				req.login(user, (loginErr) => {
					if (loginErr)
						return next(loginErr);

					const redirectLink = req.session.redirectTo || "/";
					delete req.session.redirectTo;

					req.session.save((sessionErr) => {
						if (sessionErr)
							return next(sessionErr);

						res.send({ redirectLink });
					});
				});
			})(req, res, next);
		}
		catch (err) {
			next(err);
		}
	});

	return router;
};
