export function fitCoverContent(page) {
  const frame = page.querySelector('.lab-cover-content-frame');
  const content = frame.firstElementChild;
  const scale = Math.min(1, frame.clientHeight / content.offsetHeight);
  content.style.transform = scale < 1 ? `scale(${scale})` : '';
}

async function captureCover(page) {
  const { default: html2canvas } = await import('html2canvas');
  await Promise.all([document.fonts.ready, page.querySelector('img').decode()]);

  const canvas = await html2canvas(page, {
    scale: 3,
    windowWidth: page.offsetWidth,
    windowHeight: page.offsetHeight,
    scrollX: 0,
    scrollY: 0,
    backgroundColor: '#fff',
    logging: false,
    ignoreElements: element =>
      !element.closest('head') && !element.contains(page) && !page.contains(element),
    onclone: (clonedDocument, clonedPage) => {
      clonedDocument.body.replaceChildren(clonedPage);
      clonedPage.style.transform = 'none';
      fitCoverContent(clonedPage);
    },
  });

  try {
    const image = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!image) throw new Error('Could not encode the cover image.');
    return await image.arrayBuffer();
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export async function saveLabCoverPdf(page, file) {
  const { PDFDocument, PageSizes, EncryptedPDFError } = await import('pdf-lib');
  let pdf;
  if (file) {
    try {
      pdf = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
      if (!pdf.getPageCount()) throw new Error('PDF has no pages.');
    } catch (error) {
      throw new Error(error instanceof EncryptedPDFError
        ? 'This PDF is password-protected. Unlock it before attaching the cover.'
        : 'Could not open the selected PDF. Choose a valid PDF and try again.');
    }
  } else {
    pdf = await PDFDocument.create();
  }

  const image = await pdf.embedPng(await captureCover(page));
  const cover = pdf.insertPage(0, PageSizes.A4);
  const { width, height } = cover.getSize();
  cover.drawImage(image, { x: 0, y: 0, width, height });

  const url = URL.createObjectURL(new Blob([await pdf.save()], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = file ? 'cover-page-with-existing-pdf.pdf' : 'cover-page.pdf';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
