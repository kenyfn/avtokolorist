# AutoColorist — car color and style visualizer (MVP)

A web app for body shops, detailing studios and dealers. The client sees a car in 3D, picks a color
and finish for the whole body or for individual parts, saves the variant, gets a shareable link and
sends a quote request.

The interface is available in **English** (default), **Russian** and **Kazakh** — switch with the
EN / RU / KZ buttons in the header.

> **Demo status.** The catalog is not complete — it holds 6 sample models. "Demo Motors" is a
> fictional brand. The real-car models (Ferrari F40, Audi R8, Toyota Land Cruiser 200, Land Cruiser
> Prado 150) are third-party Sketchfab models with badges removed; read
> [3D model credits and licensing](#3d-model-credits-and-licensing) **before any commercial use**.
> No third-party logos or images are used in the UI.

## Quick start

Requires Node.js 20.19+ (or 22.12+) and npm.

```bash
npm install
npm run dev        # http://localhost:5173
```

Other commands:

```bash
npm run build      # type check + production build into dist/
npm run preview    # serve the build locally
npm test           # unit tests (Vitest)
```

The build is static (`base: "./"`, hash routing `#/`), so `dist/` can go to any static host or a
sub-folder of a site. The Draco decoder is bundled in `public/draco/` — no external CDN is needed.

### Demo company access

The "Business sign-in" page has quick sign-in buttons. Demo company accounts (created in the browser
on first launch, `src/services/localBackend.ts`):

| Role          | Email              | Password   |
| ------------- | ------------------ | ---------- |
| Administrator | `admin@demo.local` | `demo1234` |
| Employee      | `staff@demo.local` | `demo1234` |

To reset all demo data, clear the site data in the browser (`ccs.*` keys in localStorage).

## How to use

1. **Car** — make, model, year, body type; you can also upload your own GLB/GLTF model for a preview.
2. **Color** — swatch palette, color wheel with a brightness slider, or HEX/RGB input; recent colors.
3. **Finish** — gloss, matte, satin, metallic, pearl, chrome.
4. **Parts** — hood, roof, trunk lid, bumpers, mirror caps, wheels, spoiler (depends on the model).
   A part can also be selected by clicking it on the 3D model.
5. **Save** — summary, save variant (with a snapshot), link for the client, quote request.

Bottom bar: Reset, Compare with original (factory color), Save variant, Request a quote. 3D view:
drag to rotate, scroll/pinch or +/− to zoom, reset view, auto-rotate.

## Localization (i18n)

- `src/i18n/index.ts` — `t(phrase, params)`, the language store (`ccs.lang.v1`, default `en`),
  `loc()` for catalog texts and `dateLocale()`.
- The **English phrase is the key**: `t("Save variant")`, `t("Request #{n} sent", { n })`.
- `src/i18n/ru.ts` (Russian) defines the list of allowed phrases (`Phrase` type);
  `src/i18n/kk.ts` (Kazakh) is typed `Record<Phrase, string>`, so the type check fails if a phrase
  is missing in either dictionary.
- To add a phrase: use it in `t("…")`, then add the same key with translations to `ru.ts` and `kk.ts`.
- Catalog texts (descriptions, factory paint names) are `{ en, ru, kk }` objects (`Localized` type).
- Data labels (colors, finishes, parts, roles) are getters, so they follow the current language.
  Changing the language re-renders the app.

## Stack

| Technology                               | Why                                                                                      |
| ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| **React 19 + TypeScript**                | component UI and a strictly typed domain model                                           |
| **Vite**                                 | fast dev server and static build                                                         |
| **three.js + @react-three/fiber + drei** | physically based materials (clearcoat, metal, iridescent pearl), GLTF/Draco loading, orbit camera, soft shadows |
| **Zustand (+persist)**                   | simple state; the current configuration and language persist in localStorage            |
| **React Router (HashRouter)**            | pages and variant links without server configuration                                     |
| **Vitest**                               | tests for pure logic (colors, link encoding, validation, permissions)                    |

## Project structure

```
src/
  i18n/            ← localization: t(), language store, ru.ts / kk.ts dictionaries
  data/            ← reference data, separate from the UI
    catalog.ts       model catalog (make, model, years, bodies, factory paint, 3D asset, credits)
    bodyPresets.ts   procedural fallback bodies
    colors.ts        color swatches by group
    finishes.ts      finishes and three.js material parameters
    parts.ts         parts that can be painted separately
  domain/          ← pure business logic, no React
  services/        ← data layer (Backend interface + localStorage demo implementation)
  state/           ← Zustand stores
  three/           ← 3D: viewer, GLB loader, materials, procedural fallback car
  components/      ← reusable components, tabs, dialogs
  pages/           ← configurator, sign-in/registration, company dashboard, shared link
tests/             ← unit tests
public/models/     ← GLB models (Draco-compressed)
public/draco/      ← local Draco decoder
scripts/blender/   ← Blender pipeline for preparing models
```

## 3D model credits and licensing

All car models were downloaded from Sketchfab, processed in Blender and exported to `public/models/`.
Credits are also shown in the app on the **Car** tab, with a link to the source.

| File                   | In the app                    | Source model (author)                                                                                         | License (as stated on Sketchfab) |
| ---------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| `demo-sedan.glb`       | Demo Motors Aurora            | [Generic Sedan Car](https://sketchfab.com/models/58c33766470d46e7b2aed542650494e5) — mmcworks                  | CC BY 4.0                        |
| `demo-hatchback.glb`   | Demo Motors City              | [Car Generic Hatchback GameReady](https://sketchfab.com/models/9d21deaa0174412283965baf323133a1) — zerohitbox7 | Sketchfab Free Standard          |
| `ferrari-f40.glb`      | Ferrari F40                   | [1987 Ferrari F40](https://sketchfab.com/models/80b0cdeb364b4223a006f3be12f16dc4) — ddiaz-design               | CC BY 4.0                        |
| `audi-r8.glb`          | Audi R8 (1st gen)             | [2008 Audi R8](https://sketchfab.com/models/b708a43babc64830943cd4525a31e414) — niev                           | CC BY 4.0                        |
| `toyota-lc200.glb`     | Toyota Land Cruiser 200       | [2010 Toyota Land Cruiser](https://sketchfab.com/models/91d1e1d8e6914417b613e3b743abe1fe) — niev               | CC BY 4.0                        |
| `toyota-prado-150.glb` | Toyota Land Cruiser Prado 150 | [2013 Toyota Land Cruiser Prado](https://sketchfab.com/models/8d2aa08e92da4c698ef922a71bae8729) — Romanov13    | CC BY 4.0                        |

Changes made to every model: geometry joined and re-oriented, emblems deleted, body paint split into
separately paintable parts, textures downscaled to 1024 px, Draco compression; non-paint geometry of
the Land Cruiser 200 was also decimated.

> ⚠️ **Provenance warning — verify before commercial use.** The license shown on Sketchfab is set by
> the uploader and cannot be verified here. Some uploads show signs of not being the uploader's own
> work: the Land Cruiser 200 has a "HUMSTER3D" texture (a paid 3D model store) on its plate, and the
> F40's material names look like a video-game asset. Treat these files as **demo placeholders**:
> before selling or publicly marketing the product, buy licensed models (from the original author or
> a stock site with a commercial license) or commission your own. Real car shapes may also be
> protected as trademarks / industrial designs — check with the manufacturers.

## Adding car models (GLB/GLTF)

1. Get a model whose license allows commercial display. Put the file in `public/models/`.
2. Paintable parts are found by **material/mesh name** with regular expressions. The pipeline below
   produces `Paint_Body`, `Paint_Hood`, `Paint_Roof`, `Paint_Trunk`, `Paint_Bumpers`,
   `Paint_Mirrors`, `Paint_Spoiler`, `Paint_Rims`; everything else (glass, lights, tires) keeps its
   own material.
3. Add an entry to `src/data/catalog.ts` using the `sketchfabModel(file, parts, license, uid)` helper
   (or a manual `asset` with your own `partMap`). Descriptions and factory paint names are
   `{ en, ru, kk }`.

The model is scaled to ~4.6 m and placed on the ground automatically. If a file fails to load, a
procedural demo car is shown with an error message.

### Blender pipeline: `scripts/blender/prepare_sketchfab.py`

Import the model into its own collection (e.g. MCP for Blender → `import_asset`, or File → Import),
then in Blender's Python console:

```python
import runpy
ns = runpy.run_path("scripts/blender/prepare_sketchfab.py", run_name="prep")
ns["prepare"]("SK_ferrari-f40", ns["CARS"]["ferrari-f40"])   # prepare the collection
ns["export"]("SK_ferrari-f40", "ferrari-f40", draco=True)     # → public/models/ferrari-f40.glb
```

`prepare()` joins meshes, turns the nose to +X and puts the car on the ground, deletes emblems (by
material or by small "logo islands" in given zones), optionally decimates non-paint geometry, splits
the body paint into parts by normalized zones (along / across / height / face normal) or by object
names, detects mirror caps automatically, separates rims, and downsizes textures. A new car is a new
entry in the script's `CARS` dict plus a catalog entry.

Quick check without code: **Car** tab → "Upload your own 3D model" (the file never leaves the browser).

## Connecting a server, database and payments

- All data access goes through the `Backend` interface (`src/services/backend.ts`). To move to a
  server, implement an `httpBackend` with the same methods and change one line in
  `src/services/index.ts`. Components already handle async state, loading and errors.
- DB entities are described in `src/domain/types.ts`: `Workspace`, `User` (role), `SavedConfig`, `Lead`.
- Permission checks (`src/domain/permissions.ts`) must be duplicated on the server.
- Payments: add a plan field to `Workspace` and subscription methods to `Backend`; the UI goes into
  the dashboard's Company section.

## Implemented features

- 3D view with rotation, zoom (mouse, gestures, buttons), reset view and auto-rotate; studio lighting and shadows.
- Catalog: 6 models (2 Demo Motors + Ferrari F40, Audi R8, Toyota LC 200, Prado 150), make/model/year/body selection.
- Color: swatches in 3 groups, color wheel + brightness, validated HEX and RGB input, recent colors.
- 6 finishes with physical materials (clearcoat, metal, iridescent pearl, chrome).
- Painting individual parts, selected by clicking the model or from the list.
- "Reset", "Compare with original", "Save variant" (with snapshot), "Request a quote".
- Configuration auto-saved in the browser and validated on restore (removed models fall back to the default).
- Variant link: the whole configuration and company contacts are encoded in the URL; copy and system share.
- Companies: registration, sign-in, workspace with contacts, Administrator / Employee roles, team
  management, saved client variants, requests with statuses.
- Quote form: name, phone (normalized), email, comment, consent, automatic car and color summary.
- Upload your own GLB/GLTF model for a preview.
- English / Russian / Kazakh interface.
- Responsive (phone / tablet / desktop), keyboard navigation, visible focus, aria labels,
  `prefers-reduced-motion`, graceful handling of missing WebGL.

## Known MVP limitations

- **No server.** Companies, users, variants and requests live in one browser's localStorage. A client
  request from another device will not reach the company dashboard until an API is connected.
- **Demo authentication:** passwords are hashed on the client (salted SHA-256) — not real security.
- **3D models are demo placeholders** with unverified provenance (see above). The year does not change
  the body shape. The Audi R8 and Demo City models have no separate mirror caps.
- Screen color depends on the display; this is a visualization, not a color proof. Swatches are not
  factory paint codes.
- Pearl and chrome are real-time approximations without metallic flakes or multi-layer effects.
- No notifications (email/SMS/messengers), no payments or plans.
- Variant links are long (data in the URL); short links will come with a server.
- Variant snapshots use localStorage space (~10–15 KB each); an error is shown when it is full.
- The Russian and Kazakh translations have not been reviewed by a professional translator.
