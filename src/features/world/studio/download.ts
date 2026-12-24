/** Saves a file the person made, a photo or a video, through the browser's own download. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  // The browser has the file once the click is handled; the address is only needed until then.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
