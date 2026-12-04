import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { createHash } from 'crypto';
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

const getCloudinaryImage = async (publicId) => {
  try {
    return await cloudinary.api.resource(publicId, { resource_type: 'image' });
  } catch (error) {
    const statusCode = error?.error?.http_code || error?.http_code;
    if (statusCode === 404) return null;
    throw error;
  }
};

const uploadToCloudinary = async (file, contentHash) => {
  const publicId = `hostel-booking/${contentHash}`;
  const existingImage = await getCloudinaryImage(publicId);
  if (existingImage?.secure_url) return existingImage.secure_url;

  try {
    return await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: 'hostel-booking',
          public_id: contentHash,
          overwrite: false,
          resource_type: 'image',
        },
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
  } catch (error) {
    const imageUploadedInParallel = await getCloudinaryImage(publicId);
    if (imageUploadedInParallel?.secure_url) return imageUploadedInParallel.secure_url;
    throw error;
  }
};

export const processUploadedFile = async (reqFile, req) => {
  if (!reqFile) return null;

  const contentHash = createHash('sha256').update(reqFile.buffer).digest('hex');
  if (isCloudinaryConfigured()) {
    return uploadToCloudinary(reqFile, contentHash);
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'Image uploads are not configured on the backend. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in the deployment environment.'
    );
  }

  const filename = `file-${contentHash}${path.extname(reqFile.originalname).toLowerCase()}`;
  await fs.promises.mkdir(uploadDir, { recursive: true });
  try {
    await fs.promises.writeFile(path.join(uploadDir, filename), reqFile.buffer, { flag: 'wx' });
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
  }

  return `${req.protocol}://${req.get('host')}/uploads/${filename}`;
};
