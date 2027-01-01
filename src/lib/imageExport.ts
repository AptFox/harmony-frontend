/** Waits until the page's fonts and the element's images have loaded, so the capture doesn't miss them. */
async function waitForContentToLoad(element: HTMLElement) {
  await document.fonts.ready;
  const images = Array.from(element.querySelectorAll('img'));
  await Promise.all(images.map((image) => image.decode().catch(() => {})));
}

/** Captures a rendered element as a PNG. The only place the image library is used, so it can be swapped here. */
export async function captureElementAsPng(
  element: HTMLElement,
  scale: number
): Promise<Blob> {
  await waitForContentToLoad(element);
  const { snapdom } = await import('@zumer/snapdom');
  const capture = await snapdom(element, { scale, embedFonts: true });
  return capture.toBlob({ format: 'png' });
}

/** Saves an image to the device by clicking a temporary download link. */
export function downloadImage(image: Blob, fileName: string) {
  const imageUrl = URL.createObjectURL(image);
  const link = document.createElement('a');
  link.href = imageUrl;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(imageUrl);
}

/** Wraps an image in a File so the share menu can attach it. */
function toImageFile(image: Blob, fileName: string): File {
  return new File([image], fileName, { type: image.type || 'image/png' });
}

/** Whether this browser's share menu can send an image file. */
export function canShareImage(image: Blob, fileName: string): boolean {
  if (typeof navigator.canShare !== 'function') return false;
  return navigator.canShare({ files: [toImageFile(image, fileName)] });
}

/** Opens the device's share menu with the image attached. */
export async function shareImage(
  image: Blob,
  fileName: string,
  title: string
): Promise<void> {
  await navigator.share({ title, files: [toImageFile(image, fileName)] });
}
