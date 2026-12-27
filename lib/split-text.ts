const CHUNK_SIZE = 800;
const CHUNK_OVERLAP = 150;

// Cuts text into overlapping pieces, ending each piece at a space where possible
export function splitText(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  const chunks: string[] = [];

  let start = 0;
  while (start < clean.length) {
    let end = start + CHUNK_SIZE;
    if (end < clean.length) {
      const space = clean.lastIndexOf(" ", end);
      if (space > start + CHUNK_OVERLAP) end = space;
    }
    chunks.push(clean.slice(start, end).trim());
    if (end >= clean.length) break;
    start = end - CHUNK_OVERLAP;
  }

  return chunks;
}
