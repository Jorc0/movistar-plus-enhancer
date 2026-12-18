# Movistar Plus+ Enhancer

Extensión para Firefox que mejora el reproductor web de [ver.movistarplus.es](https://ver.movistarplus.es/):

- **Calidad máxima.** La web limita la calidad a unos 2,5 Mbps (576p) aunque haya 1080p; la extensión quita ese tope.
- **Saltar intro.** Salta los tramos que la propia Movistar marca como saltables (créditos iniciales, avances) al entrar en ellos reproduciendo. Si buscas a mitad de uno a propósito, no lo toca.
- **Siguiente capítulo en los créditos.** Cuando empiezan los créditos finales y hay siguiente capítulo, sale una cuenta atrás de 5 segundos y después lo pone. **Cancelar** o **Esc** la para.
- **Atajos de teclado:** <kbd>Espacio</kbd> pausa/seguir · <kbd>←</kbd> <kbd>→</kbd> −10 s / +10 s · <kbd>F</kbd> pantalla completa · <kbd>M</kbd> silencio · <kbd>S</kbd> subtítulos (va pasando por los idiomas) · <kbd>A</kbd> idioma del audio.
- **Recuerda** el volumen, el idioma del audio y los subtítulos entre capítulos y canales.

Cada función se activa o desactiva desde el botón de la barra de herramientas; los cambios valen al momento en las pestañas abiertas.

[Read in English](README.md)

## Instalación

Funciona en **Firefox** y **Zen** (y otros navegadores basados en Firefox), versión 140 o posterior.

1. Descarga `movistar-plus-enhancer-<versión>.xpi` de la [última release](https://github.com/Jorc0/movistar-plus-enhancer/releases/latest).
2. Ábrelo con el navegador (o arrástralo a una ventana) y acepta.

El archivo está firmado por Mozilla y la extensión **se actualiza sola**: el navegador consulta el [manifiesto de actualizaciones](https://jorc0.github.io/movistar-plus-enhancer/updates.json) de este repositorio e instala las versiones nuevas automáticamente. Solo se distribuye aquí, no en addons.mozilla.org.

## Privacidad

La extensión no recoge ni envía nada: ni analíticas, ni telemetría, ni peticiones de red propias. Los interruptores se guardan en `storage.sync` del navegador y el volumen, audio y subtítulos recordados en `storage.local`; todo se queda en tu navegador (la sincronización del propio navegador puede copiar `storage.sync` a tus otros dispositivos). Solo funciona en `ver.movistarplus.es`.

## Desarrollo

Para cargarla temporalmente: `about:debugging#/runtime/this-firefox` → **Cargar complemento temporal…** → `manifest.json`.

```sh
bun test                              # pruebas de la lógica
npx web-ext@8 lint --self-hosted      # revisa el paquete
node herramientas/publicar.mjs        # mantenedor: firma en AMO (sin publicar), release en GitHub, docs/updates.json
```

## Aviso

Es un proyecto independiente, sin relación con Movistar, Movistar Plus+ ni Telefónica, que no lo patrocinan ni lo respaldan. Las marcas pertenecen a sus dueños.

## Licencia

[MIT](LICENSE)
