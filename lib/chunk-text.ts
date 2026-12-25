/**
 * Splits text into chunks of at most `maxLength` characters.
 * Short paragraphs are packed together. A paragraph that is too long on its own is cut at the
 * last line break, sentence end or space that fits.
 */
export function chunkText(text: string, maxLength: number = 1000): string[] {
  const chunks: string[] = [];
  let current = '';

  for (const paragraph of text.split(/\n\s*\n/)) {
    for (const piece of splitParagraph(paragraph.trim(), maxLength)) {
      if (current && current.length + 2 + piece.length > maxLength) {
        chunks.push(current);
        current = '';
      }
      current = current ? `${current}\n\n${piece}` : piece;
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

function splitParagraph(paragraph: string, maxLength: number): string[] {
  const pieces: string[] = [];
  let rest = paragraph;

  while (rest.length > maxLength) {
    const cut = findCut(rest, maxLength);
    pieces.push(rest.slice(0, cut).trimEnd());
    rest = rest.slice(cut).trimStart();
  }

  if (rest) pieces.push(rest);
  return pieces;
}

function findCut(text: string, maxLength: number): number {
  const window = text.slice(0, maxLength + 1);
  const sentenceEnds = [...window.matchAll(/[.!?।]["')\]]*(?=\s)|[。！？]/g)].map((match) => match.index + match[0].length);
  const candidates = [window.lastIndexOf('\n'), sentenceEnds.at(-1) ?? -1, window.search(/\s\S*$/)];

  // Ignore a break in the first half, because it would leave a needlessly small piece.
  const cut = candidates.find((position) => position > maxLength / 2 && position <= maxLength);
  if (cut !== undefined) return cut;

  // Nowhere natural to cut. Avoid splitting an emoji or other two-part character in half.
  const endsMidCharacter = /[\uD800-\uDBFF]/.test(text[maxLength - 1]);
  return endsMidCharacter ? maxLength - 1 : maxLength;
}
