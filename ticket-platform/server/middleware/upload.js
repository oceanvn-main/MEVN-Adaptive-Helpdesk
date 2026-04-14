// Upload Middleware — uses Multer for file upload handling
// Stores images to /uploads/ directory with unique filenames
// Validates: max 5MB, only image types (jpg, png, gif, webp)

const multer = require('multer');
const path = require('path');

// Disk storage — files saved to /uploads/ directory
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, '..', 'uploads'));  // server/uploads/
    },
    filename: (req, file, cb) => {
        // Unique name: timestamp-random.ext (avoids collisions)
        const uniqueName = Date.now() + '-' + Math.round(Math.random() * 1E6);
        cb(null, uniqueName + path.extname(file.originalname)); // first param for error, second for success
    }
});

// File filter — only allow image types
const fileFilter = (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extOk = allowedTypes.test(path.extname(file.originalname).toLowerCase()); // Name. Anyone can change
    const mimeOk = allowedTypes.test(file.mimetype.split('/')[1]); // Multipurpose Internet Mail Extensions. The actual file content (OS/Browser)

    if (extOk && mimeOk) {
        cb(null, true);   // accept file
    } else {
        cb(new Error('Only image files are allowed (jpg, png, gif, webp)'), false);
    }
};

// Create multer instance with config
const upload = multer({
    storage, // Where + Name
    limits: { fileSize: 5 * 1024 * 1024 },  // 5MB max
    fileFilter // Type
});

module.exports = upload; // Make upload object available to other file
