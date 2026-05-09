// Cloudinary 이미지 업로드 (unsigned)
export const CLOUDINARY = {
  cloudName: "dkifrgwde",
  uploadPreset: "bacodi01",
  uploadUrl: "https://api.cloudinary.com/v1_1/dkifrgwde/image/upload"
};

export async function uploadImage(file, options = {}) {
  if (!file) throw new Error("파일이 선택되지 않았습니다.");
  if (file.size > 5 * 1024 * 1024) {
    throw new Error("파일 크기는 5MB 이하여야 합니다.");
  }
  if (!file.type.startsWith("image/")) {
    throw new Error("이미지 파일만 업로드 가능합니다.");
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY.uploadPreset);
  if (options.folder) formData.append("folder", options.folder);

  const res = await fetch(CLOUDINARY.uploadUrl, {
    method: "POST",
    body: formData
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Cloudinary 업로드 실패: ${res.status} ${text}`);
  }

  const data = await res.json();
  return {
    url: data.secure_url,
    publicId: data.public_id,
    width: data.width,
    height: data.height
  };
}
