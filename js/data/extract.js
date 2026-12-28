// Files are read in the browser and never uploaded by this module.
export const MAX_BYTES = 10 * 1024 * 1024;

export async function extractText(file) {
  const type = file.name.toLowerCase().split('.').pop();
  if (!['pdf', 'docx', 'txt'].includes(type)) throw new Error('Choose a PDF, DOCX or TXT file.');
  if (!file.size) throw new Error('The file is empty.');
  if (file.size > MAX_BYTES) throw new Error('The file is larger than 10 MB. Split it into smaller parts.');
  let pages;
  try {
    pages = await ({ pdf, docx, txt })[type](file);
  } catch {
    throw new Error(`This ${type.toUpperCase()} could not be read. It may be damaged or password-protected.`);
  }
  if (pages.join('').replace(/\s/g, '').length < 100)
    throw new Error('Too little readable text. Scanned pages and pictures of text are not supported.');
  return { name: file.name, pages, paged: type === 'pdf' };
}

async function txt(file) {
  const text = await file.text();
  if (text.includes('\u0000')) throw new Error('binary');
  return [text];
}
async function docx(file) {
  if (!window.mammoth) await new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('../../vendor/mammoth.browser.min.js', import.meta.url);
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
  return [(await window.mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value];
}
async function pdf(file) {
  const lib = await import('../../vendor/pdf.min.mjs');
  lib.GlobalWorkerOptions.workerSrc = new URL('../../vendor/pdf.worker.min.mjs', import.meta.url).href;
  const task = lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
  try {
    const doc = await task.promise;
    const pages = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const { items } = await (await doc.getPage(n)).getTextContent();
      pages.push(items.map(i => i.str + (i.hasEOL ? '\n' : ' ')).join(''));
    }
    return pages;
  } finally { await task.destroy(); }
}
