# CyberNotes

CyberNotes es un periódico digital de seguimiento de ciberseguridad. Reúne publicaciones de fuentes oficiales sobre actualidad, incidentes y brechas, y seguridad de software. Cada ficha muestra la fecha de referencia y enlaza a la publicación original.

## Qué puedes consultar

- **Portada.** Selección de los avisos más recientes y acceso a las tres secciones temáticas.
- **Latinoamérica.** Cobertura por país, con atención a Colombia y acceso al histórico de avisos de cada región.
- **Archivo.** Búsqueda por texto o identificadores como CVE y GHSA. Puedes combinar filtros de fecha, país o región, tema y fuente.
- **Fuentes.** Directorio de organismos y catálogos con su alcance editorial y estado de lectura.

La interfaz está disponible en español e inglés y ofrece temas claro y oscuro. Los titulares, avisos y documentos enlazados conservan su idioma original.

## Cómo se prepara la edición

Cada ficha resume **qué pasó**, **a quién afecta** y **qué medidas indica la fuente oficial**. Cuando el material consultado no especifica el alcance o las medidas, la ficha lo señala. Los avisos de vulnerabilidad, las campañas preventivas y las notificaciones de brechas se distinguen según lo que publica la fuente.

El archivo conserva las publicaciones recopiladas aunque dejen de aparecer en el listado de origen. La fecha corresponde a la publicación, notificación o incorporación al catálogo oficial, según el canal. Ante una actualización, consulta el aviso original para conocer el estado más reciente.

## Cobertura

| Ámbito | Fuentes |
| --- | --- |
| Colombia | [ColCERT](https://colcert.gov.co/800/w3-propertyvalue-412601.html), [CSIRT Salud](https://csirtsalud.gov.co/boletines/) y [CSIRT-PONAL](https://cc-csirt.policia.gov.co/alertas-tips) |
| Argentina, Chile y México | [CERT.ar](https://www.argentina.gob.ar/ciberseguridad/certar/informes), [CMF Chile](https://www.cmfchile.cl/portal/principal/623/w4-propertyvalue-48784.html) y [CERT-MX](https://www.gob.mx/gncertmx/archivo/articulos) |
| Costa Rica, Ecuador, Perú y Uruguay | [CSIRT-CR](https://t.me/s/csirtcostarica), [EcuCERT](https://www.ecucert.gob.ec/alertas/), [CNSD · PCM](https://www.gob.pe/institucion/pcm/colecciones/791-alerta-integrada-de-seguridad-digital) y [CERTuy](https://www.gub.uy/centro-nacional-respuesta-incidentes-seguridad-informatica/comunicacion/noticias) |
| Alertas y explotación confirmada | [Avisos de CISA](https://www.cisa.gov/news-events/cybersecurity-advisories) y [catálogo CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) |
| Incidentes empresariales y brechas sanitarias en Estados Unidos | [SEC · EDGAR](https://www.sec.gov/edgar/search/#/category=custom&forms=8-K&items=1.05) y [HHS · Office for Civil Rights](https://ocrportal.hhs.gov/ocr/breach/breach_report_hip.jsf) |
| Seguridad de dependencias de código abierto | [GitHub Advisory Database](https://github.com/advisories) |

La cobertura depende de las publicaciones y los plazos de cada organismo. Por ejemplo, CERT.ar aporta informes del Sector Público Nacional y la CMF de Chile aporta comunicados sobre fraude financiero digital.

## Tecnología

CyberNotes utiliza JavaScript, Node.js, SQLite y GSAP. El código separa la recopilación, el archivo, las vistas y las animaciones. El diseño se adapta a móviles y a pantallas amplias, respeta la preferencia de movimiento reducido y admite una versión estática para GitHub Pages.
