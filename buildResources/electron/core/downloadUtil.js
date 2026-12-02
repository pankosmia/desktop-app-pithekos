const fs = require('fs');
const path = require('path');

async function downloadToFile(url, destination, onProgress) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Download failed: HTTP ${response.status} from ${url}`);
  }
  const totalBytes = parseInt(response.headers.get('content-length'), 10) || 0;
  let downloadedBytes = 0;
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  const fileStream = fs.createWriteStream(destination);
  const reader = response.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    fileStream.write(Buffer.from(value));
    downloadedBytes += value.length;
    if (totalBytes > 0 && onProgress) {
      const percent = Math.round((downloadedBytes / totalBytes) * 100);
      onProgress(percent);
    }
  }
  fileStream.end();
  await new Promise((resolve, reject) => {
    fileStream.on('finish', resolve);
    fileStream.on('error', reject);
  });
}

async function getRemoteSize(url) {
  try {
    let res = await fetch(url, { method: 'HEAD', redirect: 'follow' });
    let len = parseInt(res.headers.get('content-length'), 10);
    if (res.ok && len > 0) return len;
    // Fallback for servers that don't answer HEAD properly
    res = await fetch(url, { headers: { Range: 'bytes=0-0' }, redirect: 'follow' });
    const range = res.headers.get('content-range'); // "bytes 0-0/12345"
    await res.body?.cancel();
    const total = range && parseInt(range.split('/')[1], 10);
    return total > 0 ? total : null;
  } catch {
    return null;
  }
}

module.exports = { downloadToFile, getRemoteSize };
