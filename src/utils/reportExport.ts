import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { BoilerBrand, CustomerServiceRecord } from '../types/boiler';
import {
  OWNER_BRANDING,
  SERVICE_RECORD_STATUS_LABELS,
  SERVICE_RECORD_TYPE_LABELS,
} from '../data/brands';
import {
  formatDateTr,
  formatRecordPriceDisplay,
  formatTlSpaced,
  getRecordTotalAmount,
  MeasurementVerdict,
} from './boilerUtils';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugifyFilePart(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'kayit';
}

export async function imageUrlToDataUrl(url: string): Promise<string | null> {
  if (!url) return null;
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function downloadHtmlFile(filename: string, html: string): void {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.html') ? filename : `${filename}.html`;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 15000);
}

/** Ortak A4 uyumlu saf inline-hex HTML gövdesi (html2canvas oklch sorununu tamamen önler) */
export function buildCustomerReportBodyHtml(
  record: CustomerServiceRecord,
  brandName: string,
  modelName: string,
  logoDataUrl?: string | null
): string {
  const typeLabel = SERVICE_RECORD_TYPE_LABELS[record.recordType];
  const statusLabel = SERVICE_RECORD_STATUS_LABELS[record.status];
  const deviceParts = [brandName];
  if (modelName) deviceParts.push(modelName);
  if (record.powerKw) deviceParts.push(record.powerKw);

  const labor = typeof record.laborCost === 'number' && record.laborCost > 0 ? record.laborCost : 0;
  const parts = typeof record.partsCost === 'number' && record.partsCost > 0 ? record.partsCost : 0;
  const totalDisplay = formatRecordPriceDisplay(record);
  const hasPrice = Boolean(totalDisplay || labor > 0 || parts > 0);
  const hasWarranty = Boolean(record.warrantyDuration || record.warrantyEndDate || record.warrantyNote);

  const logoBlock = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="${escapeHtml(OWNER_BRANDING.companyName)}" style="height:48px;width:auto;display:block;object-fit:contain;" />`
    : `<div style="font-size:20px;font-weight:800;color:#f97316;letter-spacing:-0.02em;">${escapeHtml(OWNER_BRANDING.companyName)}</div>`;

  const photosHtml =
    record.photos.length > 0
      ? `
      <div style="margin-top:18px;border:1px solid #e2e8f0;border-radius:8px;padding:14px;background:#ffffff;">
        <div style="font-size:12px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:10px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">
          İşlem ve Cihaz Fotoğrafları (${record.photos.length} adet)
        </div>
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">
          ${record.photos
            .map(
              (p) => `
            <div style="border:1px solid #e2e8f0;border-radius:6px;overflow:hidden;background:#f8fafc;">
              <img src="${p.dataUrl}" alt="${escapeHtml(p.caption || 'Servis fotoğrafı')}" style="width:100%;height:170px;object-fit:cover;display:block;" />
              ${
                p.caption
                  ? `<div style="padding:5px 8px;font-size:11px;color:#334155;border-top:1px solid #e2e8f0;">${escapeHtml(p.caption)}</div>`
                  : ''
              }
            </div>`
            )
            .join('')}
        </div>
      </div>`
      : '';

  const warrantyHtml = hasWarranty
    ? `
      <div style="margin-top:14px;border:1px solid #10b981;background:#ecfdf5;border-radius:8px;padding:14px;">
        <div style="font-size:12px;font-weight:700;color:#065f46;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">
          Takılan Parça Garanti Bilgisi
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12px;color:#064e3b;">
          <tbody>
            <tr>
              <td style="padding:3px 0;width:150px;color:#047857;">Garanti Süresi:</td>
              <td style="padding:3px 0;font-weight:700;">${escapeHtml(record.warrantyDuration || 'Belirtilmedi')}</td>
            </tr>
            ${
              record.warrantyEndDate
                ? `<tr>
                    <td style="padding:3px 0;color:#047857;">Garanti Bitiş Tarihi:</td>
                    <td style="padding:3px 0;font-weight:700;font-family:monospace;">${escapeHtml(formatDateTr(record.warrantyEndDate))}</td>
                  </tr>`
                : ''
            }
            ${
              record.warrantyNote
                ? `<tr>
                    <td style="padding:3px 0;color:#047857;vertical-align:top;">Garanti Notu / Şartlar:</td>
                    <td style="padding:3px 0;">${escapeHtml(record.warrantyNote)}</td>
                  </tr>`
                : ''
            }
          </tbody>
        </table>
      </div>`
    : '';

  const priceHtml = hasPrice
    ? `
      <div style="margin-top:14px;border:1px solid #cbd5e1;background:#f8fafc;border-radius:8px;padding:14px;">
        <div style="font-size:12px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:8px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">
          Ücret Dökümü
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:13px;color:#1e293b;">
          <tbody>
            ${
              labor > 0
                ? `<tr>
                    <td style="padding:4px 0;color:#475569;">İşçilik Tutarı</td>
                    <td style="padding:4px 0;text-align:right;font-family:monospace;font-weight:600;">${escapeHtml(formatTlSpaced(labor))}</td>
                  </tr>`
                : ''
            }
            ${
              parts > 0
                ? `<tr>
                    <td style="padding:4px 0;color:#475569;">Parça Tutarı</td>
                    <td style="padding:4px 0;text-align:right;font-family:monospace;font-weight:600;">${escapeHtml(formatTlSpaced(parts))}</td>
                  </tr>`
                : ''
            }
            <tr style="border-top:2px solid #cbd5e1;">
              <td style="padding:8px 0 2px;font-weight:800;color:#0f172a;font-size:14px;">Toplam Tutar</td>
              <td style="padding:8px 0 2px;text-align:right;font-family:monospace;font-weight:800;color:#c2410c;font-size:16px;">${escapeHtml(totalDisplay)}</td>
            </tr>
          </tbody>
        </table>
      </div>`
    : '';

  return `
    <div style="width:794px;box-sizing:border-box;background:#ffffff;color:#0f172a;font-family:'Inter',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;padding:28px;line-height:1.45;">
      <!-- Header -->
      <div style="background:#000000;color:#ffffff;border-radius:8px;padding:18px 22px;display:flex;align-items:center;justify-content:space-between;gap:16px;">
        <div>
          ${logoBlock}
        </div>
        <div style="text-align:right;font-size:12px;line-height:1.5;">
          <div style="font-size:14px;font-weight:700;color:#f97316;">${escapeHtml(OWNER_BRANDING.ownerName)}</div>
          <div style="font-family:monospace;font-size:14px;font-weight:700;color:#ffffff;">${escapeHtml(OWNER_BRANDING.phoneDisplay)}</div>
          <div style="color:#a1a1aa;font-size:11px;">Kombi Bakım · Arıza · Teknik Servis</div>
        </div>
      </div>

      <!-- Title Bar -->
      <div style="margin-top:16px;display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #c2410c;padding-bottom:10px;">
        <div>
          <div style="font-size:11px;font-weight:600;color:#c2410c;text-transform:uppercase;letter-spacing:0.06em;">Müşteri Servis Bilgilendirme Formu</div>
          <div style="font-size:20px;font-weight:800;color:#0f172a;margin-top:2px;">${escapeHtml(typeLabel)}</div>
        </div>
        <div style="text-align:right;font-size:12px;color:#334155;">
          <div><strong>Tarih:</strong> <span style="font-family:monospace;">${escapeHtml(formatDateTr(record.serviceDate))}</span></div>
          <div><strong>Durum:</strong> ${escapeHtml(statusLabel)}</div>
          <div style="font-size:10px;color:#64748b;margin-top:2px;font-family:monospace;">Kayıt No: ${escapeHtml(record.id.slice(-8).toUpperCase())}</div>
        </div>
      </div>

      <!-- Customer & Device Grid -->
      <div style="margin-top:14px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;">
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;background:#f8fafc;">
          <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Müşteri Bilgileri</div>
          <div style="font-size:15px;font-weight:700;color:#0f172a;">${escapeHtml(record.customerName)}</div>
          ${record.customerPhone ? `<div style="font-size:12px;color:#334155;font-family:monospace;margin-top:3px;">Tel: ${escapeHtml(record.customerPhone)}</div>` : ''}
          ${record.address ? `<div style="font-size:12px;color:#334155;margin-top:3px;">Adres: ${escapeHtml(record.address)}</div>` : ''}
        </div>
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:12px 14px;background:#f8fafc;">
          <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;">Cihaz Bilgileri</div>
          <div style="font-size:15px;font-weight:700;color:#0f172a;">${escapeHtml(deviceParts.join(' · '))}</div>
          ${
            record.faultCode
              ? `<div style="font-size:12px;color:#c2410c;font-weight:700;font-family:monospace;margin-top:4px;">Arıza Kodu: ${escapeHtml(record.faultCode)}</div>`
              : `<div style="font-size:12px;color:#475569;margin-top:4px;">Arıza Kodu: Belirtilmedi</div>`
          }
          ${
            record.nextMaintenanceDate
              ? `<div style="font-size:12px;color:#065f46;font-weight:600;margin-top:4px;">Sonraki Bakım: <span style="font-family:monospace;">${escapeHtml(formatDateTr(record.nextMaintenanceDate))}</span></div>`
              : ''
          }
        </div>
      </div>

      <!-- Description & Replaced Parts -->
      <div style="margin-top:14px;border:1px solid #e2e8f0;border-radius:8px;padding:14px;background:#ffffff;">
        <div style="font-size:12px;font-weight:700;color:#0f172a;text-transform:uppercase;letter-spacing:0.05em;margin-bottom:6px;border-bottom:1px solid #e2e8f0;padding-bottom:6px;">
          Yapılan İşlem ve Tespitler
        </div>
        <div style="font-size:13px;color:#1e293b;white-space:pre-line;">${escapeHtml(record.description)}</div>
        ${
          record.partsReplaced
            ? `<div style="margin-top:10px;padding-top:10px;border-top:1px dashed #cbd5e1;font-size:12px;color:#334155;">
                <strong style="color:#0f172a;">Değişen / Takılan Parçalar:</strong> ${escapeHtml(record.partsReplaced)}
              </div>`
            : ''
        }
      </div>

      ${warrantyHtml}
      ${priceHtml}
      ${photosHtml}

      <!-- Signature Area -->
      <div style="margin-top:26px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;">
        <div style="border-top:1px solid #94a3b8;padding-top:8px;text-align:center;font-size:12px;color:#334155;">
          <div style="font-weight:700;color:#0f172a;">Servis Teknisyeni</div>
          <div>${escapeHtml(OWNER_BRANDING.ownerName)} · ${escapeHtml(OWNER_BRANDING.phoneDisplay)}</div>
          <div style="height:34px;"></div>
          <div style="font-size:10px;color:#64748b;">İmza</div>
        </div>
        <div style="border-top:1px solid #94a3b8;padding-top:8px;text-align:center;font-size:12px;color:#334155;">
          <div style="font-weight:700;color:#0f172a;">Müşteri / Teslim Alan</div>
          <div>${escapeHtml(record.customerName)}</div>
          <div style="height:34px;"></div>
          <div style="font-size:10px;color:#64748b;">İmza</div>
        </div>
      </div>

      <div style="margin-top:18px;padding-top:10px;border-top:1px solid #e2e8f0;font-size:10px;color:#64748b;text-align:center;">
        Bu servis bilgilendirme formu ${escapeHtml(OWNER_BRANDING.companyName)} (${escapeHtml(OWNER_BRANDING.ownerName)} · ${escapeHtml(OWNER_BRANDING.phoneDisplay)}) tarafından oluşturulmuştur.
      </div>
    </div>
  `;
}

export function buildCustomerReportHtml(
  record: CustomerServiceRecord,
  brandName: string,
  modelName: string,
  logoDataUrl?: string | null
): string {
  const body = buildCustomerReportBodyHtml(record, brandName, modelName, logoDataUrl);
  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Servis Raporu - ${escapeHtml(record.customerName)}</title>
  <style>
    body { margin: 0; padding: 24px 12px; background: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .sheet { max-width: 794px; margin: 0 auto; background: #ffffff; box-shadow: 0 4px 20px rgba(15,23,42,0.08); border-radius: 8px; overflow: hidden; }
    .print-bar { max-width: 794px; margin: 0 auto 12px; text-align: right; }
    .print-btn { background: #c2410c; color: #fff; border: 0; padding: 8px 16px; border-radius: 6px; font-weight: 600; font-size: 13px; cursor: pointer; }
    @media print {
      body { padding: 0; background: #ffffff; }
      .sheet { box-shadow: none; border-radius: 0; }
      .print-bar { display: none; }
    }
  </style>
</head>
<body>
  <div class="print-bar">
    <button class="print-btn" onclick="window.print()">Yazdır / PDF Kaydet</button>
  </div>
  <div class="sheet">${body}</div>
</body>
</html>`;
}

export async function downloadCustomerPdf(
  record: CustomerServiceRecord,
  brandName: string,
  modelName: string,
  logoSrc: string = OWNER_BRANDING.logoSrc
): Promise<void> {
  const logoDataUrl = await imageUrlToDataUrl(logoSrc);
  const bodyHtml = buildCustomerReportBodyHtml(
    record,
    brandName,
    modelName,
    logoDataUrl
  );

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-12000px';
  host.style.top = '0';
  host.style.width = '794px';
  host.style.background = '#ffffff';
  host.style.zIndex = '-1';
  host.innerHTML = bodyHtml;
  document.body.appendChild(host);

  try {
    // Tüm gömülü görsellerin (logo + müşteri fotoğrafları) çözülmesini bekle
    const imgs = Array.from(host.querySelectorAll('img'));
    await Promise.all(
      imgs.map(
        (img) =>
          img.complete
            ? Promise.resolve()
            : new Promise<void>((resolve) => {
                img.onload = () => resolve();
                img.onerror = () => resolve();
              })
      )
    );

    const canvas = await html2canvas(host.firstElementChild as HTMLElement, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      onclone: (clonedDoc) => {
        // Tailwind v4 global CSS'teki oklch() ifadelerinin html2canvas'ı çökertmesini engelle
        const styles = Array.from(clonedDoc.querySelectorAll('style, link[rel="stylesheet"]'));
        for (const el of styles) {
          el.remove();
        }
        const safeStyle = clonedDoc.createElement('style');
        safeStyle.textContent = '* { box-sizing: border-box; } body { margin: 0; background: #ffffff; }';
        clonedDoc.head.appendChild(safeStyle);
      },
    });

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
    });

    const pageWidthMm = 210;
    const pageHeightMm = 297;
    const imgWidthMm = pageWidthMm;
    const imgHeightMm = (canvas.height * imgWidthMm) / canvas.width;
    const imgData = canvas.toDataURL('image/jpeg', 0.92);

    let heightLeft = imgHeightMm;
    let positionY = 0;
    pdf.addImage(imgData, 'JPEG', 0, positionY, imgWidthMm, imgHeightMm);
    heightLeft -= pageHeightMm;

    while (heightLeft > 2) {
      positionY -= pageHeightMm;
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', 0, positionY, imgWidthMm, imgHeightMm);
      heightLeft -= pageHeightMm;
    }

    const fileName = `servis-raporu-${slugifyFilePart(record.customerName)}-${record.serviceDate || 'tarih'}.pdf`;
    pdf.save(fileName);
  } finally {
    document.body.removeChild(host);
  }
}

