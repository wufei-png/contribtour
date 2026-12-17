export function validAudio(name: unknown): name is string {
  return (
    typeof name === "string" &&
    /^[a-zA-Z0-9_-]{1,96}\.(mp3|wav|ogg|m4a)$/.test(name)
  );
}
