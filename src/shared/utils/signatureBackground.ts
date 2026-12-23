/** Retain dark signature ink as black with soft edges on a transparent background. */
export const removeSignatureBackground = (pixels: Uint8ClampedArray) => {
  for (let index = 0; index < pixels.length; index += 4) {
    // The brightest channel suppresses coloured security patterns, including pink paper.
    const brightness = Math.max(pixels[index], pixels[index + 1], pixels[index + 2]);
    const opacity = Math.round(Math.max(0, Math.min(1, (155 - brightness) / 80)) * 255);
    pixels[index] = 0;
    pixels[index + 1] = 0;
    pixels[index + 2] = 0;
    pixels[index + 3] = Math.min(pixels[index + 3], opacity);
  }
};