export function buildCustomerArchiveHtml(
  records: CustomerServiceRecord[],
  brands: BoilerBrand[],
  logoDataUrl?: string | null
): string {
  const brandMap = new Map(brands.map((b) => [b.id, b]));
  const totalRevenue = records.reduce(
    (sum, r) => sum + getRecordTotalAmount(r),
    0
  );

  const logoBlock = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="${escapeHtml(OWNER_BRANDING.companyName)}" style="height:44px;width:auto;display:block;" />`
    : `<div style="font-size:18px;font-weight:800;color:#f97316;">${escapeHtml(OWNER_BRANDING.companyName)}</div>`;

  const rowsHtml = records
    .map((rec) => {
      const brand = brandMap.get(rec.brandId);
      const model = brand?.models.find((m) => m.id === rec.modelId);
      const priceText = formatRecordPriceDisplay(rec) || '—';
      const warrantyText = rec.warrantyDuration
        ? `${rec.warrantyDuration}${rec.warrantyEndDate ? ` (${formatDateTr(rec.warrantyEndDate)})` : ''}`
        : '—';
      return `
        <tr>
          <td style="font-family:monospace;white-space:nowrap;">${escapeHtml(formatDateTr(rec.serviceDate))}</td>
          <td>
            <strong>${escapeHtml(rec.customerName)}</strong>
            ${rec.customerPhone ? `<div style="font-size:11px;color:#475569;font-family:monospace;">${escapeHtml(rec.customerPhone)}</div>` : ''}
          </td>
          <td>${escapeHtml(SERVICE_RECORD_TYPE_LABELS[rec.recordType])}<div style="font-size:11px;color:#475569;">${escapeHtml(SERVICE_RECORD_STATUS_LABELS[rec.status])}</div></td>
          <td>${escapeHtml(brand?.name ?? rec.brandId)}${model ? ` · ${escapeHtml(model.name)}` : ''}${rec.powerKw ? ` · ${escapeHtml(rec.powerKw)}` : ''}${rec.faultCode ? `<div style="font-size:11px;color:#c2410c;font-weight:700;font-family:monospace;">Kod: ${escapeHtml(rec.faultCode)}</div>` : ''}</td>
          <td>${escapeHtml(rec.description)}${rec.partsReplaced ? `<div style="font-size:11px;color:#475569;">Parça: ${escapeHtml(rec.partsReplaced)}</div>` : ''}</td>
          <td style="font-size:11px;white-space:nowrap;">${escapeHtml(warrantyText)}</td>
          <td style="font-family:monospace;font-weight:700;text-align:right;white-space:nowrap;">${escapeHtml(priceText)}</td>
          <td style="text-align:center;font-family:monospace;">${rec.photos.length}</td>
        </tr>
      `;
    })
    .join('');

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Müşteri Servis Arşivi - ${escapeHtml(OWNER_BRANDING.companyName)}</title>
  <style>
    body { margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 1120px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
    .header { background: #000; color: #fff; padding: 16px 22px; display: flex; justify-content: space-between; align-items: center; }
    .meta { padding: 14px 22px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; background: #f1f5f9; border-bottom: 1px solid #e2e8f0; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
    th { background: #f8fafc; font-size: 11px; text-transform: uppercase; color: #475569; letter-spacing: 0.04em; }
    .print-btn { background: #c2410c; color: #fff; border: 0; padding: 6px 12px; border-radius: 5px; cursor: pointer; font-weight: 600; font-size: 12px; }
    @media print { body { padding: 0; background: #fff; } .container { border: 0; } .print-btn { display: none; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>${logoBlock}</div>
      <div style="text-align:right;font-size:12px;">
        <div style="font-weight:700;color:#f97316;font-size:14px;">${escapeHtml(OWNER_BRANDING.ownerName)}</div>
        <div style="font-family:monospace;font-weight:700;">${escapeHtml(OWNER_BRANDING.phoneDisplay)}</div>
      </div>
    </div>
    <div class="meta">
      <div><strong>Toplam Kayıt:</strong> ${records.length}</div>
      <div><strong>Toplam Tutar:</strong> <span style="font-family:monospace;color:#c2410c;font-weight:800;">${escapeHtml(formatTlSpaced(totalRevenue))}</span></div>
      <div><strong>Oluşturma:</strong> ${escapeHtml(formatDateTr(new Date().toISOString().slice(0, 10)))}</div>
      <button class="print-btn" onclick="window.print()">Yazdır / PDF</button>
    </div>
    <div style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>Tarih</th>
            <th>Müşteri</th>
            <th>Tür / Durum</th>
            <th>Kombi</th>
            <th>Yapılan İşlem</th>
            <th>Parça Garantisi</th>
            <th style="text-align:right;">Tutar</th>
            <th style="text-align:center;">Foto</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>
</body>
</html>`;
}

