# Stokara — Design-to-Code Handoff Spec (Phases 3–6)

> **Audience:** the next engineer/agent continuing this build.
> **Goal:** turn the remaining Stokara Figma screens into a clickable, app-like React prototype with the **same quality bar** as the finished Phases 0–2: pixel-faithful to Figma, every visible control does something believable, and every state change is animated softly.
> **Read this whole file before writing code.** Sections 1–5 are rules that apply to every phase. Sections 6–10 are the per-phase work. Section 11 is the done checklist.

---

## 0. TL;DR for the impatient

1. Run the app: `npm --prefix app run dev` (from the `Stokara` folder) → http://localhost:5173.
2. For **every screen**, get the design from Figma first (`get_design_context` on the node IDs listed in this spec, file key `YA2DYKM8YB6yQm2Ogk3eXE`). Never design from memory or from the screenshot.
3. Download every asset the design context returns into `app/src/assets/figma/`. **Never redraw, inline or swap an icon.**
4. Reuse the existing components in `app/src/components/**` (Button, FilterPill, TabPills, SearchBar, Modal, Drawer, Popover, Sheet, Toast, AlertBanner, EmptyState, AnimatedNumber, Kbd, PageHeader…). Don't build parallel versions.
5. Animate with the presets in `app/src/lib/motion.ts` only (`spring`, `springSoft`, `springSnappy`, `easeSoft`). No new spring numbers.
6. Every list page needs **Default / Empty / Error** states, switchable with `?state=empty|error` and the floating "State" switcher.
7. Verify each screen in the browser at **1440×1024** against the Figma screenshot before moving on. `npx tsc -p tsconfig.app.json --noEmit` must pass with 0 errors, and the console must show 0 errors.

---

## 1. Project facts

| Item | Value |
|---|---|
| Repo folder | `C:\Users\ip slim 3\Documents\Stokara` (app lives in `app/`). **Not a git repo yet.** |
| Figma file | https://www.figma.com/design/YA2DYKM8YB6yQm2Ogk3eXE/Stokara · file key `YA2DYKM8YB6yQm2Ogk3eXE` |
| Figma page | `6:6` "🖥️ Visual Design – Desktop" (all frames are 1440×1024) |
| Design system pages | `6:2` Style Guide · `6:4` Components · `6:3` Icons |
| Stack | Vite 8 · React 19 · TypeScript 7 · Tailwind v4 (`@tailwindcss/vite`, tokens in `@theme`) · `motion` 15 (`motion/react`) · react-router-dom 7 (`createBrowserRouter`) |
| Fonts | Host Grotesk 300/400/500 (`@fontsource/host-grotesk`), JetBrains Mono (`@fontsource/jetbrains-mono`) |
| Dev server | `npm --prefix app run dev` (launch config "stokara" in `.claude/launch.json`, port 5173) |
| Typecheck | `cd app && npx tsc -p tsconfig.app.json --noEmit` |
| Lint | `npm --prefix app run lint` (oxlint) |
| Min viewport | `body { min-width: 1280px }`. The design target is **1440 wide**. |
| UI language | English (all copy comes from Figma) |

**Do not add dependencies** (no UI kits, chart libs, form libs, icon packs, date libs). Everything so far is hand-built on the stack above, and that is intentional.

---

## 2. Codebase map (what exists and how to use it)

```
app/src/
  App.tsx                    MotionConfig(reducedMotion="user") → StoreProvider → Router
  main.tsx                   font imports
  index.css                  @theme tokens + typography utilities (t-*)
  lib/
    assets.ts                `icons` map: Home/Phase 1 Figma assets
    globalAssets.ts          `g` map: Phase 2 overlay assets (cp-/nt-/am-/qs- prefixes)
    motion.ts                spring presets + fadeUp/stagger variants
    format.ts                fmt, fmtSigned (uses "−" and "±0"), fmtIdrBillions, fmtPct, nowTime, noise
    hooks.ts                 useWidth (ResizeObserver)
  data/
    mock.ts                  user, warehouses, kpis, chart data, products (lowStock), activities, transferDetail…
    global.ts                palette catalog, notifications
  state/
    store.tsx                StoreProvider/useStore: products, activities, adjustStock (returns undo), toggleReorder, toast
    ui.tsx                   UIProvider/useUI: layer (palette|notifications|account|scan), adjustId/openAdjust,
                             transferOpen, notices, global keyboard shortcuts
  components/
    layout/  AppShell (route transition + global layers + ToastHost), TopBar, PageHeader/HeaderAction, nav.ts
    ui/      Button, IconButton, IconCircle, FilterPill, TabPills, SearchBar, Delta, AnimatedNumber,
             Modal (560 centered), Drawer (480 right, inset 16), Popover (anchored under top bar), Sheet (top-centered),
             Backdrop, useOverlayBehaviour (Esc, focus trap, scroll lock), ToastHost, AlertBanner, EmptyState, Kbd
    global/  CommandPalette, Notifications, AccountMenu, QuickScan
  pages/
    Placeholder.tsx          "X is on its way" stub. Replace per route as phases land.
    home/                    Home, HeroChart, Insights, LowStockPanel (exports StatusBadge, statusMeta),
                             RecentActivity, AdjustStockModal, TransferDrawer, HomeEmpty
```

### Key component APIs (reuse these)

- `Button({ variant: 'accent'|'dark'|'surface'|'soft'|'ghost', size: 'L'|'M', icon?, accentIcon?, accentMotion?: 'rotate'|'nudge', trailingIcon?, disabled })`
  - L is 48px tall, M is 40px.
  - `accent` = dark pill with a lime circle on the right. Use `accentMotion="rotate"` for plus icons and `"nudge"` for arrows.
  - `disabled` automatically switches to the disabled style.
