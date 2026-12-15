/**
 * Tích hợp Upload ảnh trực tiếp lên Cloudinary (Unsigned Upload Preset)
 * Giúp chuyển ảnh người dùng tải lên thành link CDN gọn nhẹ, không làm nặng database Supabase.
 */

export interface CloudinaryConfig {
  cloudName: string;
  uploadPreset: string;
}

export function getCloudinaryConfig(): CloudinaryConfig {
  const envCloud = (import.meta as any).env?.PUBLIC_CLOUDINARY_CLOUD_NAME || '';
  const envPreset = (import.meta as any).env?.PUBLIC_CLOUDINARY_UPLOAD_PRESET || '';

  if (typeof window !== 'undefined') {
    const localCloud = localStorage.getItem('cfg_cloudinary_cloud_name');
    const localPreset = localStorage.getItem('cfg_cloudinary_upload_preset');
    if (localCloud && localPreset) {
      return { cloudName: localCloud, uploadPreset: localPreset };
    }
  }

  return {
    cloudName: envCloud || '',
    uploadPreset: envPreset || '',
  };
}

export function isCloudinaryConfigured(): boolean {
  const cfg = getCloudinaryConfig();
  return (
    Boolean(cfg.cloudName && cfg.uploadPreset) &&
    cfg.cloudName !== 'your-cloud-name' &&
    cfg.uploadPreset !== 'your-unsigned-preset'
  );
}

/**
 * Đưa ảnh (Blob hoặc DataURL) lên Cloudinary. Trả về secure_url nếu thành công,
 * hoặc null nếu chưa cấu hình / mất mạng (để fallback sang WebP nén cục bộ).
 */
export async function uploadImageToCloudinary(fileOrDataUrl: Blob | string): Promise<string | null> {
  if (!isCloudinaryConfigured()) return null;

  const { cloudName, uploadPreset } = getCloudinaryConfig();
  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;

  try {
    const formData = new FormData();
    formData.append('upload_preset', uploadPreset);
    formData.append('folder', 'nhat-ky-xuan-huong');

    if (typeof fileOrDataUrl === 'string') {
      formData.append('file', fileOrDataUrl);
    } else {
      formData.append('file', fileOrDataUrl, `ky-uc-${Date.now()}.webp`);
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      console.warn('Cloudinary upload failed with status:', res.status);
      return null;
    }

    const data = await res.json();
    return typeof data?.secure_url === 'string' ? data.secure_url : null;
  } catch (err) {
    console.warn('Không thể kết nối Cloudinary:', err);
    return null;
  }
}