export interface MeasurementReportRow {
  group: string;
  point: string;
  expected: string;
  measured: string;
  verdict: MeasurementVerdict;
}

export function buildMeasurementReportHtml(
  title: string,
  rows: MeasurementReportRow[],
  logoDataUrl?: string | null
): string {
  const logoBlock = logoDataUrl
    ? `<img src="${logoDataUrl}" alt="${escapeHtml(OWNER_BRANDING.companyName)}" style="height:44px;width:auto;display:block;" />`
    : `<div style="font-size:18px;font-weight:800;color:#f97316;">${escapeHtml(OWNER_BRANDING.companyName)}</div>`;

  const statusColor = (status: MeasurementVerdict['status']) => {
    if (status === 'ok') return '#047857';
    if (status === 'warn') return '#b45309';
    if (status === 'fail') return '#b91c1c';
    return '#64748b';
  };

  const rowsHtml = rows
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.group)}</td>
        <td><strong>${escapeHtml(r.point)}</strong></td>
        <td style="font-family:monospace;">${escapeHtml(r.expected)}</td>
        <td style="font-family:monospace;font-weight:700;">${escapeHtml(r.measured || '—')}</td>
        <td style="color:${statusColor(r.verdict.status)};font-weight:700;">
          ${escapeHtml(r.verdict.title)}
          <div style="font-weight:400;font-size:11px;color:#475569;">${escapeHtml(r.verdict.detail)}</div>
        </td>
      </tr>`
    )
    .join('');

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} - ${escapeHtml(OWNER_BRANDING.companyName)}</title>
  <style>
    body { margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
    .container { max-width: 960px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
    .header { background: #000; color: #fff; padding: 16px 22px; display: flex; justify-content: space-between; align-items: center; }
    .sub { padding: 14px 22px; background: #f1f5f9; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { padding: 10px 12px; border-bottom: 1px solid #e2e8f0; text-align: left; vertical-align: top; }
    th { background: #f8fafc; font-size: 11px; text-transform: uppercase; color: #475569; letter-spacing: 0.04em; }
    .print-btn { background: #c2410c; color: #fff; border: 0; padding: 6px 12px; border-radius: 5px; cursor: pointer; font-weight: 600; font-size: 12px; }
    @media print { body { padding: 0; background: #fff; } .container { border: 0; } .print-btn { display: none; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>${logoBlock}</div>
      <div style="text-align:right;font-size:12px;">
        <div style="font-weight:700;color:#f97316;font-size:14px;">${escapeHtml(OWNER_BRANDING.ownerName)}</div>
        <div style="font-family:monospace;font-weight:700;">${escapeHtml(OWNER_BRANDING.phoneDisplay)}</div>
      </div>
    </div>
    <div class="sub">
      <div>
        <div style="font-size:16px;font-weight:800;color:#0f172a;">${escapeHtml(title)}</div>
        <div style="font-size:12px;color:#475569;">Tarih: ${escapeHtml(formatDateTr(new Date().toISOString().slice(0, 10)))}</div>
      </div>
      <button class="print-btn" onclick="window.print()">Yazdır / PDF</button>
    </div>
    <div style="overflow-x:auto;">
      <table>
        <thead>
          <tr>
            <th>Bölüm</th>
            <th>Ölçüm Noktası</th>
            <th>Beklenen Değer</th>
            <th>Ölçülen</th>
            <th>Değerlendirme</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  </div>
</body>
</html>`;
}
