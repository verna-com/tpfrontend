const acceptedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxFileBytes = 5 * 1024 * 1024;
const outputPixels = 256;

export type ProfileImageErrorCode = "unsupported" | "too-large" | "unreadable";

export class ProfileImageError extends Error {
  constructor(readonly code: ProfileImageErrorCode) {
    super(code);
    this.name = "ProfileImageError";
  }
}

function loadImage(source: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new ProfileImageError("unreadable"));
    image.src = source;
  });
}

/**
 * Turns a picked file into a small square data URL for the profile avatar.
 * The browser-only canvas keeps the persisted photo well inside localStorage
 * limits instead of storing the original multi-megabyte file.
 */
export async function profileImageFromFile(file: File): Promise<string> {
  if (!acceptedTypes.has(file.type)) {
    throw new ProfileImageError("unsupported");
  }
  if (file.size > maxFileBytes) {
    throw new ProfileImageError("too-large");
  }

  const source = URL.createObjectURL(file);
  try {
    const image = await loadImage(source);
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    const edge = Math.min(width, height);
    if (!edge) throw new ProfileImageError("unreadable");

    const canvas = document.createElement("canvas");
    canvas.width = outputPixels;
    canvas.height = outputPixels;
    const context = canvas.getContext("2d");
    if (!context) throw new ProfileImageError("unreadable");

    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    // JPEG has no alpha channel; fill white so transparent PNGs stay clean.
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, outputPixels, outputPixels);
    context.drawImage(
      image,
      (width - edge) / 2,
      (height - edge) / 2,
      edge,
      edge,
      0,
      0,
      outputPixels,
      outputPixels,
    );
    return canvas.toDataURL("image/jpeg", 0.86);
  } catch (error) {
    throw error instanceof ProfileImageError
      ? error
      : new ProfileImageError("unreadable");
  } finally {
    URL.revokeObjectURL(source);
  }
}
