/* Classic worker: DOCX parsing would otherwise freeze the page. */
importScripts('../../vendor/mammoth.browser.min.js');
onmessage = async ({ data }) => {
  try {
    const { value } = await self.mammoth.extractRawText({ arrayBuffer: await data.arrayBuffer() });
    postMessage({ text: value });
  } catch (error) {
    postMessage({ error: String(error?.message ?? error) });
  }
};
