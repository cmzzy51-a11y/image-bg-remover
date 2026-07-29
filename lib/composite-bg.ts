export async function compositeBackground(
  foregroundBlob: Blob,
  bgColor: string | null
): Promise<Blob> {
  if (!bgColor) return foregroundBlob;

  const img = await createImageBitmap(foregroundBlob);
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob!), "image/png");
  });
}

export async function fetchWithProgress(
  url: string,
  body: FormData,
  onProgress?: (pct: number) => void
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", url);
    const token = localStorage.getItem("token");
    if (token) xhr.setRequestHeader("Authorization", `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 50));
    };

    xhr.onprogress = () => onProgress?.(75);

    xhr.onload = () => {
      if (xhr.status === 200) {
        onProgress?.(100);
        resolve(xhr.response);
      } else {
        try {
          const err = JSON.parse(xhr.responseText);
          reject(new Error(err.error || "Processing failed"));
        } catch {
          reject(new Error(`HTTP ${xhr.status}`));
        }
      }
    };

    xhr.onerror = () => reject(new Error("Network error"));
    xhr.responseType = "blob";
    xhr.send(body);
  });
}

export const PRESET_COLORS = [
  { name: "None", value: null },
  { name: "White", value: "#FFFFFF" },
  { name: "Black", value: "#000000" },
  { name: "Gray", value: "#9CA3AF" },
  { name: "Blue", value: "#3B82F6" },
  { name: "Green", value: "#22C55E" },
  { name: "Red", value: "#EF4444" },
  { name: "Purple", value: "#A855F7" },
  { name: "Orange", value: "#F97316" },
  { name: "Pink", value: "#EC4899" },
  { name: "Yellow", value: "#EAB308" },
] as const;
