// Makes a phone screenshot small enough to send on a weak connection (and
// under the server's upload limit). Also turns HEIC into JPEG where the
// browser can read it.

const MAX_SIDE = 2000;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export async function shrinkImage(file: File): Promise<File | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.85));
    if (!blob) throw new Error("no blob");
    return new File([blob], "screenshot.jpg", { type: "image/jpeg" });
  } catch {
    // The browser can't read it: send it untouched if the server would take it.
    return file.type === "image/heic" && file.size <= MAX_UPLOAD_BYTES ? file : null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