- `IconButton({ src, label, size: 32|40 })`: Figma exports icon buttons as one SVG (circle + glyph). Pass that SVG as `src`.
- `PageHeader({ section, sectionIcon, title, description, actions })`, with each action wrapped in `<HeaderAction>` so they stagger in.
- `FilterPill({ label, value, options, onChange, icon, tone, align })`: animated dropdown.
- `TabPills({ tabs: [{key,label,count}], value, onChange })`: pill tabs with a sliding `layoutId` indicator.
- `SearchBar({ value, onChange, placeholder })`: shows a ⌘K hint. ⌘K itself opens the global palette.
- `Modal / Drawer / Popover / Sheet ({ open, onClose, label, … })`: portal, blurred backdrop, Esc, focus trap, scroll lock, enter/exit springs. **Always use these. Never write a new overlay shell.**
  - Drawer is 480 wide. Some Phase 3–6 drawers are **560** wide and some modals are 480/600/640/680, so add an optional `width` prop to `Modal` and `Drawer` (default to today's value) rather than forking them.
- `AlertBanner({ title, text, action, onDismiss })` and `EmptyState({ icon, title, text, actions })`.
- `AnimatedNumber({ value, format, duration })`: counts up when scrolled into view.
- `useStore().showToast({ message, action?: { label, onClick }, duration? })`: dark pill toast, bottom-center, 5s, with a progress hairline. **Use it for every success**. The Figma "Success · …" frames are this toast.
- `useStore().adjustStock(id, next, reason)` returns an **undo function**. Wire it to the toast's "Undo".
- `useUI().openAdjust(productId)` opens the global Adjust-stock modal. `useUI().setTransferOpen(true)` opens the TR-0182 drawer.

### Tokens (from `index.css` `@theme`)

- **Colors:**
  - Brand: `brand #c4e43a`, `brand-pressed #afd020`, `brand-subtle #eefac0`.
  - Ink: `ink #121614`, `ink-2 #474e4a`, `ink-3 #5f6762`, `ink-disabled #a9b0ac`.
  - Surfaces: `canvas #f6f7f6`, `surface #fff`, `hover #eef0ef`, `inverse #1e2321`, `overlay rgb(18 22 20/.16)`.
  - Lines: `line #e2e5e3`, `line-subtle #eef0ef`, `line-strong #cdd2cf`.
  - Charts: `chart-1 #8548ee` (purple), `chart-2 #afd020`.
  - Status: `ok/ok-bg/ok-text`, `warn/warn-bg`, `err/err-bg/err-text`, `info/info-bg/info-text`, `oos-dot`, `low-dot/low-bg/low-text`.
  - The Figma "status-warning-text" (`#9e5a08`) has no token yet, so add `--color-warn-text: #9e5a08` and use `text-warn-text`.
- **Shadows:** `shadow-md`, `shadow-lg`.
- **Typography:** use the `t-*` utilities only.

  | Utility | Size / line height | Notes |
  |---|---|---|
  | `t-display` | 64/72 | |
  | `t-h1` | 48/56 | |
  | `t-h2` | 40/48 | |
  | `t-h4` | 24/32 | |
  | `t-h5` | 20/28 | |
  | `t-h6` | | |
  | `t-xl` | | |
  | `t-lg` | 16/24 | |
  | `t-md` | 14/20 | |
  | `t-sm` | 12/16 | |
  | `t-code` | mono 12/20 | |

  Add `font-medium` for Figma "Medium" styles and `font-light` for 300. Use `tabular` for numbers in tables.
- **Radii:**

  | Figma radius | Tailwind class |
  |---|---|
  | 8 | `rounded-lg` |
  | 16 | `rounded-2xl` |
  | 24 | `rounded-3xl` |
  | full | `rounded-full` |

- **Spacing:** Figma `--space-N` = `N` px → Tailwind `N/4` (e.g. `space-12` → `gap-3`, `p-3`).

### Figma variable → Tailwind mapping cheat-sheet

| Figma var | Tailwind |
|---|---|
| `--bg-surface` | `bg-surface` |
| `--bg-surface-subtle` | `bg-canvas` |
| `--bg-hover` | `bg-hover` |
| `--bg-inverse` | `bg-inverse` |
| `--brand-default` / `--brand-subtle` | `bg-brand` / `bg-brand-subtle` |
| `--text-primary / secondary / tertiary` | `text-ink / text-ink-2 / text-ink-3` |
| `--text-inverse` | `text-white` |
| `--text-link` | `text-info` |
| `--border-subtle` | `border-line-subtle` / `bg-line-subtle` (2px dividers) |
| `--status-*-bg / -text / -icon` | `bg-ok-bg`, `text-err-text`, `bg-warn`… |
| `--shadow-lg-*` | `shadow-lg` |

---

## 3. The Figma → code workflow (mandatory for every screen)

1. **Open a Figma session once** (`create_session` with the file key) and pass the returned `sessionId` on every Figma call. Pass `skillNames: "figma-design-to-code"` on `get_design_context`.
2. **Get the frame's child nodes.** Call `get_metadata` on the frame ID (table in each phase below) to list children. The full-frame design context is usually "sparse" (too big). When it is, call `get_design_context` **on each visible child** (Page Header actions, KPI cards, Tabs, Toolbar, Table, Modal, Drawer…) in one parallel batch.
3. **Treat the returned React+Tailwind as a reference, not as code to paste.**
   - Replace absolute positioning with flex/grid.
   - Replace `var(--…)` arbitrary values with our tokens (cheat-sheet above).
   - Replace Figma component instances with our components:

     | Figma component | Our component |
     |---|---|
     | Button | `Button` |
     | Tab Pill | `TabPills` |
     | Filter Pill | `FilterPill` |
     | Search Bar | `SearchBar` |
     | Tag / Status / Stock Bar | Existing helpers in `LowStockPanel` (promote them to `components/ui` when reused) |
     | Modal / Drawer | `Modal` / `Drawer` |
     | Icon Button | `IconButton` |
     | Kbd | `Kbd` |
     | Avatar | Initials circle (`bg-brand-subtle t-sm font-medium`) |

4. **Assets:**
   - Every `https://www.figma.com/api/mcp/asset/…` URL must be downloaded with `curl -sL "<url>" -o app/src/assets/figma/<prefix>-<name>.<ext>`.
   - The URLs expire after 7 days, so download them immediately.
   - Check the real file type: Figma sometimes serves **JPEG under a `.png` URL**. Run `file x.png` and rename to `.jpg` if needed.
   - Register assets in a per-phase map file (pattern: `lib/globalAssets.ts`) and import from it. Use one prefix per feature: `inv-`, `pd-`, `ap-` (add product), `wh-`, `tr-`, `sp-`, `po-`, `an-`, `rp-`, `st-` (settings).
   - **Never** redraw an icon, inline its SVG paths, recolor it via editing, or substitute a similar icon.
   - Keep the SVG's native width/height. Size only the wrapper (`size-4`, `size-[18px]`…).
   - If you need a white version of a dark icon on a dark circle, use the exported white variant if Figma has one. Otherwise CSS `brightness-0 invert` is acceptable (the palette does this).
   - **Do not import a file named `export.svg` as `export`** (reserved word). Name it `exportBtn` etc.
5. **Interactivity.** Decide what each control should do (see each phase). Nothing visible should be dead: buttons navigate, open an overlay, mutate state with a toast, or at minimum show an honest toast ("Coming in Phase N").
6. **Verify** (section 5) before moving to the next screen.

---

## 4. Motion & interaction language (match this exactly)

The user explicitly loves the current feel: **"full, soft, polished animations."** Keep it consistent:

| Situation | Recipe |
|---|---|
| Route change | Already handled by `AppShell`: fade + 16px rise in, 8px rise out (`mode="wait"`) |
| Page sections entering | `initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}}` with `springSoft`, `viewport={{once:true, margin:'-60px'}}`. Stagger siblings by 0.06–0.08s. Put the delay **inside the `whileInView` transition** so hover transitions don't inherit it. |
| Cards | `whileHover={{ y: -2 }}` (lift), corner arrow icons rotate 45° on hover |
| Tabs / segmented / range pills | Sliding background with a **unique** `layoutId` per control (`"inv-tabs"`, `"po-status"`…), `springSnappy` |
| Numbers | `AnimatedNumber` for KPIs. For values that change (stock qty, totals), roll them: `AnimatePresence mode="popLayout"` keyed by the value, y ±8 + blur. |
| Lists / table rows | Rows `layout`, enter `{opacity:0,y:-12,scale:.98}`, exit `{opacity:0,x:24}`. Filtering and sorting re-flow with `layout`. |
| Bars / progress / gauges | Grow from 0 on view (`width` or `scaleY`) with `springSoft`, staggered |
| Overlays | Use the shared `Modal/Drawer/Popover/Sheet`, which already have blur backdrop + spring + Esc + focus trap |
| Buttons | `Button` already has hover y-1 / tap 0.97 and an accent circle rotate/nudge. Icon-only buttons: settings rotate 60°, close rotate 90°, bell wiggles. |
| Success | Toast with Undo when the action is reversible |
| Loading | Swap the label ("Export" → "Exporting…") with a y-6 crossfade and a 1–1.6s fake delay, then a toast |
| Validation errors | Field ring turns `err`, a message fades in below, and the field shakes `x:[0,-6,6,-4,4,0]` once |
| Reduced motion | Respected globally by `MotionConfig reducedMotion="user"`. Don't bypass it. |

**Gotchas we hit (avoid them):**

- `AnimatePresence mode="popLayout"` needs its direct child to accept a `ref`. If the child is your own component, give it a `ref` prop and pass it to the root `motion.*` element (React 19 lets you pass `ref` as a normal prop). Otherwise exit animations hang and removed items stay on screen.
- Don't animate `backgroundColor` with `animate` and `whileHover` on the same element that also has an `exit`. Use CSS `transition-colors` + `hover:` for background hovers instead.
- Every `layoutId` must be unique across everything that can be mounted at the same time.
- When the in-app browser pane is **hidden**, `requestAnimationFrame` stops: animations freeze and count-ups show 0. That is **not a bug**. Show the pane (or check `document.visibilityState`/an rAF probe) before judging animations.
- The in-app browser may crop wide screenshots. To see the full 1440 layout, temporarily run `document.documentElement.style.zoom='0.72'` in the console, take the screenshot, then **reset it to `''`**. Use `getBoundingClientRect()` to confirm exact positions against Figma.

---

## 5. Verification loop (do this for every screen)

1. Set the browser viewport to **1440×1024**.
2. Open the route and compare with the Figma screenshot returned by `get_design_context`/`get_screenshot`. Check:
   - spacing, sizes, type styles, colors, radii;
   - **every icon is the right asset in the right slot at the right size**.
3. Click through **every** interaction listed for that screen, including Esc, overlay backdrop clicks, Undo on toasts, and empty/error states via `?state=`.
4. `read_console_messages` with onlyErrors → must be empty.
5. `npx tsc -p tsconfig.app.json --noEmit` → exit 0.
6. Reset the viewport/zoom when done.

---

## 6. Already delivered (Phases 0–2) — do not rebuild, only extend

### Phase 0 — Foundation

Tokens and typography, Figma asset pipeline, motion presets, formatters, the store, and all shared UI/overlay components listed in section 2.

### Phase 1 — Home (`/`)

- **Frames:** Default `102:3025`, Empty `174:19186`, Error `181:22616`, Modal · Adjust stock `181:21666`, Drawer · Transfer detail `181:22141`.
- **Hero chart:**
  - KPIs scale with the Warehouse filter.
  - Series tabs (On hand / Inbound / Outbound).
  - 132 bars grow in with a stagger.
  - The Figma line SVGs are revealed with a clipPath.
  - Event markers.
  - A tooltip follows the brush.
  - The brush is draggable and resizable, and clicking jumps it.
  - Range pills 1W…MAX.
- **Insights:** 4 cards (Stock alerts, Inbound vs outbound, Warehouse capacity gauge with a conic sweep, Reorder suggestions dot matrix).
- **Low stock panel:**
  - Tabs: Low stock / Recent movements / Pending POs.
  - Search and a status filter.
  - Clicking a row opens Adjust stock.
  - Reorder toggles to "Added" with an Undo toast.
- **Recent activity:** live list; new adjustments appear at the top. Clicking TR-0182 opens the Transfer drawer.
- **Adjust stock modal:**
  - Hold-to-repeat ± stepper with a rolling number and a delta badge.
  - Reason chips and a note field.
  - Confirm updates the store, logs an activity and shows a toast with Undo.
- **Empty state:** "Import CSV" fakes loading, then switches to Default with a toast.
- **Error state:** dismissible "ERP sync failed" banner.
- **DemoSwitcher:** floating at the bottom-left; switches Default/Empty/Error via `?state=`.

### Phase 2 — Global layer (available on every route)

| Feature | Figma node | How it opens | What it does |
|---|---|---|---|
| Command palette | `175:21248` idle, `175:21931` results | ⌘/Ctrl K, top-bar (?) | Search over products/POs/transfers/actions. ↑↓ moves, Enter opens, ⌘Enter opens a new tab. Actions run nav/scan/adjust/transfer. |
| Notifications | `175:20561`, empty `175:19958` | Bell | Tabs All/Alerts/Approvals; Today/Yesterday/Earlier groups; unread dots and an "N new" roll. Approve removes the card (toast + Undo), Review/Create PO navigate, Mark all as read. Shows the empty state when a tab has no items. |
| Account menu | `175:23269` | Click avatar/name | Profile/Settings → `/settings`, Keyboard shortcuts toast, Help toast, Log out toast, workspace switcher toast |
| Quick scan | `175:22602` | `S`, palette "Scan barcode" | Laser sweeps ~1.5s, then shows the detected product with a live stock bar. Adjust → global modal. Transfer/Receive/Open product navigate. Print label shows a toast. Manual code entry with a shake on an unknown code. |
| Shortcuts | — | — | `G W` warehouses, `G F` analytics, `G I` inventory, `G H` home, `N P` / `N T` / `N O` new product/transfer/PO, `⌘ ,` settings, `?` shortcuts toast |

**Known limitations:**

- The bell's orange dot is baked into the exported SVG, so it shows even with 0 unread.
- Inactive nav items use the outline icon as their active icon. Confirm the correct active icons when building each module.

---

## 7. Phase 3 — Inventory & Product (biggest phase, do it first)

### 7.1 Routes

| Route | Screen |
|---|---|
| `/inventory` | Inventory list (Default / Empty / Error / Success toast) |
| `/inventory/new?step=1..5` | Add product wizard (5 steps) |
| `/inventory/:id` | Product detail, tab via `?tab=overview\|stock\|movements\|variants\|suppliers` |

Replace the `Placeholder` for `/inventory` in `App.tsx` and add the child routes. The nav highlight must stay on "Inventory" for all `/inventory/*` routes (TopBar already uses `startsWith`).

### 7.2 Figma frames

| Screen | Frame | Key children |
|---|---|---|
| Inventory / Default | `110:1492` | Page Header `110:1593`, KPI cards `110:1653`, Tabs `110:1835`, Toolbar `110:1857`, Product table `110:1905` |
| Inventory / Empty | `111:2012` | Get started `111:2362` |
| Inventory / Error | `120:11970` | Alert Banner `120:11979`, Product table `120:12141` (shorter) |
| Inventory / Modal · Adjust stock | `111:2412` | Modal `111:2669` (same modal as Home → reuse the global one) |
| Inventory / Drawer · Product detail | `111:2721` | Drawer `111:2978` (quick-view drawer from a table row) |
| Inventory / Success · Product published | `4008:23434` | Toast `4008:23687` |
| Add product / Step 1 · Basic info | `124:3109` | Body `124:3246`, Form Action Bar `124:3280` |
| Add product / Step 1 · Validation | `124:3544` | Body `124:3660` (error states) |
| Add product / Step 2 · Pricing & supplier | `126:3621` | Body `126:3626`, Action bar `126:3694` |
| Add product / Step 2 · Validation | `4010:27891` | |
| Add product / Step 3 · Stock & locations | `126:4039` | Body `126:4044` |
| Add product / Drawer · Select bin | `126:4454` | Drawer `126:4534` |
| Add product / Step 3 · Validation | `4010:28367` | |
| Add product / Step 4 · Variants | `127:4424` | Body `127:4429` |
| Add product / Step 4 · Validation | `4010:28843` | |
| Add product / Step 5 · Review | `127:4923` | Body `127:4928` |
| Add product / Modal · Discard changes | `127:5290` | Modal `127:5376` (480 wide) |
| Product detail / Overview | `128:5090` | Body `128:5240` |
| Product detail / Stock by location | `141:6152` | Body `141:6157` |
| Product detail / Movements | `141:7001` | Body `141:7006` |
| Product detail / Variants | `141:7901` | Body `141:7906` |
| Product detail / Suppliers | `4010:27351` | Body `4010:27354` |
| Product detail / Empty | `142:6350` | Body `142:6355` |
| Product detail / Modal · Adjust stock | `142:7025` | Modal `142:7492` |
| Product detail / Drawer · Transfer stock | `142:7553` | Drawer `142:8020` |
| Product detail / Success · Stock adjusted | `4008:23697` | Toast `4008:24149` |

### 7.3 Data

Create `app/src/data/inventory.ts`:

- Grow the product catalog to ~30 realistic packaging/warehouse SKUs. Keep the 5 existing ids `p1…p5` and names **unchanged** (Home, the palette and scan depend on them).
- Fields: `id, name, variant?, sku, barcode, category, unit, warehouse, zone, bin, onHand, max, rop, minQty, maxQty, cost, price, supplierId, status ('active'|'draft'|'archived'), image?, variants[], locations[] (warehouse, bin, qty), movements[] (date, type, qty, ref, user)`.
- Header copy says **"1,248 products across 5 warehouses"**. Show 1,248 as the total count (pagination text such as "1–25 of 1,248") while only rendering the mock rows. That is fine for a prototype.
- Move `products` state into the store, so the Inventory list, Home low-stock and the palette all read the same live data. Add store actions:
  - `addProduct(p)` (prepend; returns the id);
  - `updateProduct(id, patch)`;
  - `archiveProducts(ids)` (returns undo);
  - `transferStock(id, from, to, qty)` (returns undo; logs a "transfer" activity).

### 7.4 Inventory list — behaviour

- **Header actions:** pull them from the design. Typically:
  - Warehouse FilterPill, Period/Category FilterPill.
  - Export: "Exporting…" label → CSV toast.
  - Accent "Add product" with a rotating plus → `/inventory/new?step=1`.
- **KPI cards:** count up on view and react to the Warehouse filter (same pattern as the Home KPIs).
- **Tabs** (from Figma, e.g. All products / Low stock / Out of stock / Drafts, with counts): filter the table. The counts are live.
- **Toolbar:**
  - SearchBar (name / SKU / barcode, case-insensitive);
  - filter pill(s);
  - optional view toggle if present in Figma.
- **Table:**
  - Header sort: click a column to toggle asc/desc, then off. The sort icon rotates/flips.
  - Row checkbox + select-all → a floating bulk bar slides up from the bottom: "N selected · Adjust · Transfer · Archive". Archive gives a toast with Undo.
  - Clicking a row opens **Drawer · Product detail** (quick view) with "Open full page" → `/inventory/:id`.
  - Per-row action button (Adjust or ⋯ menu, per Figma) → `openAdjust(id)`.
  - StockBar + StatusBadge per row, reusing the Home components (promote `StockBar`/`StatusBadge` to `components/ui/Stock.tsx`).
  - Pagination: page buttons with a sliding pill.
- **Empty** (`?state=empty`): "Get started" block per Figma.
  - Import CSV: fake progress, then switch to Default with a toast.
  - Add product → wizard.
- **Error** (`?state=error`): AlertBanner per Figma (dismissible; its action goes to `/settings?tab=integrations`) plus the table in the shorter error layout.
- **Success:** after publishing from the wizard, land on `/inventory` with the new product **at the top of the table with a lime highlight that fades out over ~1.5s**, plus the toast from `4008:23687`, whose action ("View") goes to the product.

### 7.5 Add product wizard — behaviour

- **One page component, step from `?step=`.**
  - The stepper (in the Page Header or Body per Figma) shows done ✓, current, and upcoming.
  - Completed steps are clickable to go back.
- **Step transitions:** content slides x ±24 with a fade, in the direction of travel. The stepper indicator moves with `layoutId`.
- **Form Action Bar** (sticky bottom bar, 64px, from Figma): Cancel/Back · Save draft · Next (accent, nudge arrow). On step 5 it shows "Publish product".
- **Validation** (the "· Validation" frames show the exact error look):
  - "Next" validates the current step.
  - Invalid fields get an err ring + message, then shake once, and focus moves to the first invalid field.
  - The bar shows an error summary if Figma has one.
  - Step 1: name, SKU (auto-suggested from the name, editable, must be unique vs catalog), category, unit.
  - Step 2: cost > 0, price ≥ cost (show margin % live), supplier required.
  - Step 3: at least one location with qty ≥ 0; ROP < max; "Select bin" opens **Drawer · Select bin** (`126:4534`), a searchable bin grid/list where clicking picks and closes, and the picked bin animates into the field.
  - Step 4: variants are optional. "Add variant" adds a row with an enter animation; removing animates out. Duplicate variant names are an error.
  - Step 5: read-only review cards. Each card's "Edit" jumps to its step. "Publish" fakes 1.2s loading, then calls `addProduct`, navigates to `/inventory` and shows the success toast.
- **Leaving with unsaved changes** (Cancel, the top-bar nav, or browser back via `useBlocker`) opens **Modal · Discard changes** (`127:5376`, 480 wide): "Keep editing" / "Discard".
- **Save draft:** toast "Draft saved". The product appears in the Drafts tab.
- Keep the form state in a wizard-level `useReducer` so going back and forth preserves values.

### 7.6 Product detail — behaviour

- **Page header:** breadcrumb Inventory / product name; actions per Figma (Adjust stock → global modal, Transfer → Drawer · Transfer stock, ⋯ / Edit).
- **Tabs:** Overview / Stock by location / Movements / Variants / Suppliers, synced to `?tab=` with a sliding pill. Tab content crossfades with x ±12.
- **Overview:** product image/card, key stats (on hand, available, reserved, days of cover…) with count-ups, a stock chart (reuse the HeroChart patterns: bars grow, line reveal) and an info list.
- **Stock by location:** per-warehouse/bin rows with stock bars. Clicking a row opens the transfer drawer prefilled with that location as "from".
- **Movements:** filterable log (type pills: All/Inbound/Outbound/Adjustments/Transfers) and a date FilterPill. New adjustments made in this session appear at the top with an enter animation.
- **Variants / Suppliers:** tables per Figma. A "Preferred supplier" toggle updates with a toast.
- **Empty** (`142:6350`, a product with no stock/movements): use it for products with no history (e.g. newly published ones).
- **Modal · Adjust stock** (`142:7492`): the same modal as Home. Make sure it fits the product-detail context (breadcrumb/subtitle). Success shows the toast from `4008:24149`.
- **Drawer · Transfer stock** (`142:8020`):
  - From/To warehouse pickers (To excludes From).
  - Qty stepper limited to the available quantity at From.
  - Optional note.
  - "Create transfer" fakes loading, then calls `transferStock` and shows a toast with Undo. The location rows re-animate.

### 7.7 Phase 3 acceptance criteria

- [ ] All 26 frames in 7.2 are reachable by clicking (no URL typing needed except `?state=`).
- [ ] Search, sort, tab filter, select/bulk, pagination all work on the list.
- [ ] Wizard: you cannot pass a step with invalid data; values persist across steps; Discard modal guards leaving; Publish adds the product everywhere (list, palette search, Home if low).
- [ ] Adjusting stock anywhere (Home, list, detail, palette, scan) updates every view consistently.
- [ ] Empty/Error/Success states match Figma.

---

## 8. Phase 4 — Warehouses & Transfers

### 8.1 Routes

`/warehouses`, `/warehouses/:id?tab=overview|zones`, `/transfers` (`?view=list|board`), `/transfers/new`, `/transfers/:id`.

### 8.2 Figma frames

| Screen | Frame | Key children |
|---|---|---|
| Warehouses / List | `145:7217` | Summary `145:7324`, Toolbar `145:7707`, Grid `145:7743` |
| Warehouses / Empty | `145:6960` | Get started `145:7121` |
| Warehouses / Error | `4009:25720` | Alert Banner `4009:26202`, Error `4009:26227` |
| Warehouses / Drawer · Add warehouse | `147:8475` | Drawer `147:8869` (**560** wide) |
| Warehouse detail / Overview | `146:8029` | Tabs `146:8163`, Top `146:8179`, Row 2 `146:8407` |
| Warehouse detail / Zones & bins | `146:8616` | Body `146:8758` |
| Warehouse detail / Drawer · Bin detail | `147:9100` | Drawer `147:9246` |
| Transfers / List | `151:9384` | KPI cards `151:9486`, Tabs `151:9746`, Toolbar `151:9766`, Transfer table `151:9800` |
| Transfers / Board | `152:9976` | Toolbar `152:10082`, Board `152:10118` |
| Transfers / Empty | `151:9135` | Get started `151:9291` |
| Transfers / Error | `4009:26240` | Alert Banner `4009:26439`, Error `4009:26458` |
| Transfers / Success · Transfer created | `4008:24406` | Toast `4008:24518` |
| Create transfer | `153:10265` | Body `153:10392`, Form Action Bar `153:10708` |
| Transfers / Drawer · Add items | `154:10529` | Drawer `154:10630` (560) |
| Transfer detail / In transit | `152:10450` | Route `152:10554`, Row `152:10638` |
| Transfer detail / Modal · Receive transfer | `154:10783` | Modal `154:10907` (**680** wide) |
| Transfer detail / Received | `4009:28224` | Alert Banner `4009:28432` |
| Transfer detail / Modal · Resolve discrepancy | `4009:28595` | Modal `4009:28937` (640) |
| Transfer detail / Completed | `4009:29040` | Alert Banner `4009:29245` |
| Transfer detail / Success · Received | `4008:24159` | Toast `4008:24256` |

### 8.3 Data

`data/warehouses.ts`:

- Fields: Jakarta, Surabaya, Semarang, Bandung, Medan — id, city, address, manager, capacity %, SKU count, zones[] → bins[] (code like `B-01`, capacity, used, products).
- Keep the utilization numbers consistent with Home: highest Jakarta 96%, lowest Medan 54%, average 78%.

`data/transfers.ts`:

- ~15 transfers with statuses `draft | in_transit | arriving | received | discrepancy | completed | cancelled`.
- Fields: from, to, items[] (productId, qty, receivedQty), ETA, carrier, timeline events.
- **TR-0182 must match the existing Home drawer (`transferDetail` in `mock.ts`)**: Semarang → Surabaya, in transit, ETA 14:00.
- Heads-up: the Figma copy is itself inconsistent. The palette result says "Surabaya → Semarang" and the notification says "102 km from Semarang". Use the Home drawer direction as the data truth, and ask the user before rewriting the other two strings.

Store actions:

- `createTransfer(draft)`;
- `advanceTransfer(id, status)`;
- `receiveTransfer(id, lines)`, where received quantities update product `onHand` at the destination and log an activity;
- `resolveDiscrepancy(id, resolution)`.

### 8.4 Behaviour

- **Warehouses list:**
  - Summary cards count up.
  - Grid of warehouse cards: utilization bars grow on view; hovering lifts the card; clicking opens the detail page.
  - Toolbar search/filter re-flows the grid with `layout`.
  - "Add warehouse" opens a 560 drawer form (name, code, address, manager, capacity) with validation. Save adds the card at the start with a highlight and shows a toast.
- **Warehouse detail:**
  - Tabs Overview / Zones & bins.
  - Overview charts animate in.
  - Zones & bins: a zone selector and a bin grid colored by fill level (empty → full scale from Figma). Hovering a bin shows a tooltip; clicking opens **Drawer · Bin detail** (products in the bin, qty, last movement, "Move stock" → transfer drawer).
- **Transfers list/board:**
  - A view toggle (List / Board) with a sliding pill, kept in `?view=`.
  - List: tabs by status with live counts, search, sort.
  - Board: columns by status. Cards are **draggable between adjacent columns** (pointer-based with Motion `drag`; snap into the column; the count badges update). Dropping into "Received" opens the Receive modal instead of moving directly.
  - Clicking a row/card opens `/transfers/:id`. TR-0182 opens its detail page; the Home drawer remains the quick view.
- **Create transfer:**
  - From/To pickers, schedule date, carrier.
  - Items table, filled through "Add items" → 560 drawer: searchable products with a qty stepper (limited to the available quantity at From) and multi-select; "Add N items" animates the rows into the table.
  - The Form Action Bar has Save draft / Create transfer.
  - Validation: From ≠ To, ≥1 item, qty > 0.
  - Success: navigate to `/transfers` with the new row highlighted and the toast from `4008:24518`.
- **Transfer detail:**
  - Route card: from → to with an animated progress line; the truck icon moves along it to the % progress.
  - Timeline and items.
  - "Receive" opens the 680 modal: per-line received qty steppers prefilled with the sent qty. Lines with differences are flagged live.
    - If everything matches → Completed state (banner `4009:29245`) and the toast from `4008:24256`.
    - If there is a discrepancy → Received state (banner `4009:28432`) with "Resolve" → 640 modal (reason per line: damaged / short-shipped / found later; action: write-off or create return) → Completed.

### 8.5 Phase 4 acceptance criteria

- [ ] All 20 frames in 8.2 are reachable by clicking.
- [ ] Board drag-and-drop works, and counts and list tabs stay in sync with board moves.
- [ ] Receiving a transfer changes stock on the product detail "Stock by location" and on Home.
- [ ] Empty/Error/Success states match Figma.

---

## 9. Phase 5 — Suppliers & Purchase Orders

### 9.1 Routes

`/suppliers`, `/suppliers/:id?tab=overview|products`, `/purchase-orders`, `/purchase-orders/new`, `/purchase-orders/:id`.

### 9.2 Figma frames

| Screen | Frame | Key children |
|---|---|---|
| Suppliers / List | `157:11472` | Tabs `157:11575`, KPI cards `157:11591`, Toolbar `157:11851`, Supplier table `157:11876` |
| Suppliers / Empty | `157:11242` | Get started `157:11399` |
| Suppliers / Error | `4009:26471` | Alert Banner `4009:26677`, Error `4009:26696` |
| Suppliers / Drawer · Add supplier | `158:12865` | Drawer `158:13211` (560) |
| Supplier detail / Overview | `158:11759` | Body `158:11903` |
| Supplier detail / Products & pricing | `158:12412` | Body `158:12538` |
| Purchase orders / List | `159:12954` | Tabs `159:13057`, KPI cards `159:13076`, Toolbar `159:13335`, PO table `159:13368` |
| Purchase orders / Empty | `159:12721` | Get started `159:12877` |
| Purchase orders / Error | `4009:26709` | Alert Banner `4009:26926`, Error `4009:26945` |
| Purchase orders / Modal · Approve PO | `160:14201` | Modal `160:14558` |
| Purchase orders / Success · PO approved | `4008:24266` | Toast `4008:24396` |
| Create PO | `159:13770` | Body `159:13871`, Form Action Bar `159:14221` |
| PO detail / Draft | `4006:21488` | Tracker `4006:21491`, Row `4006:21498` |
| PO detail / Awaiting approval | `4006:21850` | Alert Banner `4006:22026` |
| PO detail / Partially received | `160:13764` | Tracker `160:13898`, Row `160:13959` |
| PO detail / Received | `4006:22589` | Alert Banner `4006:22765` |
| PO detail / Rejected | `4006:22220` | Alert Banner `4006:22396` |
| PO detail / Cancelled | `4006:22965` | Alert Banner `4006:23141` |
| Purchase orders / Modal · Reject PO | `4006:23288` | Modal `4006:23370` |
| Purchase orders / Drawer · Receive goods | `160:14696` | Drawer `160:14799` (560) |

### 9.3 Data

`data/suppliers.ts`:

- ~10 suppliers (PT Sinar Logistik, PT Kemasan Jaya, CV Plastindo… names already used in Phase 2 copy).
- Fields: contact, lead time, on-time %, rating, payment terms, products with unit prices.

`data/purchaseOrders.ts`:

- ~18 POs.
- Status machine: `draft → awaiting_approval → approved → partially_received → received`, plus the side exits `rejected` and `cancelled`.
- **Required consistency with Phase 2:**
  - **PO-2214** (PT Kemasan Jaya, IDR 12.1M, requested by Andi R.) is `awaiting_approval`.
  - **PO-2211** (CV Plastindo, IDR 4.8M) is `awaiting_approval`.
  - **PO-2207** (PT Sinar Logistik, Stretch Film 500mm × 48, IDR 18.4M) is `partially_received`.

Store actions:

- `createPO`, `submitPO`, `approvePO`, `rejectPO(reason)`, `cancelPO`, `receivePO(lines)`. Receiving updates product `onHand` and logs inbound activity.
- **Approving PO-2214/PO-2211 here must also remove the matching approval from Notifications**, and vice versa (approving from Notifications sets the PO status). Lift the notification approvals to derive from PO state.

### 9.4 Behaviour

- **Suppliers list:**
  - Tabs (e.g. All / Preferred / Inactive).
  - KPI cards; table with rating stars/on-time bars that animate.
  - "Add supplier" opens a 560 drawer form with validation and a success toast.
  - Clicking a row opens the detail page.
- **Supplier detail:**
  - Overview: performance charts and the open POs list.
  - Products & pricing: an editable price table where clicking a price opens an inline input; Enter saves with a highlight flash and a toast.
  - "Create PO" opens `/purchase-orders/new?supplier=<id>` prefilled.
- **PO list:**
  - Status tabs with counts; KPI cards; search/sort.
  - Row actions per status: Approve → **Modal · Approve PO** (summary + confirm), which flips the row status pill with an animation and shows the toast from `4008:24396` with Undo.
  - Header "Create PO" accent button → the form.
- **Create PO:**
  - Supplier picker (prefill from the query); line items with product search, qty stepper, unit price from the supplier price list (editable).
  - Live subtotal/tax/total that roll on change.
  - Expected delivery date and notes.
  - The Form Action Bar has Save draft / Submit for approval.
  - Validation: supplier, ≥1 line, qty > 0.
  - Prefill entry points: Home "Create PO", Notifications "Create PO" on the Stretch Film alert (prefill Stretch Film 500mm with the suggested qty 200), palette "Create PO with …", Reorder suggestions (Phase 6).
- **PO detail:**
  - The **Tracker** stepper reflects the status machine; the current step pulses softly and completed steps check in.
  - State banners per Figma (Awaiting approval / Received / Rejected / Cancelled).
  - Actions per status:
    - Draft: Submit, Edit, Delete.
    - Awaiting: Approve (modal) / Reject → **Modal · Reject PO** (reason chips + required note).
    - Approved / Partially received: "Receive goods" → 560 drawer with per-line received qty (prefilled with the remaining qty), lot/expiry fields if present in Figma, and "Confirm receipt", which goes to Partially received or Received. Stock updates.
    - Any open PO: Cancel (confirm).

### 9.5 Phase 5 acceptance criteria

- [ ] All 20 frames in 9.2 are reachable by clicking.
- [ ] The PO status machine is enforced: buttons only appear in valid states, and every transition animates the tracker + banner.
- [ ] Notifications ↔ PO approvals stay in sync. Receiving updates stock everywhere.
- [ ] Create-PO prefill works from all four entry points listed above.

---

## 10. Phase 6 — Analytics, Reports & Settings

### 10.1 Routes

`/analytics` (module tabs: `/analytics` overview, `/analytics/forecast`, `/analytics/reorder`), `/reports`, `/reports/stock-valuation`, `/settings` (`?tab=general|users|integrations|notifications`).

### 10.2 Figma frames

| Screen | Frame | Key children |
|---|---|---|
| Analytics / Overview | `161:14611` | Module tabs `161:15767`, Overview timeline `161:14690`, Main area `161:14974`, Row A `161:15303`, Row B `161:15417` |
| Analytics / Empty | `161:15780` | Get started `161:15893` |
| Analytics / Error | `4009:27198` | Alert Banner `4009:28192`, Error `4009:28211` |
| Forecasting / Demand forecast | `162:14936` | Body `162:15065` |
| Forecasting / Reorder suggestions | `162:15354` | Toolbar `162:15468`, Table card `162:15493`, Form Action Bar `162:15828` |
| Analytics / Modal · Create POs | `162:15896` | Modal `162:15996` (640) |
| Reports / Library | `163:16101` | Templates `163:16204`, Toolbar `163:16307`, Saved table `163:16327` |
| Reports / Empty | `163:15865` | Get started `163:16023` |
| Reports / Error | `4009:26958` | Alert Banner `4009:27166`, Error `4009:27185` |
| Reports / Stock valuation | `163:16520` | Filters `163:16625`, KPIs `163:16656`, By warehouse `163:16688`, Detail table `163:16749` |
| Reports / Modal · Export & schedule | `163:16909` | Modal `163:17051` (600) |
| Settings / General | `165:16797` | Body `165:16961`, Form Action Bar `165:17283` |
| Settings / Users & roles | `165:17353` | Body `165:17461` |
| Settings / Drawer · Invite people | `165:18509` | Drawer `165:18658` (560) |
| Settings / Success · Invites sent | `4008:24528` | Toast `4008:24652` |
| Settings / Integrations | `165:17835` | Body `165:17942` |
| Settings / Notifications | `165:18173` | Body `165:18280` |

### 10.3 Behaviour

- **Analytics overview:**
  - Module tabs (Overview / Demand forecast / Reorder suggestions) with a sliding pill; each tab is its own route.
  - Charts are hand-built SVG/divs (no chart lib): bars grow, lines reveal via clipPath, donuts sweep via conic mask (see `Insights.tsx` gauge), hover tooltips.
  - Period FilterPill re-computes values with rolling numbers.
- **Demand forecast:**
  - A history line plus a forecast line (dashed) with a confidence band that fades in after the line draws.
  - A product/SKU selector changes the series with a morph (animate path `d` or crossfade).
- **Reorder suggestions:**
  - Table of SKUs below ROP with suggested qty steppers and select checkboxes.
  - The Form Action Bar shows "N selected · IDR total" (rolling) with **Create POs** → 640 modal grouped by supplier → confirm creates draft POs (Phase 5 store), shows a toast, and links to the PO list filtered to drafts.
  - Keep it consistent with Home "Reorder suggestions: 26, 8 urgent".
- **Reports library:**
  - Template cards (hover lift, the arrow rotates) and a saved reports table.
  - Clicking "Stock valuation" opens its report page; other templates show a toast "Template coming soon" or reuse the valuation layout with different copy.
- **Stock valuation:**
  - Filter pills update KPIs (rolling), the by-warehouse bars and the detail table.
  - "Export & schedule" → 600 modal: format (CSV/XLSX/PDF segmented), schedule toggle that reveals frequency/day/time/recipients with a height animation, and Save, which shows a toast.
- **Settings:**
  - Left/sub-nav or tabs per Figma synced to `?tab=`.
  - **General:** form with a dirty-state Form Action Bar that **slides up only when something changes** (Discard / Save changes → toast).
  - **Users & roles:** table, role FilterPill per row with an inline change and a toast. "Invite people" → 560 drawer (multi-email chips with validation, role, message) → "Send invites" shows the toast from `4008:24652` and the new users appear as "Invited".
  - **Integrations:** cards with Connect/Disconnect toggles. The "ERP" card shows the error state that the Home/Inventory error banners point to (banner action → `/settings?tab=integrations`). "Retry sync" fakes 1.5s loading, then shows Connected with a toast.
  - **Notifications:** toggle matrix (event × channel). The toggles spring. The Phase 2 Notifications panel's settings icon/button must land here (`/settings?tab=notifications`).
- Account menu "Profile" → `/settings?tab=general`. "Keyboard shortcuts" can stay a toast.

### 10.4 Phase 6 acceptance criteria

- [ ] All 17 frames in 10.2 are reachable by clicking.
- [ ] Reorder → Create POs produces real draft POs visible in Phase 5 screens.
- [ ] Every "View details"/settings link from earlier phases lands on the right Settings tab.
- [ ] Remove `Placeholder.tsx` usage entirely; `*` should render a proper 404 using `EmptyState`.

---

## 11. Cross-cutting requirements (every phase)

1. **Demo states.**
   - Extract `DemoSwitcher` from `pages/home/Home.tsx` into `components/ui/DemoSwitcher.tsx`. Use it on every list page that has Empty/Error frames, driven by `?state=default|empty|error`.
   - Detail pages: support `?state=` where Figma has variants (e.g. PO detail states can be demoed by opening different POs instead).
2. **Shared pieces to extract when first reused** (don't duplicate):
   - `StockBar`, `StatusBadge`, `statusMeta` → `components/ui/Stock.tsx`;
   - `Tag` (small pill: brand/warn/err/neutral) → `components/ui/Tag.tsx`;
   - `FormActionBar` (sticky 64px bottom bar) → `components/ui/FormActionBar.tsx`;
   - `Field`, `TextInput`, `Select`, `Stepper`, `Toggle`, `Checkbox` → `components/ui/Form.tsx`, styled exactly from the Figma Components page `6:4`;
   - `DataTable` primitives (header cell with a sort icon, cell, row hover, select checkbox, pagination) → `components/ui/Table.tsx`, matching Home's low-stock table look;
   - `Tracker`/`Stepper` (wizard + PO tracker) → `components/ui/Steps.tsx`.
3. **Single source of truth:** all mutable data lives in the store. Pages never keep their own copy of products/transfers/POs.
4. **Routing:** every new route updates `navItems` phase metadata (remove `phase` stubs) and the palette's catalog/jump-to entries (add real POs/transfers/suppliers to search).
5. **Accessibility basics:** buttons are `<button>`, dialogs use our overlays (labelled), inputs have labels, tables use `role="table"` semantics or real `<table>`, focus-visible rings stay intact.
6. **Copy:** use Figma text verbatim. Numbers use `fmt`/`fmtSigned`/`fmtIdrBillions`, and the minus sign is "−" (U+2212), matching Figma.
7. **No dead ends:** if something truly is out of scope, it shows a toast explaining it. Never a silent no-op.

---

## 12. Definition of done (per phase)

- [ ] Every frame listed for the phase is implemented from `get_design_context` (not eyeballed) and reachable by clicking from the UI.
- [ ] Every asset is downloaded locally, registered in a per-phase asset map, non-empty, correct type, used at the right slot and size. No `figma.com/api/mcp/asset` URLs remain in `src/`.
- [ ] Visual check at 1440×1024 against Figma for every frame: layout, spacing, type, color, icons.
- [ ] Every interaction in this spec works, including Esc/backdrop close, Undo, validation, and empty/error/success states.
- [ ] Motion follows section 4: presets only, unique layoutIds, no hanging exit animations.
- [ ] `npx tsc -p tsconfig.app.json --noEmit` → 0 errors. `npm --prefix app run lint` → clean. Browser console → 0 errors and 0 warnings from our code.
- [ ] Data is consistent across Home, the global layer and the new pages (same product quantities, PO-2214/2211/2207 and TR-0182 stories).
- [ ] A short summary for the user (in Indonesian, casual tone): what's clickable, how to demo states, and known limitations.

**Order of work:** Phase 3 → 4 → 5 → 6. Within a phase, build the list page first (it creates the shared table/form pieces), then detail, then forms/wizards, then overlays, then empty/error/success.
