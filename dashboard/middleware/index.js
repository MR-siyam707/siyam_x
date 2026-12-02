
const { threadsData } = global.db;

function isPostMethod(req) {
	return req.method === "POST";
}

function sendPermissionDenied(res, message) {
	return res.status(401).send({
		status: "error",
		error: "PERMISSION_DENIED",
		message
	});
}

module.exports = function (checkAuthConfigDashboardOfThread) {
	return {
		isAuthenticated(req, res, next) {
			if (req.isAuthenticated())
				return next();

			if (isPostMethod(req))
				return sendPermissionDenied(res, "Bạn chưa đăng nhập");

			req.flash("errors", { msg: "You must be logged in" });

			const redirect = encodeURIComponent(req.originalUrl);
			return res.redirect(`/login?redirect=${redirect}`);
		},

		unAuthenticated(req, res, next) {
			if (!req.isAuthenticated())
				return next();

			if (isPostMethod(req))
				return sendPermissionDenied(res, "Đã xảy ra lỗi");

			return res.redirect("/");
		},

		isVeryfiUserIDFacebook(req, res, next) {
			if (req.user && req.user.facebookUserID)
				return next();

			if (isPostMethod(req))
				return sendPermissionDenied(res, "Bạn chưa xác thực id Facebook");

			req.flash("errors", {
				msg: "Bạn cần phải xác thực id facebook trước khi thực hiện hành động này"
			});

			const redirect = encodeURIComponent(req.originalUrl);
			return res.redirect(`/verifyfbid?redirect=${redirect}`);
		},

		isWaitVerifyAccount(req, res, next) {
			const pending = req.session?.waitVerifyAccount;

			if (
				pending &&
				pending.email &&
				pending.code &&
				pending.password &&
				(!pending.expiresAt || Date.now() <= pending.expiresAt)
			)
				return next();

			if (pending)
				delete req.session.waitVerifyAccount;

			if (isPostMethod(req))
				return sendPermissionDenied(res, "Đã xảy ra lỗi, vui lòng thử lại");

			return res.redirect("/register");
		},

		async checkHasAndInThread(req, res, next) {
			try {
				if (!req.user || !req.user.facebookUserID)
					return sendPermissionDenied(res, "Bạn chưa xác thực id Facebook");

				const userID = req.user.facebookUserID;
				const threadID = isPostMethod(req)
					? req.body?.threadID
					: req.params?.threadID;

				if (!threadID)
					return sendPermissionDenied(res, "Thread ID không hợp lệ");

				const threadData = await threadsData.get(threadID);

				if (!threadData) {
					if (isPostMethod(req))
						return sendPermissionDenied(res, "Không tìm thấy nhóm này");

					req.flash("errors", { msg: "Thread not found" });
					return res.redirect("/dashboard");
				}

				if (!Array.isArray(threadData.members)) {
					if (isPostMethod(req))
						return sendPermissionDenied(res, "Dữ liệu thành viên nhóm không hợp lệ");

					req.flash("errors", { msg: "Thread data invalid" });
					return res.redirect("/dashboard");
				}

				const findMember = threadData.members.find(
					m => m && m.userID == userID && m.inGroup === true
				);

				if (!findMember) {
					if (isPostMethod(req))
						return sendPermissionDenied(res, "Bạn không phải là thành viên nhóm này");

					req.flash("errors", { msg: "Bạn không ở trong nhóm chat này" });
					return res.redirect("/dashboard");
				}

				req.threadData = threadData;
				return next();
			}
			catch (err) {
				return next(err);
			}
		},

		async middlewareCheckAuthConfigDashboardOfThread(req, res, next) {
			try {
				const threadID = isPostMethod(req)
					? req.body?.threadID
					: req.params?.threadID;

				if (!threadID || !req.user || !req.user.facebookUserID)
					return sendPermissionDenied(res, "Thông tin không hợp lệ");

				if (
					typeof checkAuthConfigDashboardOfThread !== "function" ||
					!checkAuthConfigDashboardOfThread(
						threadID,
						req.user.facebookUserID
					)
				) {
					if (isPostMethod(req))
						return sendPermissionDenied(
							res,
							"Bạn không có quyền chỉnh sửa nhóm này"
						);

					req.flash("errors", {
						msg: "[!] Chỉ quản trị viên của nhóm chat hoặc những thành viên được cho phép mới có thể chỉnh sửa dashboard"
					});

					return res.redirect("/dashboard");
				}

				return next();
			}
			catch (err) {
				return next(err);
			}
		},

		async isAdmin(req, res, next) {
			try {
				const userID = req.user?.facebookUserID;
				const admins = global.GoatBot?.config?.adminBot;

				if (!userID || !Array.isArray(admins) || !admins.includes(userID)) {
					if (isPostMethod(req))
						return sendPermissionDenied(res, "Bạn không phải là admin của bot");

					req.flash("errors", { msg: "Bạn không phải là admin của bot" });
					return res.redirect("/dashboard");
				}

				return next();
			}
			catch (err) {
				return next(err);
			}
		}
	};
};
