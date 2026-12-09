# CyberNotes

[Español](#español) · [English](#english)

## Español

**Periódico digital de ciberseguridad y archivo histórico de avisos oficiales**

Como analista de ciberseguridad, diseñé y desarrollé CyberNotes para reunir alertas, notificaciones de brechas y avisos de seguridad de software que llegan por canales distintos. El proyecto convierte esas publicaciones en fichas que se pueden revisar, filtrar y contrastar con la fuente original. La cobertura regional da prioridad a Colombia y Latinoamérica.

[Ver la demo de CyberNotes](https://ipanessoc.github.io/CyberNotes/)

### El producto

- **Portada diaria y cobertura regional.** Titulares agrupados por tema y una vista de Latinoamérica con acceso al histórico por país.
- **Archivo histórico.** Búsqueda por texto, CVE o GHSA y filtros combinables de fecha, región, tema y fuente.
- **Directorio de fuentes.** Canales oficiales y estado de la última consulta de cada uno.
- **Interfaz adaptable.** Español e inglés, temas claro y oscuro y animaciones que respetan la preferencia de movimiento reducido.

### Criterio editorial

Cada ficha resume **qué pasó**, **a quién afecta** y **qué medidas indica la fuente oficial**. Indica cuándo el material disponible carece de detalles sobre el alcance o las medidas. Cada publicación incluye su fecha de referencia y un enlace al original.

El archivo conserva las fichas aunque dejen de aparecer en el listado de origen. Según el canal, la fecha corresponde a la publicación, la notificación o la incorporación al catálogo oficial.

### Desarrollo y decisiones técnicas

- **Recopilación y normalización.** Desarrollé adaptadores para fuentes con formatos distintos y un modelo común para conservar la fecha, el tipo de aviso y su enlace. [Recopilación](src/ingest.js)
- **Persistencia.** Utilicé SQLite y claves estables por fuente y publicación para aplicar correcciones sin duplicar fichas ni cambiar su fecha original. La lectura de cada canal se registra por separado. [Almacenamiento](src/store.js)
- **Publicación e interfaz.** Automaticé la generación de la edición estática con GitHub Actions e implementé filtros en el navegador y animaciones modulares con GSAP. [Flujo de publicación](.github/workflows/pages.yml) · [Filtro del archivo](src/archive-client.js)

### Autoría

**Inti Panesso Chávez** · Analista de ciberseguridad y desarrollador web. [GitHub](https://github.com/IPanessoC) · [LinkedIn](https://www.linkedin.com/in/inti-panesso-ch%C3%A1vez-2b2260362/)

## English

**Digital cybersecurity newspaper and historical archive of official advisories**

As a cybersecurity analyst, I designed and developed CyberNotes to bring together alerts, breach notifications, and software security advisories published across different channels. The project turns those publications into briefs that readers can review, filter, and verify against the original source. Regional coverage focuses on Colombia and Latin America.

[View the CyberNotes demo](https://ipanessoc.github.io/CyberNotes/)

### The product

- **Daily front page and regional coverage.** Headlines grouped by topic and a Latin American view with access to the archive by country.
- **Historical archive.** Search by text, CVE, or GHSA and combine filters for date, region, topic, and source.
- **Source directory.** Official channels and the status of each source’s most recent check.
- **Responsive interface.** Spanish and English, light and dark themes, and animations that respect reduced-motion preferences.

### Editorial approach

Each brief summarizes **what happened**, **who is affected**, and **what the official source recommends**. It indicates when the available material lacks details about scope or recommended actions. Each entry includes a reference date and a link to the original.

The archive retains entries after they disappear from the original listing. Depending on the channel, the date reflects publication, notification, or addition to an official catalog.

### Development and engineering decisions

- **Collection and normalization.** I developed adapters for different source formats and a common model that preserves each entry’s date, advisory type, and link. [Ingestion](src/ingest.js)
- **Persistence.** I used SQLite and stable keys for each source and publication to apply corrections without duplicating entries or changing their original dates. Each channel’s check is recorded separately. [Storage](src/store.js)
- **Publishing and interface.** I automated static edition builds with GitHub Actions and implemented browser-side filtering and modular GSAP animations. [Publishing workflow](.github/workflows/pages.yml) · [Archive filtering](src/archive-client.js)

### Author

**Inti Panesso Chávez** · Cybersecurity analyst and web developer. [GitHub](https://github.com/IPanessoC) · [LinkedIn](https://www.linkedin.com/in/inti-panesso-ch%C3%A1vez-2b2260362/)

## Fuentes oficiales · Official sources

| Ámbito / Scope | Fuentes / Sources |
| --- | --- |
| Colombia | [ColCERT](https://colcert.gov.co/800/w3-propertyvalue-412601.html), [CSIRT Salud](https://csirtsalud.gov.co/boletines/), [CSIRT-PONAL](https://cc-csirt.policia.gov.co/alertas-tips) |
| Argentina, Chile, México / Mexico | [CERT.ar](https://www.argentina.gob.ar/ciberseguridad/certar/informes), [CMF Chile](https://www.cmfchile.cl/portal/principal/623/w4-propertyvalue-48784.html), [CERT-MX](https://www.gob.mx/gncertmx/archivo/articulos) |
| Costa Rica, Ecuador, Perú / Peru, Uruguay | [CSIRT-CR](https://t.me/s/csirtcostarica), [EcuCERT](https://www.ecucert.gob.ec/alertas/), [CNSD · PCM](https://www.gob.pe/institucion/pcm/colecciones/791-alerta-integrada-de-seguridad-digital), [CERTuy](https://www.gub.uy/centro-nacional-respuesta-incidentes-seguridad-informatica/comunicacion/noticias) |
| Alertas y explotación confirmada / Alerts and confirmed exploitation | [CISA Advisories](https://www.cisa.gov/news-events/cybersecurity-advisories), [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) |
| Incidentes empresariales y brechas sanitarias en EE. UU. / U.S. corporate incidents and healthcare data breaches | [SEC · EDGAR](https://www.sec.gov/edgar/search/#/category=custom&forms=8-K&items=1.05), [HHS · Office for Civil Rights](https://ocrportal.hhs.gov/ocr/breach/breach_report_hip.jsf) |
| Dependencias de código abierto / Open-source dependencies | [GitHub Advisory Database](https://github.com/advisories) |
