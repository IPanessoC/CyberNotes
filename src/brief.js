import { clip, plain } from './editorial.js';

function sentence(text, match) {
  return text.split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÜÑ¿¡])/u)
    .find(part => match.test(part) && !/```|\b(?:payload|proof.of.concept|exploit code|shell command)\b/i.test(part));
}

export function extractAdvisoryBrief(title, excerpt, language = 'es') {
  const text = plain(excerpt).slice(0, 3600);
  const recommendation = sentence(text, /\b(?:se recomienda|recomienda(?:n)?|insta a|aconseja|recommend(?:s|ed)?|encourages?)\b/i);
  const affected = /\b(?:afecta(?:n)?(?: a)?|dirigid[oa]s? a|productos afectados:|versions affected:|affects?)\s+([^.!?;]{6,125})/i;
  const scope = text.match(affected)?.[1] ?? title.match(affected)?.[1]
    ?? title.match(/\bvulnerabilid(?:ad|ades)(?:\s+cr[ií]ticas?)?\s+en\s+([^:;]{3,115})/i)?.[1];
  const happened = sentence(text, /\b(?:identific|detect|notific|registr|advert|reports?|vulnerab|breach|denunci|estafa|fraude|malware|archivos maliciosos)\w*/i);
  return { happened: happened ?? title, affected: scope, action: recommendation, language };
}

export function kevAction(value) {
  const action = plain(value);
  if (!/^apply mitigations (?:in accordance with|per) vendor instructions\b/i.test(action)) return { action, actionLanguage: 'en' };
  const measures = ['Aplicar las mitigaciones del fabricante.'];
  if (/\bBOD\s+26-04\b/i.test(action)) measures.push('Consultar la directiva BOD 26-04 de CISA para priorizar la actualización.');
  if (/forensics triage requirements/i.test(action)) measures.push('Seguir los requisitos de triaje forense de CISA.');
  if (/discontinue use/i.test(action)) measures.push('Dejar de usar el producto si no hay mitigaciones.');
  return { action: measures.join(' '), actionLanguage: 'es' };
}

export function normalizeBrief(brief) {
  if (!brief || typeof brief !== 'object') return null;
  const values = {};
  for (const [key, limit] of [['happened', 205], ['affected', 215], ['action', 230]]) {
    if (typeof brief[key] === 'string' && brief[key].trim()) values[key] = clip(brief[key].replace(/\s+/g, ' ').trim(), limit);
  }
  for (const key of ['language', 'actionLanguage', 'affectedLanguage']) {
    if (brief[key] === 'es' || brief[key] === 'en') values[key] = brief[key];
  }
  return values.happened || values.affected || values.action ? values : null;
}

function storedBrief(value) {
  if (typeof value !== 'string') return normalizeBrief(value) ?? {};
  try { return normalizeBrief(JSON.parse(value)) ?? {}; } catch { return {}; }
}

export function articleBrief(article, source) {
  if (article.label === 'Aviso retirado') return { happened: article.summary, language: 'es' };
  const current = storedBrief(article.brief);
  const summary = article.summary ?? '';
  const historical = extractAdvisoryBrief(article.title, summary, source?.summaryLang ?? 'es');
  if (article.source === 'github') {
    historical.affected = summary.match(/(?:Paquetes afectados|Paquete indicado): ([^.]+?(?:\.[^\s]+)*)(?=\.\s|\.$)/i)?.[1];
    historical.action = summary.match(/Versi[oó]n corregida indicada: ([^\s]+)\./i)?.[1];
    if (historical.action) historical.action = `Versión corregida indicada: ${historical.action}.`;
    historical.happened = article.title;
    historical.language = 'en';
    historical.affectedLanguage = 'es';
    historical.actionLanguage = 'es';
  } else if (article.source === 'cisa-kev') {
    historical.affected = article.title.match(/^(.+?):\s*CVE-/i)?.[1];
  } else if (article.source === 'hhs') {
    const entity = article.title.replace(/ registra una brecha de datos sanitarios$/i, '');
    historical.affected = `${entity}. ${summary.match(/Personas afectadas según el registro: [\d.,]+\./i)?.[0] ?? ''}`.trim();
  }
  const fallback = normalizeBrief(historical) ?? {};
  return {
    ...fallback, ...current,
    language: current.happened ? current.language ?? fallback.language : fallback.language,
    affectedLanguage: current.affected ? current.affectedLanguage ?? current.language : fallback.affectedLanguage ?? fallback.language,
    actionLanguage: current.action ? current.actionLanguage ?? current.language : fallback.actionLanguage ?? fallback.language,
  };
}

export function incidentFilingBrief(html, organization) {
  const text = plain(html.replace(/<ix:header\b[\s\S]*?<\/ix:header>/gi, '')).replace(/\u200b/g, ' ');
  const section = text.match(/Item\s*1\.05\s*\.?\s*Material Cybersecurity Incidents?\s*\.\s*([\s\S]{25,4200}?)(?=\s+Item\s+[1-9]\s*\.|\s+SIGNATURES\b|$)/i)?.[1];
  if (!section) return { affected: organization };
  const detected = section.match(/\b(detected|identified|discovered|became aware of)\s+([^.!?;]{12,170})/i)?.[2];
  const scope = section.match(/\b(?:access to|affected|disruption to)\s+([^.!?;]{10,135})/i)?.[1];
  return {
    happened: detected ? `The filing reports ${detected.trim()}.` : undefined,
    affected: scope ? `${organization} · ${scope.trim()}.` : organization,
    action: sentence(section, /\b(?:recommend(?:s|ed)?|advises?)\s+(?:customers|users|employees|affected individuals)\b/i),
    language: 'en',
  };
}
