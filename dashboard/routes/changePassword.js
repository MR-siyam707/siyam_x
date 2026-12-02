
const bcrypt = require("bcrypt");
const express = require("express");
const router = express.Router();

module.exports = function ({
	isAuthenticated,
	isVerifyRecaptcha,
	dashBoardData
}) {
	router.get("/", isAuthenticated, (req, res, next) => {
		try {
			res.render("change-password");
		}
		catch (err) {
			next(err);
		}
	});

	router.post("/", isAuthenticated, async (req, res, next) => {
		try {
			if (!await isVerifyRecaptcha(req.body["g-recaptcha-response"]))
				return res.status(400).json({
					status: "error",
					error: "CAPTCHA_IS_NOT_VERIFIED",
					message: "Captcha không hợp lệ"
				});

			const { oldassword, password, password_confirmation } = req.body;

			if (
				typeof oldassword !== "string" ||
				typeof password !== "string" ||
				typeof password_confirmation !== "string"
			)
				return res.status(400).json({
					status: "error",
					error: "INVALID_INPUT",
					message: "Thông tin không hợp lệ"
				});

			if (!req.user?.password || !await bcrypt.compare(oldassword, req.user.password))
				return res.status(400).json({
					status: "error",
					error: "OLDASSWORD_IS_NOT_CORRECT",
					message: "Mật khẩu cũ không đúng"
				});

			if (password !== password_confirmation)
				return res.status(400).json({
					status: "error",
					error: "PASSWORD_IS_NOT_MATCH",
					message: "Mật khẩu không khớp"
				});

			if (password.length < 6 || password.length > 128)
				return res.status(400).json({
					status: "error",
					error: "PASSWORD_IS_NOT_ENOUGH",
					message: "Mật khẩu phải có ít nhất 6 ký tự"
				});

			const hashPassword = await bcrypt.hash(password, 10);

			await dashBoardData.set(req.user.email, {
				password: hashPassword
			});

			req.user.password = hashPassword;

			req.flash("success", {
				msg: "Đã thay đổi mật khẩu thành công"
			});

			return res.send({ status: "success" });
		}
		catch (err) {
			next(err);
		}
	});

	return router;
};
