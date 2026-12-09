# CyberNotes

[Español](#español) · [English](#english)

## Español

CyberNotes es un periódico digital de ciberseguridad para consultar actualidad, incidentes y brechas, y avisos de seguridad de software. Recopila publicaciones de organismos y catálogos oficiales, las sintetiza en fichas breves y mantiene un archivo consultable por fecha.

### Qué puedes consultar

- **Portada diaria.** Titulares recientes agrupados en actualidad, incidentes y brechas, y seguridad de software.
- **Cobertura regional.** Una vista de Colombia y Latinoamérica con acceso al archivo por país.
- **Archivo histórico.** Búsqueda por texto, CVE o GHSA. Los filtros de fecha, país o región, tema y fuente se pueden combinar.
- **Directorio de fuentes.** Enlaces a los canales oficiales y estado de la última consulta de cada uno.

La interfaz se adapta a móviles y pantallas amplias, está disponible en español e inglés y ofrece temas claro y oscuro. Las animaciones respetan la preferencia de movimiento reducido.

### Criterio editorial

Cada ficha resume **qué pasó**, **a quién afecta** y **qué medidas indica la fuente oficial**. Si el material consultado omite el alcance o las medidas, la ficha lo señala. Cada publicación incluye su fecha de referencia y un enlace al original. Los titulares y resúmenes conservan su idioma.

El archivo conserva las fichas aunque dejen de aparecer en el listado de origen. Según la fuente, la fecha corresponde a la publicación, la notificación o la incorporación al catálogo oficial. La cobertura de CERT.ar incluye informes de incidentes del Sector Público Nacional y la de la CMF de Chile incluye comunicados sobre fraude financiero digital.

### Arquitectura

El proyecto utiliza JavaScript, Node.js, SQLite y GSAP. Separa los adaptadores de fuentes, la normalización y el almacenamiento de publicaciones, las vistas bilingües y las animaciones. La compilación para GitHub Pages genera las páginas HTML y un índice que permite buscar y filtrar el archivo en el navegador.

## English

CyberNotes is a digital cybersecurity newspaper covering cybersecurity news, incidents and breaches, and software security advisories. It collects publications from official agencies and databases, summarizes them in short briefs, and maintains a searchable archive organized by date.

### What you can explore

- **Daily front page.** Recent headlines grouped into news, incidents and breaches, and software security.
- **Regional coverage.** A dedicated view of Colombia and Latin America with access to the archive by country.
- **Historical archive.** Search by text, CVE, or GHSA. Combine filters for date, country or region, topic, and source.
- **Source directory.** Links to official channels and the status of each source’s most recent check.

The responsive interface is available in Spanish and English and offers light and dark themes. Animations respect the user’s reduced-motion preference.

### Editorial approach

Each brief summarizes **what happened**, **who is affected**, and **what the official source recommends**. The brief identifies cases where the available material omits the scope or recommended actions. Each entry includes a reference date and a link to the original. Headlines and summaries remain in their original language.

The archive keeps entries after they disappear from the original listing. Depending on the source, the date reflects publication, notification, or addition to an official catalog. CERT.ar coverage includes national public-sector incident reports, and Chile’s CMF coverage includes public notices on digital financial fraud.

### Architecture

CyberNotes uses JavaScript, Node.js, SQLite, and GSAP. The source adapters, article normalization and storage, bilingual views, and animations live in separate modules. The GitHub Pages build generates HTML pages and a browser-readable index for searching and filtering the archive.

## Fuentes oficiales · Official sources

| Ámbito / Scope | Fuentes / Sources |
| --- | --- |
| Colombia | [ColCERT](https://colcert.gov.co/800/w3-propertyvalue-412601.html), [CSIRT Salud](https://csirtsalud.gov.co/boletines/), [CSIRT-PONAL](https://cc-csirt.policia.gov.co/alertas-tips) |
| Argentina, Chile, México / Mexico | [CERT.ar](https://www.argentina.gob.ar/ciberseguridad/certar/informes), [CMF Chile](https://www.cmfchile.cl/portal/principal/623/w4-propertyvalue-48784.html), [CERT-MX](https://www.gob.mx/gncertmx/archivo/articulos) |
| Costa Rica, Ecuador, Perú / Peru, Uruguay | [CSIRT-CR](https://t.me/s/csirtcostarica), [EcuCERT](https://www.ecucert.gob.ec/alertas/), [CNSD · PCM](https://www.gob.pe/institucion/pcm/colecciones/791-alerta-integrada-de-seguridad-digital), [CERTuy](https://www.gub.uy/centro-nacional-respuesta-incidentes-seguridad-informatica/comunicacion/noticias) |
| Alertas y explotación confirmada / Alerts and confirmed exploitation | [CISA Advisories](https://www.cisa.gov/news-events/cybersecurity-advisories), [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) |
| Incidentes empresariales y brechas sanitarias en EE. UU. / U.S. corporate incidents and healthcare data breaches | [SEC · EDGAR](https://www.sec.gov/edgar/search/#/category=custom&forms=8-K&items=1.05), [HHS · Office for Civil Rights](https://ocrportal.hhs.gov/ocr/breach/breach_report_hip.jsf) |
| Dependencias de código abierto / Open-source dependencies | [GitHub Advisory Database](https://github.com/advisories) |
