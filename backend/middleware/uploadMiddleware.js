import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';
import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '../uploads');

const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
  };
  const extension = path.extname(file.originalname).toLowerCase();

  if (allowedMimeTypes[extension] === file.mimetype) {
    cb(null, true);
  } else {
    const error = new Error('Only JPEG, PNG, WEBP, or SVG images are allowed.');
    error.statusCode = 400;
    cb(error, false);
  }
};

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
  fileFilter,
});

const uploadToCloudinary = (file) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: 'hostel-booking', resource_type: 'image' },
      (error, result) => {
        if (error) {
          reject(error);
          return;
        }
        if (!result?.secure_url) {
          reject(new Error('Cloudinary did not return an image URL.'));
          return;
        }
        resolve(result.secure_url);
      }
    );

    stream.on('error', reject);
    stream.end(file.buffer);
  });

export const processUploadedFile = async (reqFile, req) => {
  if (!reqFile) return null;

  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(reqFile);
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Image uploads are not configured on the backend. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in the deployment environment.'
    );
  }

  const filename = `file-${randomUUID()}${path.extname(reqFile.originalname).toLowerCase()}`;
  await fs.promises.mkdir(uploadDir, { recursive: true });
  await fs.promises.writeFile(path.join(uploadDir, filename), reqFile.buffer, { flag: 'wx' });

  return `${req.protocol}://${req.get('host')}/uploads/${filename}`;
};
