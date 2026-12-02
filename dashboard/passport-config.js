
const LocalStrategy = require("passport-local").Strategy;

module.exports = function (Passport, db, bcrypt) {
	Passport.serializeUser((user, done) => {
		done(null, user.email);
	});

	Passport.deserializeUser(async (email, done) => {
		try {
			const user = await db.get(email);

			if (!user)
				return done(null, false);

			done(null, user);
		}
		catch (err) {
			done(err);
		}
	});

	Passport.use(new LocalStrategy({
		usernameField: "username",
		passwordField: "password",
		passReqToCallback: true
	}, async function (req, email, password, done) {
		try {
			if (!email || !password)
				return done(null, false, {
					message: "Email এবং password দিতে হবে"
				});

			const user = await db.get(email);

			if (!user)
				return done(null, false, {
					message: "Email không tồn tại"
				});

			if (!user.password)
				return done(null, false, {
					message: "Địa chỉ email hoặc mật khẩu không đúng"
				});

			const isMatch = await bcrypt.compare(password, user.password);

			if (!isMatch)
				return done(null, false, {
					message: "Địa chỉ email hoặc mật khẩu không đúng"
				});

			if (req.body.remeber)
				req.session.cookie.maxAge = 30 * 24 * 60 * 60 * 1000;
			else
				req.session.cookie.maxAge = 7 * 24 * 60 * 60 * 1000;

			return done(null, user);
		}
		catch (err) {
			return done(err);
		}
	}));
};
