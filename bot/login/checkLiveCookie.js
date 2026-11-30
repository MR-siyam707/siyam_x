
const axios = require("axios");

/**
 * Checks connectivity to Facebook without treating every network error
 * as proof that the account session is invalid.
 *
 * Returns:
 *   true  = request reached a response that indicates a session
 *   false = session appears invalid
 *   null  = unable to determine due to network/server error
 */
module.exports = async function (cookie, userAgent) {
	if (!cookie || typeof cookie !== "string")
		return false;

	try {
		const response = await axios({
			url: "https://mbasic.facebook.com/settings",
			method: "GET",
			headers: {
				cookie,
				"user-agent": userAgent || "Mozilla/5.0",
				accept: "text/html,application/xhtml+xml",
			},
			timeout: 15000,
			maxRedirects: 5,
			validateStatus: () => true
		});

		if (response.status >= 500 || response.status === 429)
			return null;

		const html = typeof response.data === "string" ? response.data : "";

		if (
			html.includes("/login/") ||
			html.includes("checkpoint") ||
			response.status === 401 ||
			response.status === 403
		)
			return false;

		if (response.status >= 200 && response.status < 400)
			return true;

		return null;
	}
	catch (error) {
		// Network failures are not evidence of an expired session.
		return null;
	}
};
