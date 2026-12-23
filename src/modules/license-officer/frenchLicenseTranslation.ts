import type { Order } from '../../shared/types';
import { resolveLocalImageSource } from '../../shared/utils/localImageStore';
import { removeSignatureBackground } from '../../shared/utils/signatureBackground';

export const isFrenchLicenseTranslation = (order?: Order) =>
  order?.orderId === 'MK2690016' || order?.domesticLicenseInfo?.foreignCountry === '法国';

type FrenchRow = { fieldKey: string; label: string; originalText: string; translatedText: string };

const categoryCodes = (text?: string) => [...new Set(
  (text || '').toUpperCase().match(/\b(?:AM|A[12]?|B[1E]?|C1E|C[1E]?|D1E|D[1E]?)\b/g) || [],
)];

const cropFrontImage = async (source: string, ...boxes: unknown[]) => {
  const image = new Image();
  image.src = source;
  await image.decode();
  return boxes.map((box, index) => {
    if (typeof box !== 'string' || !/^\d{1,4}(\s*,\s*\d{1,4}){3}$/.test(box.trim())) return '';
    const [left, top, right, bottom] = box.split(',').map(Number);
    if (right > 1000 || bottom > 1000 || right <= left || bottom <= top) return '';
    const x = Math.floor(left * image.naturalWidth / 1000);
    const y = Math.floor(top * image.naturalHeight / 1000);
    const width = Math.ceil(right * image.naturalWidth / 1000) - x;
    const height = Math.ceil(bottom * image.naturalHeight / 1000) - y;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return '';
    context.drawImage(image, x, y, width, height, 0, 0, width, height);
    try {
      if (index === 1) {
        const imageData = context.getImageData(0, 0, width, height);
        removeSignatureBackground(imageData.data);
        context.putImageData(imageData, 0, 0);
      }
      return canvas.toDataURL('image/png');
    } catch { return ''; }
  });
};

