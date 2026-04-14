// User Management Controller — admin-only CRUD for users
// Allows admins to list users, update roles, and delete accounts
const UserDTO = require('../../dto/UserDTO');

module.exports = function createUserController(userRepo) {

    // GET /api/users — list all users (admin only)
    const list_users = async (req, res) => {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({ message: 'Admin access required' });
            }

            const users = await userRepo.find({}, {
                sort: { createdAt: -1 },
                limit: 100
            });

            // Strip passwords from response via DTO
            res.json(UserDTO.fromArray(users));
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // PUT /api/users/:userId/role — update user role (admin only)
    const update_role = async (req, res) => {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({ message: 'Admin access required' });
            }

            const { role } = req.body;
            const validRoles = ['admin', 'agent', 'viewer'];
            if (!validRoles.includes(role)) {
                return res.status(400).json({ message: `Invalid role. Must be: ${validRoles.join(', ')}` });
            }

            // Prevent admin from demoting themselves
            if (String(req.user._id) === req.params.userId) {
                return res.status(400).json({ message: 'Cannot change your own role' });
            }

            const updated = await userRepo.updateById(req.params.userId, { role });
            if (!updated) {
                return res.status(404).json({ message: 'User not found' });
            }

            res.json(UserDTO.fromDoc(updated));
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // DELETE /api/users/:userId — delete user (admin only)
    const delete_user = async (req, res) => {
        try {
            if (req.user.role !== 'admin') {
                return res.status(403).json({ message: 'Admin access required' });
            }

            // Prevent self-deletion
            if (String(req.user._id) === req.params.userId) {
                return res.status(400).json({ message: 'Cannot delete your own account' });
            }

            await userRepo.deleteById(req.params.userId);
            res.json({ message: 'User deleted' });
        } catch (err) {
            res.status(500).json({ message: err.message });
        }
    };

    // PUT /api/users/me — update own profile (any authenticated user)
    const update_profile = async (req, res) => {
        try {
            const userId = req.user._id; // req.user is set by the protect middleware after JWT
            const { name, email, currentPassword, newPassword, avatar } = req.body;

            // Find the full user document (with password)
            const user = await userRepo.findById(userId);
            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }

            // If changing password, verify current password first
            if (newPassword) {
                if (!currentPassword) {
                    return res.status(400).json({ message: 'Current password is required to set a new password' });
                }
                const isMatch = await user.matchPassword(currentPassword);
                if (!isMatch) {
                    return res.status(401).json({ message: 'Current password is incorrect' });
                }
                if (newPassword.length < 6) {
                    return res.status(400).json({ message: 'New password must be at least 6 characters' });
                }
                // Set password on the Mongoose document so pre-save hook hashes it
                user.password = newPassword;
            }

            // Update name if provided (email is NOT editable — it's the login identity)
            if (name && name.trim()) user.name = name.trim(); //update if name is provided and not empty
            if (typeof avatar === 'string') user.avatar = avatar;

            // Save triggers pre('save') hook for password hashing
            await user.save();

            res.json(UserDTO.fromDoc(user));
        } catch (err) {
            if (err.code === 11000) {
                return res.status(400).json({ message: 'Email already in use' });
            }
            res.status(500).json({ message: err.message });
        }
    };

    return { list_users, update_role, delete_user, update_profile };
};
