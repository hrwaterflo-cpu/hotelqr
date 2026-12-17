export function isValidImageInput(value: string): boolean {
  if (value.startsWith("/menu/") && /^\/menu\/[a-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(value)) {
    return true;
  }
  return (
    value.length <= 1_500_000 &&
    /^data:image\/(png|jpeg|webp);base64,/.test(value)
  );
}
