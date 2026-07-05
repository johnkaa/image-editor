# Image Editor

Small browser-based non-destructive image editor built with Vue 3, Vuetify,
Pinia, and TypeScript.

## Project Setup

```sh
npm install
```

### Compile and Hot-Reload for Development

```sh
npm run dev
```

### Type-Check, Compile and Minify for Production

```sh
npm run build
```

## Notes

- The original uploaded `File` is kept in Pinia and never overwritten.
- Edits are modeled as an operation object: Cropper.js selection rectangle,
  brightness, contrast, saturation, greyscale, and sepia.
- Crop is interactive through Cropper.js; tone and filter operations are shown
  live on the cropper image.
- Export uses the current Cropper.js selection and applies the same tone/filter
  pipeline to the exported canvas.
- Bonus attempted: greyscale/sepia filters and JSON operation export.
