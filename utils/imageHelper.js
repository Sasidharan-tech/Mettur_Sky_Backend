import fs from 'fs';
import path from 'path';

export const saveBase64Image = (base64Str, productId, uploadsDir) => {
  if (!base64Str || typeof base64Str !== 'string' || !base64Str.startsWith('data:image')) {
    return base64Str;
  }

  try {
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const match = base64Str.match(/^data:image\/([a-zA-Z0-9]+);base64,(.+)$/);
    if (!match) return base64Str;

    const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
    const base64Data = match[2];
    const cleanId = String(productId || Date.now()).replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `img_${Date.now()}_${cleanId}.${ext}`;
    const filePath = path.join(uploadsDir, fileName);

    fs.writeFileSync(filePath, Buffer.from(base64Data, 'base64'));
    return `/uploads/${fileName}`;
  } catch (err) {
    console.error('Failed to save base64 image:', err);
    return base64Str;
  }
};
