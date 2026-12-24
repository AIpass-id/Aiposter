/** Returns a message when the file can't be used, or null when it is fine. */
export function checkImage(file: File, types: string[], names: string) {
  if (!types.includes(file.type)) return `Please choose a ${names} file.`;
  if (file.size > 5 * 1024 * 1024) return "The file is larger than 5 MB.";
  return null;
}
