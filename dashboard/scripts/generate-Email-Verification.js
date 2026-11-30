const config = global.GoatBot?.config || {};

function escapeHTML(value) {
	return String(value ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

module.exports = (code, text) => {
	const expireMinutes = Number(config.dashBoard?.expireVerifyCode) > 0
		? Math.ceil(config.dashBoard.expireVerifyCode / 60000)
		: 5;

	const safeCode = escapeHTML(code);
	const safeText = escapeHTML(text || "Enter this verification code in field:");

	return `<!DOCTYPE html>
<html lang="en">
<head>
	<meta charset="UTF-8">
	<meta name="viewport" content="width=device-width, initial-scale=1.0">
	<title>Verification Code</title>
</head>
<body style="margin:0;padding:0;background-color:#f5f6f8;font-family:Arial,sans-serif;">
	<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;background-color:#f5f6f8;">
		<tr>
			<td align="center" style="padding:30px 15px;">
				<table role="presentation" cellpadding="0" cellspacing="0" width="600" style="max-width:600px;width:100%;background:#ffffff;border-radius:12px;">
					<tr>
						<td align="center" style="padding:30px 20px 10px;">
							<h2 style="margin:0;color:#333333;font-size:24px;font-weight:600;">Your Verification Code</h2>
						</td>
					</tr>
					<tr>
						<td align="center" style="padding:10px 20px;">
							<p style="margin:0;color:#555555;font-size:16px;line-height:26px;">
								This code expires in ${expireMinutes} minutes.
							</p>
							<p style="margin:0;color:#555555;font-size:16px;line-height:26px;">
								Mã xác thực có hiệu lực trong ${expireMinutes} phút.
							</p>
						</td>
					</tr>
					<tr>
						<td align="center" style="padding:15px 20px;">
							<p style="margin:0;color:#555555;font-size:16px;line-height:24px;">
								${safeText}
							</p>
						</td>
					</tr>
					<tr>
						<td align="center" style="padding:20px;">
							<div style="display:inline-block;background:#eeeeee;border-radius:12px;padding:20px 30px;color:#222222;font-size:32px;font-weight:bold;letter-spacing:8px;">
								${safeCode}
							</div>
						</td>
					</tr>
					<tr>
						<td align="center" style="padding:15px 20px 30px;">
							<p style="margin:0;color:#777777;font-size:14px;line-height:24px;">
								If you did not request this code, ignore this email.
							</p>
							<p style="margin:0;color:#777777;font-size:14px;line-height:24px;">
								Nếu bạn không thực hiện hành động này, hãy bỏ qua email.
							</p>
						</td>
					</tr>
				</table>
			</td>
		</tr>
	</table>
</body>
</html>`;
};
