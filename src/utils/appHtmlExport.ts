import {
  BoilerBrand,
  BoilerParameter,
  CustomerServiceRecord,
  FaultCode,
  FieldNote,
  ServiceMenuGuide,
} from '../types/boiler';
import { PcbModelProfile } from '../data/pcbProfiles';
import {
  OWNER_BRANDING,
  SERVICE_RECORD_STATUS_LABELS,
  SERVICE_RECORD_TYPE_LABELS,
} from '../data/brands';
import {
  formatDateTr,
  formatRecordPriceDisplay,
  formatTlSpaced,
  getCustomerMaintenanceInfo,
  groupRecordsByCustomer,
} from './boilerUtils';
import { downloadHtmlFile, escapeHtml, imageUrlToDataUrl } from './reportExport';

export interface FullAppExportInput {
  brands: BoilerBrand[];
  faultCodes: FaultCode[];
  parameters: BoilerParameter[];
  guides: ServiceMenuGuide[];
  pcbProfiles: PcbModelProfile[];
  customers: CustomerServiceRecord[];
  notes: FieldNote[];
  logoDataUrl?: string | null;
}

/** HTML <script> bloğu içine güvenli JSON gömer (</script> kaçışını önler) */
function safeScriptJson(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function getModelNamesLabel(brand: BoilerBrand | undefined, modelIds: string[]): string {
  if (!brand) return '';
  if (!modelIds || modelIds.length === 0) return 'Tüm modeller';
  const names = modelIds
    .map((id) => brand.models.find((m) => m.id === id)?.name)
    .filter((n): n is string => Boolean(n));
  return names.length > 0 ? names.join(', ') : 'Tüm modeller';
}

function renderStaticFaults(input: FullAppExportInput, brandMap: Map<string, BoilerBrand>): string {
  return input.faultCodes
    .map((f) => {
      const brand = brandMap.get(f.brandId);
      const brandName = brand?.name ?? f.brandId;
      const modelsText = getModelNamesLabel(brand, f.modelIds);
      const sevText =
        f.severity === 'critical' ? 'Kritik' : f.severity === 'warning' ? 'Uyarı' : 'Bilgi';
      const sevCls = f.severity === 'critical' ? 'danger' : 'muted';
      const steps = f.steps.map((st) => `<li>${escapeHtml(st)}</li>`).join('');
      const parts = f.partsToCheck.join(' · ');
      const searchHay = escapeHtml(
        `${f.code} ${brandName} ${modelsText} ${f.title} ${f.summary} ${parts}`.toLocaleLowerCase('tr-TR')
      );
      return `<article class="card fault-item" data-brand="${escapeHtml(f.brandId)}" data-models="${escapeHtml(f.modelIds.join(','))}" data-q="${searchHay}">
  <div class="row-between">
    <div class="fault-head"><span class="badge">${escapeHtml(f.code)}</span> <strong>${escapeHtml(brandName)} — ${escapeHtml(f.title)}</strong></div>
    <span class="${sevCls} nowrap">${escapeHtml(sevText)}${f.resetRequired ? ' · Reset Gerekir' : ''}</span>
  </div>
  <div class="model-line">${escapeHtml(modelsText)}</div>
  <p class="muted" style="margin:6px 0;">${escapeHtml(f.summary)}</p>
  <ol>${steps}</ol>
  <div class="muted" style="margin-top:6px;"><strong>Parçalar:</strong> ${escapeHtml(parts)}</div>
</article>`;
    })
    .join('\n');
}

function renderStaticModels(input: FullAppExportInput): string {
  const sections = input.brands
    .map((b) => {
      const guide = input.guides.find((g) => g.brandId === b.id);
      const cards = b.models
        .map((m) => {
          const mg = guide?.modelGuides?.find((x) => x.modelIds.includes(m.id));
          const kwBadges = m.kwOptions
            .map((kw) => `<span class="kw-chip">${escapeHtml(kw)}</span>`)
            .join(' ');
          return `<div class="model-card">
  <div class="row-between">
    <strong>${escapeHtml(m.name)}</strong>
    <span class="type-tag">${escapeHtml(m.type)}</span>
  </div>
  <div class="kw-row">${kwBadges}</div>
  ${mg ? `<div class="entry-mini"><strong>Parametre Girişi:</strong> <span class="mono accent">${escapeHtml(mg.keyCombo)}</span>${mg.accessCode ? ` · Şifre: <span class="mono">${escapeHtml(mg.accessCode)}</span>` : ''}</div>` : ''}
</div>`;
        })
        .join('\n');
      return `<div class="card brand-model-group" data-brand="${escapeHtml(b.id)}">
  <div class="row-between" style="margin-bottom:8px;">
    <h3 style="margin:0;font-size:16px;">${escapeHtml(b.name)}</h3>
    <span class="muted">${b.models.length} model · ${escapeHtml(b.country)}</span>
  </div>
  <div class="grid-2">${cards}</div>
</div>`;
    })
    .join('\n');
  return sections;
}

function renderStaticParams(input: FullAppExportInput): string {
  return input.brands
    .map((b) => {
      const guide = input.guides.find((g) => g.brandId === b.id);
      const params = input.parameters.filter((p) => p.brandId === b.id);
      const guideCards = (guide?.modelGuides ?? [])
        .map((mg) => {
          const steps = mg.entrySteps.map((s) => `<li>${escapeHtml(s)}</li>`).join('');
          return `<div class="card guide-card">
  <h4>${escapeHtml(mg.label)}</h4>
  <div class="mono accent" style="font-size:12px;font-weight:700;">Tuşlar: ${escapeHtml(mg.keyCombo)}</div>
  ${mg.accessCode ? `<div class="muted" style="margin-top:2px;"><strong>Şifre:</strong> <span class="mono">${escapeHtml(mg.accessCode)}</span></div>` : ''}
  <ol>${steps}</ol>
  ${mg.exitSteps ? `<div class="muted" style="margin-top:6px;"><strong>Çıkış:</strong> ${escapeHtml(mg.exitSteps)}</div>` : ''}
  ${mg.note ? `<div class="note-mini">${escapeHtml(mg.note)}</div>` : ''}
</div>`;
        })
        .join('\n');
      const generalSteps = (guide?.entrySteps ?? [])
        .map((s) => `<li>${escapeHtml(s)}</li>`)
        .join('');
      const guideBlock = guide
        ? `<div class="guide-box">
  <h3 style="margin-bottom:4px;">${escapeHtml(guide.title)} — Nasıl Girilir?</h3>
  ${guide.accessCode ? `<div class="muted" style="margin-bottom:6px;"><strong>Şifre / Erişim:</strong> <span class="mono">${escapeHtml(guide.accessCode)}</span></div>` : ''}
  ${guideCards ? `<div class="grid-2" style="margin-top:8px;">${guideCards}</div>` : `<ol>${generalSteps}</ol>`}
  <div class="muted" style="margin-top:8px;"><strong>Çıkış:</strong> ${escapeHtml(guide.exitSteps)}</div>
  ${guide.caution ? `<div class="caution-line">${escapeHtml(guide.caution)}</div>` : ''}
</div>`
        : '';

      const paramCards = params
        .map((p) => {
          const modelsText = getModelNamesLabel(b, p.modelIds);
          return `<div class="param-card">
  <div class="row-between">
    <div><span class="badge">${escapeHtml(p.code)}</span> <strong>${escapeHtml(p.name)}</strong></div>
    <span class="mono accent" style="font-weight:700;font-size:12px;">Saha: ${escapeHtml(p.recommendedField)}</span>
  </div>
  <div class="model-line">${escapeHtml(modelsText)}</div>
  <div class="muted" style="margin-top:4px;">${escapeHtml(p.description)}</div>
  <div class="param-meta">
    <span><strong>Aralık:</strong> <span class="mono">${escapeHtml(p.range)}</span></span>
    <span><strong>Fabrika:</strong> <span class="mono">${escapeHtml(p.factoryDefault)}</span></span>
    ${p.unit ? `<span><strong>Birim:</strong> ${escapeHtml(p.unit)}</span>` : ''}
  </div>
</div>`;
        })
        .join('\n');

      return `<div class="param-brand-group" data-brand="${escapeHtml(b.id)}">
  <h3 class="brand-heading">${escapeHtml(b.name)} Parametreleri ve Giriş Rehberi</h3>
  ${guideBlock}
  <div class="param-list">${paramCards || '<div class="card muted">Bu marka için kayıtlı parametre bulunmuyor.</div>'}</div>
</div>`;
    })
    .join('\n');
}

function renderStaticPcb(input: FullAppExportInput, brandMap: Map<string, BoilerBrand>): string {
  return input.brands
    .map((b) => {
      const profs = input.pcbProfiles.filter((x) => x.brandId === b.id);
      const blocks = profs
        .map((pr) => {
          const modelsText = getModelNamesLabel(brandMap.get(pr.brandId), pr.modelIds);
          const faultsList = pr.commonBoardFaults
            .map((cf) => `<li>${escapeHtml(cf)}</li>`)
            .join('');
          const checks = pr.diagnostics
            .map((d) => {
              return `<div class="diag-card">
  <div class="row-between">
    <strong>${escapeHtml(d.symptom)}</strong>
    <span class="badge">${escapeHtml(d.faultCodeHint)}</span>
  </div>
  <div class="muted" style="margin-top:4px;"><strong>Ölçülecek Parça:</strong> ${escapeHtml(d.checkTarget)} — ${escapeHtml(d.measureWhere)}</div>
  <div class="muted" style="margin-top:3px;"><strong>Kademe / Beklenen:</strong> <span class="mono">${escapeHtml(d.meterMode)} · <strong>${escapeHtml(d.expectedRange)}</strong></span></div>
  <div class="diag-verdicts">
    <div><span class="ok">Normal aralıkta ise:</span> ${escapeHtml(d.ifInRange)}</div>
    <div><span class="danger">Aralık dışındaysa:</span> ${escapeHtml(d.ifOutOfRange)}</div>
  </div>
</div>`;
            })
            .join('\n');
          return `<div class="card pcb-profile-card" data-brand="${escapeHtml(pr.brandId)}">
  <h3 style="margin-bottom:2px;">${escapeHtml(pr.label)}</h3>
  <div class="model-line" style="margin-bottom:8px;">${escapeHtml(modelsText)}</div>
  <div class="spec-grid">
    <div><strong>Platform:</strong> ${escapeHtml(pr.boardPlatform)}</div>
    <div><strong>Sigorta:</strong> <span class="mono">${escapeHtml(pr.fuseSpec)}</span></div>
    <div><strong>Besleme:</strong> <span class="mono">${escapeHtml(pr.supplySpec)}</span></div>
    <div><strong>NTC Tipi:</strong> <span class="mono accent">${escapeHtml(pr.ntcSpec)}</span></div>
    <div><strong>Fan:</strong> ${escapeHtml(pr.fanSpec)}</div>
    <div><strong>Gaz Valfi:</strong> ${escapeHtml(pr.gasValveSpec)}</div>
  </div>
  ${faultsList ? `<div class="note-mini" style="margin:8px 0;"><strong>Bu Kartta Sık Görülen Arızalar:</strong><ul style="margin:4px 0 0;padding-left:18px;">${faultsList}</ul></div>` : ''}
  <div class="diag-list">${checks}</div>
</div>`;
        })
        .join('\n');
      return `<div class="pcb-brand-group" data-brand="${escapeHtml(b.id)}">
  <h3 class="brand-heading">${escapeHtml(b.name)} — Anakart Bilgisi ve Ölçümle Arıza Bulma</h3>
  ${blocks}
</div>`;
    })
    .join('\n');
}

export function buildFullAppHtml(input: FullAppExportInput): string {
  const todayIso = new Date().toISOString().slice(0, 10);
  const createdDate = formatDateTr(todayIso);
  const brandMap = new Map(input.brands.map((b) => [b.id, b]));
  const groupedCustomers = groupRecordsByCustomer(input.customers);

  const totalModels = input.brands.reduce((acc, b) => acc + b.models.length, 0);

  const customerItems = groupedCustomers.map((g) => {
    const mInfo = getCustomerMaintenanceInfo(g, todayIso);
    const brand = brandMap.get(g.primaryBrandId);
    const model = brand?.models.find((m) => m.id === g.primaryModelId);
    return {
      name: g.customerName,
      phone: g.customerPhone,
      address: g.address,
      device: [brand?.name ?? g.primaryBrandId, model?.name ?? '', g.primaryPowerKw]
        .filter(Boolean)
        .join(' · '),
      totalVisits: g.totalVisits,
      lastVisit: formatDateTr(g.lastVisitDate),
      lastMaintenance: g.lastMaintenanceDate ? formatDateTr(g.lastMaintenanceDate) : '',
      nextMaintenance: mInfo.nextDate ? formatDateTr(mInfo.nextDate) : '',
      maintenanceStatus: mInfo.status,
      maintenanceLabel: mInfo.statusLabel,
      daysRemaining: mInfo.daysRemaining,
      totalSpent: g.totalSpent,
      visits: g.visits.map((v) => ({
        date: formatDateTr(v.serviceDate),
        type: SERVICE_RECORD_TYPE_LABELS[v.recordType] ?? v.recordType,
        status: SERVICE_RECORD_STATUS_LABELS[v.status] ?? v.status,
        faultCode: v.faultCode ?? '',
        desc: v.description,
        parts: v.partsReplaced ?? '',
        warranty: v.warrantyDuration
          ? `${v.warrantyDuration}${v.warrantyEndDate ? ` (Bitiş: ${formatDateTr(v.warrantyEndDate)})` : ''}`
          : '',
        price: formatRecordPriceDisplay(v),
      })),
    };
  });

  const dueList = customerItems
    .filter((c) => c.maintenanceStatus === 'overdue' || c.maintenanceStatus === 'due_soon')
    .sort((a, b) => (a.daysRemaining ?? 9999) - (b.daysRemaining ?? 9999));

  const dueHtml =
    dueList.length > 0
      ? `<div class="guide-box">
  <h3>Periyodik Bakım Zamanı Gelen Müşteriler (${dueList.length})</h3>
  <div class="due-list">${dueList
    .map((c) => {
      const tel = c.phone
        ? `<a href="tel:${escapeHtml(c.phone.replace(/\s+/g, ''))}" class="mono accent" style="font-weight:700;text-decoration:none;">${escapeHtml(c.phone)}</a>`
        : '—';
      return `<div class="due-card">
  <div class="row-between"><strong>${escapeHtml(c.name)}</strong><span class="${c.maintenanceStatus === 'overdue' ? 'danger' : 'warn'}">${escapeHtml(c.maintenanceLabel)}</span></div>
  <div class="muted">${escapeHtml(c.device)} · Sonraki Bakım: <strong class="mono">${escapeHtml(c.nextMaintenance)}</strong> · ${tel}</div>
</div>`;
    })
    .join('')}</div>
</div>`
      : '';

  const customersStaticHtml =
    customerItems.length === 0
      ? '<div class="card muted">Henüz kayıtlı müşteri bulunmuyor. Uygulama içinde müşteri ekledikten sonra sağ üstten tekrar HTML İndir yapabilirsiniz.</div>'
      : customerItems
          .map((c) => {
            const visitsHtml = c.visits
              .map(
                (v) => `<div class="visit">
  <div><strong class="mono">${escapeHtml(v.date)}</strong> · <strong>${escapeHtml(v.type)}</strong> (${escapeHtml(v.status)})${v.faultCode ? ` · <span class="badge">${escapeHtml(v.faultCode)}</span>` : ''}</div>
  <div>${escapeHtml(v.desc)}</div>
  <div class="muted">${v.parts ? `Parça: <strong>${escapeHtml(v.parts)}</strong> · ` : ''}${v.warranty ? `<span class="ok">Garanti: ${escapeHtml(v.warranty)}</span> · ` : ''}${v.price ? `Tutar: <strong class="mono accent">${escapeHtml(v.price)}</strong>` : ''}</div>
</div>`
              )
              .join('');
            const maintLine = c.nextMaintenance
              ? `<div class="muted" style="margin-top:3px;">Sonraki Bakım: <strong class="mono">${escapeHtml(c.nextMaintenance)}</strong> · <span class="${c.maintenanceStatus === 'overdue' ? 'danger' : c.maintenanceStatus === 'due_soon' ? 'warn' : 'ok'}">${escapeHtml(c.maintenanceLabel)}</span></div>`
              : '';
            return `<div class="card">
  <div class="row-between">
    <div><h3 style="margin:0;">${escapeHtml(c.name)}</h3><div class="muted">${escapeHtml(c.phone)}${c.address ? ` · ${escapeHtml(c.address)}` : ''}</div><div class="muted">${escapeHtml(c.device)}</div>${maintLine}</div>
    <div style="text-align:right;"><strong class="mono accent">${escapeHtml(formatTlSpaced(c.totalSpent))}</strong><div class="muted">${c.totalVisits} ziyaret · Son: ${escapeHtml(c.lastVisit)}</div></div>
  </div>
  ${visitsHtml}
</div>`;
          })
          .join('\n');

  const notesStaticHtml =
    input.notes.length === 0
      ? '<div class="card muted">Henüz saha notu eklenmemiş.</div>'
      : input.notes
          .map((n) => {
            const b = brandMap.get(n.brandId);
            return `<div class="card">
  <h3 style="margin:0 0 4px;">${n.faultCode ? `<span class="badge">${escapeHtml(n.faultCode)}</span> ` : ''}${escapeHtml(n.title)}</h3>
  <div class="muted">${escapeHtml(b?.name ?? n.brandId)}${n.customerLocation ? ` · ${escapeHtml(n.customerLocation)}` : ''}</div>
  <p style="margin:6px 0 0;">${escapeHtml(n.solution)}</p>
</div>`;
          })
          .join('\n');

  const brandOptionsHtml = input.brands
    .map((b) => `<option value="${escapeHtml(b.id)}">${escapeHtml(b.name)}</option>`)
    .join('');

  const logoHtml = input.logoDataUrl
    ? `<img src="${input.logoDataUrl}" alt="${escapeHtml(OWNER_BRANDING.companyName)}" style="height:38px;width:auto;display:block;max-width:190px;object-fit:contain;" />`
    : `<div class="logo-text">${escapeHtml(OWNER_BRANDING.companyName)}</div>`;

  // Model listesini sadece filtre JS'i için kompakt ekle
  const jsFilterPayload = {
    brands: input.brands.map((b) => ({
      id: b.id,
      name: b.name,
      models: b.models.map((m) => ({ id: m.id, name: m.name })),
    })),
  };

  return `<!doctype html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>KombiKlavuz — ${escapeHtml(OWNER_BRANDING.companyName)} (Çevrimdışı Sürüm)</title>
  <style>
    :root { --bg:#f8fafc; --card:#ffffff; --line:#e2e8f0; --text:#0f172a; --muted:#475569; --accent:#c2410c; --accent-soft:#fff7ed; --ok:#047857; --warn:#b45309; --danger:#b91c1c; }
    * { box-sizing: border-box; }
    body { margin:0; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; background:var(--bg); color:var(--text); font-size:14px; line-height:1.45; }
    header { background:#000; color:#fff; padding:10px 14px; display:flex; align-items:center; justify-content:space-between; gap:10px; flex-wrap:wrap; }
    .logo-text { font-weight:800; font-size:18px; color:#f97316; }
    .owner { text-align:right; font-size:12px; }
    .owner strong { color:#f97316; font-size:13px; display:block; }
    .owner a { color:#fff; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-weight:700; text-decoration:none; }
    /* Pure CSS Tabs — JavaScript engellense bile telefonda %100 çalışır */
    .tab-radio { position:fixed; opacity:0; pointer-events:none; left:-9999px; }
    nav.tab-bar { background:#111827; padding:0 8px; display:flex; gap:4px; overflow-x:auto; border-bottom:2px solid var(--accent); position:sticky; top:0; z-index:20; -webkit-overflow-scrolling:touch; }
    nav.tab-bar label { color:#cbd5e1; padding:11px 12px; font-size:13px; font-weight:600; cursor:pointer; white-space:nowrap; border-bottom:3px solid transparent; display:inline-block; user-select:none; }
    #r-faults:checked ~ nav.tab-bar label[for="r-faults"],
    #r-models:checked ~ nav.tab-bar label[for="r-models"],
    #r-params:checked ~ nav.tab-bar label[for="r-params"],
    #r-pcb:checked ~ nav.tab-bar label[for="r-pcb"],
    #r-customers:checked ~ nav.tab-bar label[for="r-customers"],
    #r-notes:checked ~ nav.tab-bar label[for="r-notes"] { color:#fff; border-bottom-color:#f97316; background:rgba(249,115,22,0.14); }
    main { max-width:1180px; margin:0 auto; padding:14px 12px 48px; }
    .tab-panel { display:none; }
    #r-faults:checked ~ main #tab-faults,
    #r-models:checked ~ main #tab-models,
    #r-params:checked ~ main #tab-params,
    #r-pcb:checked ~ main #tab-pcb,
    #r-customers:checked ~ main #tab-customers,
    #r-notes:checked ~ main #tab-notes { display:block; }
    .summary-bar { font-size:12px; color:var(--muted); margin-bottom:10px; display:flex; flex-wrap:wrap; gap:10px; align-items:center; justify-content:space-between; }
    .js-hint { background:#eff6ff; border:1px solid #bfdbfe; color:#1e40af; font-size:12px; padding:8px 10px; border-radius:6px; margin-bottom:12px; }
    .js-enabled .js-hint { display:none; }
    .toolbar { display:none; background:var(--card); border:1px solid var(--line); border-radius:8px; padding:10px; flex-wrap:wrap; gap:8px; margin-bottom:12px; }
    .js-enabled .toolbar { display:flex; }
    input[type="search"], select { height:38px; padding:0 10px; border:1px solid #cbd5e1; border-radius:6px; font-size:13px; background:#fff; color:var(--text); max-width:100%; }
    input[type="search"] { flex:1; min-width:180px; }
    .card { background:var(--card); border:1px solid var(--line); border-radius:8px; padding:12px; margin-bottom:10px; }
    .grid-2 { display:grid; grid-template-columns:repeat(auto-fit,minmax(250px,1fr)); gap:10px; }
    .spec-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:6px; font-size:12px; color:var(--muted); background:#f8fafc; padding:9px; border-radius:6px; border:1px solid var(--line); }
    .row-between { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; flex-wrap:wrap; }
    .fault-head { font-size:14px; }
    .badge { display:inline-block; font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-weight:700; font-size:12px; padding:2px 7px; border-radius:4px; background:var(--accent-soft); color:var(--accent); }
    .type-tag { font-size:11px; color:var(--muted); background:#f1f5f9; padding:2px 7px; border-radius:4px; white-space:nowrap; }
    .model-line { font-size:11.5px; color:#64748b; margin-top:3px; }
    .model-card { border:1px solid var(--line); border-radius:6px; padding:10px; background:#f8fafc; }
    .kw-row { display:flex; flex-wrap:wrap; gap:5px; margin-top:6px; }
    .kw-chip { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; font-size:11.5px; font-weight:700; background:#fff; border:1px solid #cbd5e1; color:#0f172a; padding:2px 7px; border-radius:4px; }
    .entry-mini { margin-top:7px; padding-top:6px; border-top:1px dashed #cbd5e1; font-size:11.5px; color:var(--muted); }
    .brand-heading { margin:16px 0 8px; padding-bottom:4px; border-bottom:2px solid var(--accent); font-size:16px; }
    .guide-box { background:#fff7ed; border:1px solid #fed7aa; border-radius:8px; padding:12px; margin-bottom:12px; }
    .guide-card { margin:0; background:#fff; border-color:#fed7aa; }
    .guide-card h4 { margin:0 0 4px; font-size:13.5px; }
    .caution-line { margin-top:8px; font-size:12px; color:#9a3412; font-weight:600; }
    .note-mini { margin-top:6px; font-size:12px; background:#fef3c7; border:1px solid #fde68a; border-radius:6px; padding:7px 9px; color:#78350f; }
    .param-card, .diag-card { background:#fff; border:1px solid var(--line); border-radius:7px; padding:10px 12px; margin-bottom:8px; }
    .param-meta { display:flex; flex-wrap:wrap; gap:12px; margin-top:6px; font-size:12px; color:var(--muted); }
    .diag-list { margin-top:10px; }
    .diag-verdicts { margin-top:6px; padding-top:6px; border-top:1px dashed var(--line); font-size:12px; display:grid; gap:4px; }
    .due-list { display:grid; gap:8px; margin-top:8px; }
    .due-card { background:#fff; border:1px solid #fed7aa; border-radius:6px; padding:8px 10px; }
    .muted { color:var(--muted); font-size:12px; }
    .mono { font-family:ui-monospace,SFMono-Regular,Menlo,monospace; }
    .accent { color:var(--accent); }
    .ok { color:var(--ok); font-weight:700; }
    .warn { color:var(--warn); font-weight:700; }
    .danger { color:var(--danger); font-weight:700; }
    .nowrap { white-space:nowrap; font-size:12px; }
    h2 { margin:0 0 8px; font-size:18px; }
    ol { margin:6px 0 0; padding-left:18px; font-size:12.5px; }
    .visit { border-left:3px solid var(--accent); padding:6px 0 6px 10px; margin-top:8px; background:#f8fafc; border-radius:0 6px 6px 0; font-size:12.5px; }
    .print-btn { background:var(--accent); color:#fff; border:0; border-radius:6px; padding:0 12px; height:38px; font-weight:600; font-size:12px; cursor:pointer; }
    .hidden { display:none !important; }
    footer { text-align:center; padding:18px 12px; font-size:12px; color:var(--muted); border-top:1px solid var(--line); }
    @media (max-width:520px) {
      .owner { text-align:left; width:100%; }
      input[type="search"], select { width:100%; }
    }
    @media print { nav.tab-bar, .toolbar, .js-hint { display:none !important; } .tab-panel { display:block !important; } }
  </style>
</head>
<body>
  <header>
    <div>${logoHtml}</div>
    <div class="owner">
      <strong>${escapeHtml(OWNER_BRANDING.companyName)} · ${escapeHtml(OWNER_BRANDING.ownerName)}</strong>
      <a href="${OWNER_BRANDING.phoneHref}">${escapeHtml(OWNER_BRANDING.phoneDisplay)}</a>
      <div style="color:#94a3b8;font-size:11px;">Çevrimdışı Tam Sürüm · ${escapeHtml(createdDate)}</div>
    </div>
  </header>

  <input type="radio" class="tab-radio" name="navtab" id="r-faults" checked />
  <input type="radio" class="tab-radio" name="navtab" id="r-models" />
  <input type="radio" class="tab-radio" name="navtab" id="r-params" />
  <input type="radio" class="tab-radio" name="navtab" id="r-pcb" />
  <input type="radio" class="tab-radio" name="navtab" id="r-customers" />
  <input type="radio" class="tab-radio" name="navtab" id="r-notes" />

  <nav class="tab-bar" aria-label="Bölümler">
    <label for="r-faults">Arıza Kodları</label>
    <label for="r-models">Modeller &amp; kW</label>
    <label for="r-params">Parametreler &amp; Giriş</label>
    <label for="r-pcb">Anakart Arıza Bulma</label>
    <label for="r-customers">Müşteriler &amp; Geçmiş</label>
    <label for="r-notes">Notlarım</label>
  </nav>

  <main>
    <div class="js-hint">
      <strong>Telefon Görünümü:</strong> Tüm markalar, modeller, kW değerleri, arıza kodları, parametre giriş rehberleri ve anakart ölçümleri aşağıda eksiksiz hazırdır; üstteki sekmelere dokunarak gezebilirsiniz. Arama ve filtre kutularını kullanmak için dosyayı <strong>Chrome</strong> veya <strong>Safari</strong> ile açın.
    </div>

    <section id="tab-faults" class="tab-panel">
      <div class="summary-bar">
        <h2 style="margin:0;">Kombi Arıza Kodları (<span id="fault-count">${input.faultCodes.length}</span>)</h2>
        <span>${input.brands.length} marka · ${totalModels} model</span>
      </div>
      <div class="toolbar">
        <select id="fb"><option value="all">Tüm Markalar (${input.brands.length})</option>${brandOptionsHtml}</select>
        <select id="fm" disabled><option value="all">Önce marka seçin</option></select>
        <input id="fq" type="search" placeholder="Arıza kodu, model veya belirti ara..." />
        <button class="print-btn" type="button" onclick="window.print()">Yazdır</button>
      </div>
      <div id="fault-list">${renderStaticFaults(input, brandMap)}</div>
    </section>

    <section id="tab-models" class="tab-panel">
      <div class="summary-bar">
        <h2 style="margin:0;">Marka, Model ve kW Kataloğu (${totalModels} model)</h2>
        <span>${input.brands.length} marka</span>
      </div>
      <div class="toolbar">
        <select id="mb"><option value="all">Tüm Markalar (${input.brands.length})</option>${brandOptionsHtml}</select>
      </div>
      ${renderStaticModels(input)}
    </section>

    <section id="tab-params" class="tab-panel">
      <h2>Parametre Ayarları ve Giriş Rehberi</h2>
      <div class="toolbar">
        <select id="pb"><option value="all">Tüm Markalar (${input.brands.length})</option>${brandOptionsHtml}</select>
      </div>
      ${renderStaticParams(input)}
    </section>

    <section id="tab-pcb" class="tab-panel">
      <h2>Anakart Arıza Bilgileri ve Ölçümle Parça Bulma</h2>
      <div class="toolbar">
        <select id="cb"><option value="all">Tüm Markalar (${input.brands.length})</option>${brandOptionsHtml}</select>
      </div>
      ${renderStaticPcb(input, brandMap)}
    </section>

    <section id="tab-customers" class="tab-panel">
      <h2>Müşteri Bakım ve Arıza Geçmişi (${customerItems.length} müşteri)</h2>
      ${dueHtml}
      ${customersStaticHtml}
    </section>

    <section id="tab-notes" class="tab-panel">
      <h2>Saha Notlarım (${input.notes.length})</h2>
      ${notesStaticHtml}
    </section>
  </main>

  <footer>
    ${escapeHtml(OWNER_BRANDING.companyName)} · ${escapeHtml(OWNER_BRANDING.ownerName)} · ${escapeHtml(OWNER_BRANDING.phoneDisplay)} — Çevrimdışı Tek Dosya Sürümü
  </footer>

  <script id="filter-meta" type="application/json">${safeScriptJson(jsFilterPayload)}</script>
  <script>
    (function(){
      document.documentElement.classList.add('js-enabled');
      var META = JSON.parse(document.getElementById('filter-meta').textContent);
      var bMap = {};
      META.brands.forEach(function(b){ bMap[b.id] = b; });
      function norm(s){
        return String(s || '').toLocaleLowerCase('tr-TR')
          .replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ş/g,'s').replace(/ı/g,'i').replace(/ö/g,'o').replace(/ç/g,'c');
      }

      // Fault code filters
      var fb = document.getElementById('fb');
      var fm = document.getElementById('fm');
      var fq = document.getElementById('fq');
      var fc = document.getElementById('fault-count');
      var faultCards = Array.prototype.slice.call(document.querySelectorAll('.fault-item'));

      function populateModels(){
        var bid = fb.value;
        if (bid === 'all' || !bMap[bid]){
          fm.innerHTML = '<option value="all">Önce marka seçin</option>';
          fm.disabled = true;
          return;
        }
        fm.disabled = false;
        fm.innerHTML = '<option value="all">Tüm Modeller</option>' +
          bMap[bid].models.map(function(m){ return '<option value="' + m.id + '">' + m.name.replace(/</g,'&lt;') + '</option>'; }).join('');
      }
      function applyFaultFilters(){
        var bid = fb.value, mid = fm.value, q = norm(fq.value).trim();
        var tokens = q ? q.split(/\\s+/) : [];
        var shown = 0;
        faultCards.forEach(function(el){
          var ok = true;
          if (bid !== 'all' && el.getAttribute('data-brand') !== bid) ok = false;
          if (ok && mid !== 'all'){
            var mAttr = el.getAttribute('data-models') || '';
            if (mAttr && mAttr.split(',').indexOf(mid) < 0) ok = false;
          }
          if (ok && tokens.length){
            var hay = norm(el.getAttribute('data-q') || '');
            ok = tokens.every(function(t){ return hay.indexOf(t) >= 0; });
          }
          el.classList.toggle('hidden', !ok);
          if (ok) shown++;
        });
        fc.textContent = String(shown);
      }
      fb.addEventListener('change', function(){ populateModels(); applyFaultFilters(); });
      fm.addEventListener('change', applyFaultFilters);
      fq.addEventListener('input', applyFaultFilters);

      // Brand filter helper for Models / Params / PCB
      function bindBrandFilter(selectId, selector){
        var sel = document.getElementById(selectId);
        var items = Array.prototype.slice.call(document.querySelectorAll(selector));
        sel.addEventListener('change', function(){
          var v = sel.value;
          items.forEach(function(el){
            el.classList.toggle('hidden', v !== 'all' && el.getAttribute('data-brand') !== v);
          });
        });
      }
      bindBrandFilter('mb', '.brand-model-group');
      bindBrandFilter('pb', '.param-brand-group');
      bindBrandFilter('cb', '.pcb-brand-group');
    })();
  </script>
</body>
</html>`;
}

export async function downloadFullAppHtml(
  input: Omit<FullAppExportInput, 'logoDataUrl'>
): Promise<void> {
  // When running from the single-file HTML itself, export a clean unmounted copy
  if (import.meta.env.VITE_SINGLEFILE === 'true') {
    try {
      const currentUrl = window.location.href.split('#')[0];
      if (/^https?:/i.test(currentUrl)) {
        const res = await fetch(currentUrl, { cache: 'no-cache' });
        if (res.ok) {
          const text = await res.text();
          if (text.includes('<div id="root"></div>')) {
            downloadHtmlFile('kombiklavuz-oz-isitma.html', text);
            return;
          }
        }
      }
    } catch {
      // Fallback below
    }
    const clone = document.documentElement.cloneNode(true) as HTMLElement;
    const rootEl = clone.querySelector('#root');
    if (rootEl) rootEl.innerHTML = '';
    const html = `<!doctype html>\n${clone.outerHTML}`;
    downloadHtmlFile('kombiklavuz-oz-isitma.html', html);
    return;
  }

  // Prefer the real full interactive single-file app bundle for GitHub Pages / Safari / Chrome
  try {
    const res = await fetch('./kombiklavuz-oz-isitma.html', { cache: 'no-cache' });
    if (res.ok) {
      const html = await res.text();
      if (html.includes('<div id="root">')) {
        downloadHtmlFile('kombiklavuz-oz-isitma.html', html);
        return;
      }
    }
  } catch {
    // Offline or unavailable: fall back to static HTML snapshot below
  }

  const logoDataUrl = await imageUrlToDataUrl(OWNER_BRANDING.logoSrc);
  const html = buildFullAppHtml({ ...input, logoDataUrl });
  downloadHtmlFile(
    `kombiklavuz-oz-isitma-${new Date().toISOString().slice(0, 10)}.html`,
    html
  );
}
