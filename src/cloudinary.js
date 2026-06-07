// src/cloudinary.js — Chaanderalo
// Image upload to Cloudinary (unsigned preset)

const CLOUD_NAME    = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;   // devjvrkfq
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET; // chaanderalo_unsigned

/**
 * Upload a File to Cloudinary and return the secure URL.
 * NOTE: You must create an upload preset named "chaanderalo_unsigned"
 *       in your Cloudinary dashboard (Settings → Upload → Upload Presets → Add unsigned).
 *
 * @param {File}   file   - File from <input type="file">
 * @param {string} folder - Cloudinary folder (default: "chaanderalo")
 * @returns {Promise<string>} secure_url
 */
export async function uploadImage(file, folder = "chaanderalo") {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error("Cloudinary env vars missing. Check .env file.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);
  formData.append("folder", folder);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    { method: "POST", body: formData }
  );

  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.error?.message || "Cloudinary upload failed");
  }

  const data = await res.json();
  return data.secure_url;
}

/**
 * Auto-optimize a Cloudinary URL (resize + quality + format).
 * @param {string} url   - Original secure_url from Cloudinary
 * @param {number} width - Target width in pixels
 */
export function optimizeUrl(url, width = 400) {
  if (!url || !url.includes("cloudinary.com")) return url;
  return url.replace("/upload/", `/upload/w_${width},q_auto,f_auto/`);
}