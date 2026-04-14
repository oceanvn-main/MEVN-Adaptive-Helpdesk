const jwt = require('jsonwebtoken');

// Factory — receives userRepo so it works with any database strategy
module.exports = function createAuthMiddleware(userRepo) {

    // Protect routes — verify JWT token
    const protect = async (req, res, next) => {
        let token;

        // Check for token in Authorization header: "Bearer eyJhbG..."
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1]; // Get the token part
        }

        if (!token) {
            return res.status(401).json({ message: 'Not authorized — no token' });
        }

        try {
            // Verify token using the same secret that signed it
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Attach user to request via repository (works with Mongo or CouchDB)
            const user = await userRepo.findById(decoded.id);
            if (user) {
                // Remove password from req.user for security
                const { password, ...userWithoutPassword } = user.toObject ? user.toObject() : user; // ...collect everything that wasn't password
                req.user = userWithoutPassword;
            }
            next(); // Continue to the controller
        } catch (err) {
            return res.status(401).json({ message: 'Not authorized — invalid token' });
        }
    };

    // Role check — must be called AFTER protect
    const requireRole = (...roles) => {
        return (req, res, next) => { // Chain of responsibility pattern
            if (!roles.includes(req.user.role)) {
                return res.status(403).json({ message: `Role '${req.user.role}' not authorized` });
            }
            next(); // everything ok, pass to the next action
        };
    };

    return { protect, requireRole };
};
