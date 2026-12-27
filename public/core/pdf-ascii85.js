// PDF's ASCII85Decode filter (not the btoa variant). Strict EOD and tuple
// validation, with the decoded size checked before allocating a buffer.
export class ASCII85LimitError extends Error {}
const invalid = () => new Error('Malformed PDF ASCII85 stream.');
const space = c => c === 0 || c === 9 || c === 10 || c === 12 || c === 13 || c === 32;

export function decodePDFASCII85(bytes, limit) {
  if (!(bytes instanceof Uint8Array) || !Number.isSafeInteger(limit) || limit < 0) throw invalid();
  // First pass validates and counts; the second writes into an exact-sized
  // allocation. In particular a stream of z shortcuts cannot allocate
  // several times the input size past the caller's expansion budget.
  function scan(out) {
    let size = 0, value = 0, group = 0, ended = false;
    const emit = (v, n) => {
      if (v > 0xffffffff) throw invalid();
      if (size + n > limit) throw new ASCII85LimitError('PDF ASCII85 expansion exceeds limit.');
      if (out) for (let j = 0; j < n; j++) out[size + j] = (v >>> (24 - 8 * j)) & 255;
      size += n;
    };
    for (let i = 0; i < bytes.length; i++) {
      const c = bytes[i];
      if (space(c)) continue;
      if (ended) throw invalid();
      if (c === 126) { // PDF end-of-data marker: adjacent ~>
        if (bytes[++i] !== 62 || group === 1) throw invalid();
        if (group > 1) {
          const n = group - 1;
          for (let j = group; j < 5; j++) value = value * 85 + 84;
          emit(value, n);
        }
        ended = true;
        continue;
      }
      if (c === 122) { // z = four zero bytes, only at a tuple boundary
        if (group) throw invalid();
        emit(0, 4);
        continue;
      }
      if (c < 33 || c > 117) throw invalid();
      value = value * 85 + c - 33;
      if (++group === 5) {
        emit(value, 4);
        value = 0;
        group = 0;
      }
    }
    if (!ended) throw invalid();
    return size;
  }
  const out = new Uint8Array(scan(null));
  scan(out);
  return out;
}
