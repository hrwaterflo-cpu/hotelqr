export function isValidImageDataUrl(value: string): boolean {
  return (
    value.length <= 1_500_000 &&
    /^data:image\/(png|jpeg|webp);base64,/.test(value)
  );
}