export const fillFrenchLicensePreview = async (html: string, order: Order) => {
  const info = order.domesticLicenseInfo;
  const [frontPhoto, backPhoto] = await Promise.all([
    resolveLocalImageSource(info?.frontPhoto), resolveLocalImageSource(info?.backPhoto),
  ]);
  if (!frontPhoto) throw new Error('法国驾照正面图片缺失');
  const response = await fetch('/api/ocr/domestic-license', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId: order.orderId, country: '法国', frontPhoto, backPhoto }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || '法国驾照识别失败');
  const fields = result.fields || {};
  const rows: FrenchRow[] = Array.isArray(result.rows) ? result.rows : [];
  if (!rows.length && !String(fields.licenseNumber || '').trim()) throw new Error('未识别到法国驾照内容，请检查原图后重新加载');
  const value = (key: string) => typeof fields[key] === 'string' && fields[key].trim() ? fields[key].trim() : '待核对';
  const rowText = (key: string) => rows.find((row) => row.fieldKey === key)?.translatedText || '';
  const categories = [fields.classType, ...rows.filter((row) => row.fieldKey === 'classType').map((row) => row.originalText), info?.classType]
    .map((text) => categoryCodes(typeof text === 'string' ? text : ''))
    .find((codes) => codes.length > 0);
  const classType = categories?.join('、') || '待核对';
  const [portrait, signature] = await cropFrontImage(frontPhoto, fields.frontPortraitBox, fields.frontSignatureBox)
    .catch(() => ['', '']);
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const tables = Array.from(doc.querySelectorAll<HTMLTableElement>('.docx-page table'));
  const licenceTable = tables.find((table) => table.textContent?.includes('法兰西共和国驾驶执照'));
  const setCell = (cell: Element | undefined | null, text: string) => {
    if (!cell) return;
    cell.replaceChildren();
    const p = doc.createElement('p'); p.className = 'docx-paragraph'; p.textContent = text; cell.append(p);
  };
  const imageCell = (cell: Element | undefined | null, src: string, label: string, maxHeight = 210) => {
    if (!cell || !src) return;
    cell.replaceChildren();
    const image = doc.createElement('img'); image.src = src; image.alt = label;
    image.style.cssText = `display:block;max-width:100%;max-height:${maxHeight}px;object-fit:contain;margin:4px auto`;
    cell.append(image);
  };
  const sourceTable = tables.find((table) => table.textContent?.includes('驾驶证正面'));
  if (sourceTable) {
    const cells = sourceTable.rows[0]?.cells;
    imageCell(cells?.[0], frontPhoto, '驾驶证正面');
    imageCell(cells?.[1], backPhoto, '驾驶证反面');
  }
  const fieldValues: Record<string, string> = {
    '1.': `姓：${value('surname')}`, '2.': `名：${value('givenName')}`,
    '3.': rowText('birthDate') || `出生日期及地点：${value('birthDate')}`,
    '4a.': `签发日期：${value('issueDate')}`, '4b.': `失效日期：${value('expiryDate')}`,
    '4c.': rowText('issuingRegion') || value('state'), '5.': `证件号码：${value('licenseNumber')}`,
  };
  if (licenceTable) {
    for (const row of Array.from(licenceTable.rows)) {
      const cells = Array.from(row.cells);
      cells.forEach((cell, index) => {
        const key = cell.textContent?.trim() || '';
        if (fieldValues[key]) setCell(cells[index + 1], fieldValues[key]);
      });
      const signatureIndex = cells.findIndex((cell) => cell.textContent?.trim() === '7.');
      if (signatureIndex >= 0) {
        if (signature) imageCell(cells[signatureIndex + 1], signature, '驾驶证签名', 58);
        else setCell(cells[signatureIndex + 1], '签名：待核对');
        const expiryCell = cells.find((cell) => cell.textContent?.trim() === '失效日期');
        setCell(expiryCell, `失效日期：${value('expiryDate')}`);
      }
    }
    // Word often splits a single placeholder over several styled runs.
    for (const p of Array.from(licenceTable.querySelectorAll('p'))) {
      const text = p.textContent || '';
      if (/^\s*9\s*[.．]\s*【\s*准驾车型\s*】/.test(text)) p.textContent = `9. 准驾车型：${classType}`;
      if (/【\s*机器可读区\s*】/.test(text)) {
        p.textContent = text.replace(/【\s*机器可读区\s*】/g, rows.find((row) => row.label === '机器可读区')?.originalText || '机器可读区：待核对');
      }
      if (/^[（(]\s*照片\s*[）)]$/.test(text.trim())) {
        const cell = p.closest('td');
        if (cell) cell.style.verticalAlign = 'middle';
        if (portrait) imageCell(cell, portrait, '驾驶证证件照片', 156);
        else p.textContent = '照片：待核对';
      }
    }
  }
  const categoryTable = tables.find((table) => Array.from(table.rows[0]?.cells || []).map((cell) => cell.textContent?.trim()).join(',') === '9.,10.,11.,12.');
  if (categoryTable) {
    for (const row of Array.from(categoryTable.rows).slice(1)) {
      const category = row.cells[0]?.textContent?.trim();
      const match = rows.find((item) => item.fieldKey === 'classDescription' && item.label === category);
      if (!match) continue;
      const columns = match.translatedText.split('|');
      for (let index = 1; index <= 3; index++) setCell(row.cells[index], columns[index - 1]?.trim() || '');
    }
  }
  // The template contains equivalence placeholders, not an established legal equivalence.
  for (const p of Array.from(doc.querySelectorAll('p'))) {
    if (p.textContent?.includes('译者注：')) p.textContent = `译者注：法兰西共和国驾驶执照准驾类别 ${classType}；对应中国准驾车型待人工核对。`;
  }
  return `<!doctype html>\n${doc.documentElement.outerHTML}`;
};
