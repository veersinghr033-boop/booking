import cloudinary, { isCloudinaryConfigured } from '../config/cloudinary.js';
import Hostel from '../models/Hostel.js';
import Room from '../models/Room.js';
import User from '../models/User.js';

export const getManagedPublicId = (imageUrl, cloudName = cloudinary.config().cloud_name) => {
  let url;
  try {
    url = new URL(imageUrl);
  } catch {
    return null;
  }

  const pathParts = url.pathname.split('/').filter(Boolean);
  const uploadIndex = pathParts.indexOf('upload');
  if (
    url.hostname !== 'res.cloudinary.com' ||
    pathParts[0] !== cloudName ||
    uploadIndex < 0
  ) {
    return null;
  }

  const folderIndex = pathParts.indexOf('hostel-booking', uploadIndex + 1);
  if (folderIndex < 0) return null;

  const assetParts = pathParts.slice(folderIndex);
  const lastPart = assetParts[assetParts.length - 1];
  assetParts[assetParts.length - 1] = lastPart.replace(/\.[^.]+$/, '');
  return assetParts.join('/');
};

export const deleteCloudinaryImageIfUnused = async (
  imageUrl,
  { hostelId, sameHostelHasAnotherReference = false } = {}
) => {
  if (!isCloudinaryConfigured() || sameHostelHasAnotherReference) return false;

  const publicId = getManagedPublicId(imageUrl);
  if (!publicId) return false;

  const hostelFilter = { images: imageUrl };
  if (hostelId) hostelFilter._id = { $ne: hostelId };

  const [hostelReference, roomReference, userReference] = await Promise.all([
    Hostel.exists(hostelFilter),
    Room.exists({ images: imageUrl }),
    User.exists({ avatar: imageUrl }),
  ]);
  if (hostelReference || roomReference || userReference) return false;

  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true,
  });
  if (result.result === 'ok') return true;
  if (result.result === 'not found') return false;

  throw new Error(`Cloudinary could not delete image: ${result.result || 'unknown result'}`);
};
