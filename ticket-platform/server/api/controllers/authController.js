const jwt = require('jsonwebtoken');
const UserDTO = require('../../dto/UserDTO');

// Helper — generate JWT token
const generateToken = (user) => {
    return jwt.sign(
        { id: user._id, name: user.name, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
};

// Controller factory — receives a repository, returns controller functions
module.exports = function createAuthController(userRepo) {

    // POST /api/auth/register
    const register = async (req, res) => {
        try {
            const { name, email, password, role } = req.body;

            // Check if user already exists via repository
            const existingUser = await userRepo.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ message: 'Email already registered' });
            }

            // Create user via repository (password hashed by pre-save hook in Mongoose)
            // Role forced to 'viewer' — only admins can promote via Admin Panel
            const user = await userRepo.create({ name, email, password, role: 'viewer' });

            res.status(201).json(UserDTO.withToken(user, generateToken(user)));
        } catch (err) {
            res.status(400).json({ message: err.message });
        }
    };

    // POST /api/auth/login
    const login = async (req, res) => {
        try {
            const { email, password } = req.body;

            // Find user via repository
            const user = await userRepo.findOne({ email });
            if (!user) {
                return res.status(401).json({ message: 'Invalid email or password' });
            }

            // Check password (matchPassword is on the Mongoose document)
            const isMatch = await user.matchPassword(password);
            if (!isMatch) {
                return res.status(401).json({ message: 'Invalid email or password' });
            }

            res.json(UserDTO.withToken(user, generateToken(user)));
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // GET /api/auth/me
    const getMe = async (req, res) => {
        res.json(UserDTO.fromDoc(req.user));
    };

    return { register, login, getMe };
};
