// Files are read in the browser and never uploaded by this module.
export const MAX_MB = 60;
export const MAX_BYTES = MAX_MB * 1024 * 1024;
const CHUNK = 2 * 1024 * 1024;

/** onProgress receives a short status text. An aborted signal stops the work. */
export async function extractText(file, { onProgress = () => {}, signal } = {}) {
  const type = file.name.toLowerCase().split('.').pop();
  if (!['pdf', 'docx', 'txt'].includes(type)) throw new Error('Choose a PDF, DOCX or TXT file.');
  if (!file.size) throw new Error('The file is empty.');
  if (file.size > MAX_BYTES)
    throw new Error(`This file is ${(Math.ceil(file.size / 1048576 * 100) / 100).toFixed(2)} MB, larger than the ${MAX_MB} MB limit. Split it into smaller files.`);
  let pages;
  try {
    pages = await ({ pdf, docx, txt })[type](file, onProgress, signal);
  } catch (error) {
    throw new Error(`This ${type.toUpperCase()} could not be read. It may be damaged, password-protected, or too complex for this device's memory.`, { cause: error });
  }
  if (!hasText(pages, 100))
    throw new Error('Too little readable text. Scanned pages and pictures of text are not supported.');
  return { name: file.name, pages, paged: type === 'pdf', length: pages.reduce((n, p) => n + p.length, 0) };
}

function hasText(pages, needed) {
  const visible = /\S/g;
  for (const page of pages) {
    visible.lastIndex = 0;
    while (visible.test(page)) if (--needed === 0) return true;
  }
  return false;
}

async function txt(file, onProgress, signal) {
  const decoder = new TextDecoder(); // UTF-8; streaming keeps split characters intact
  const parts = [];
  for (let at = 0; at < file.size; at += CHUNK) {
    signal?.throwIfAborted();
    const part = decoder.decode(await file.slice(at, at + CHUNK).arrayBuffer(), { stream: true });
    if (part.includes('\u0000')) throw new Error('binary');
    parts.push(part);
    onProgress(`Reading text: ${Math.min(100, Math.round(100 * (at + CHUNK) / file.size))}%`);
  }
  parts.push(decoder.decode());
  return [parts.join('')];
}

function docx(file, onProgress, signal) {
  onProgress('Reading DOCX. Large documents can take a while.');
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const worker = new Worker(new URL('./docx-worker.js', import.meta.url));
    const done = (settle, value) => { worker.terminate(); settle(value); };
    worker.onmessage = ({ data }) => data.error ? done(reject, new Error(data.error)) : done(resolve, [data.text]);
    worker.onerror = () => done(reject, new Error('worker failed'));
    signal?.addEventListener('abort', () => done(reject, signal.reason), { once: true });
    worker.postMessage(file);
  });
}

async function pdf(file, onProgress, signal) {
  const lib = await import('../../vendor/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('../../vendor/pdf.worker.min.mjs', import.meta.url).href;
  onProgress('Opening PDF…');
  const task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      signal?.throwIfAborted();
      const page = await doc.getPage(n);
      const { items } = await page.getTextContent();
      pages.push(items.map(i => i.str + (i.hasEOL ? '\n' : ' ')).join(''));
      page.cleanup(); // release each page's memory before the next
      if (n % 10 === 0 || n === doc.numPages) {
        onProgress(`Reading page ${n} of ${doc.numPages}`);
        await new Promise(resolve => setTimeout(resolve)); // let the screen update
      }
    }
    return pages;
  } finally { await task.destroy(); }
}
