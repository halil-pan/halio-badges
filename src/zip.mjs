// Small dependency-free STORE ZIP writer shared by the web editor and tests.
const encoder = new TextEncoder();
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1;
  return n >>> 0;
});
function crc32(bytes) {
  let n = 0xFFFFFFFF;
  for (const b of bytes) n = crcTable[(n ^ b) & 255] ^ n >>> 8;
  return (n ^ 0xFFFFFFFF) >>> 0;
}
export function zipFiles(files) {
  const local = [], central = [];
  let offset = 0;
  for (const [path, value] of Object.entries(files)) {
    if (!path || path.startsWith('/') || path.split('/').includes('..') || path.includes('\\')) throw new Error('Unsafe ZIP path.');
    const name = encoder.encode(path), data = encoder.encode(value), crc = crc32(data);
    const header = new Uint8Array(30 + name.length), view = new DataView(header.buffer);
    view.setUint32(0, 0x04034b50, true); view.setUint16(4, 20, true); view.setUint16(6, 0x0800, true);
    view.setUint16(12, 0x0021, true); view.setUint32(14, crc, true); view.setUint32(18, data.length, true); view.setUint32(22, data.length, true); view.setUint16(26, name.length, true); header.set(name, 30);
    const entry = new Uint8Array(46 + name.length), cv = new DataView(entry.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true);
    cv.setUint16(14, 0x0021, true); cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true); entry.set(name, 46);
    local.push(header, data); central.push(entry); offset += header.length + data.length;
  }
  const centralLength = central.reduce((n, c) => n + c.length, 0), end = new Uint8Array(22), ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, central.length, true); ev.setUint16(10, central.length, true); ev.setUint32(12, centralLength, true); ev.setUint32(16, offset, true);
  const result = new Uint8Array(offset + centralLength + end.length);
  let cursor = 0;
  for (const chunk of [...local, ...central, end]) { result.set(chunk, cursor); cursor += chunk.length; }
  return result;
}
