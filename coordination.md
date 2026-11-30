# KuuKyaMal (formerly SwimCoach) — Project Coordination & Architecture Spec (Claude + Antigravity)

> **Purpose:** Shared source of truth for building a swimming-focused web app inspired by [FormCoach](https://smtthese.github.io/formcoach/#/), incorporating swimming form/biomechanics, speed/pacing, fatigue, and general training datasets.
> **Workspace:** `c:\Users\thukh\OneDrive\Desktop\Random Projects\Swimming`
> **Last Updated:** 2026-11-29

---

## 1. Reference Site Analysis: FormCoach (`smtthese.github.io/formcoach/#/`)

### What FormCoach Actually Is
Despite its name, FormCoach is **not** a webcam/pose-estimation app. It is a **static, zero-backend Vite + React + TypeScript SPA** deployed on GitHub Pages that combines:
1. A searchable, media-rich exercise catalog with a slide-over detail drawer.
2. A transparent multi-source dataset audit view.
3. A deterministic, rule-based workout planner with URL-persisted state and inline exercise swapping.
4. A lazy-loaded SVG analytics dashboard (`Insights`) summarizing catalog coverage and data quality.

### Architecture & Tech Stack
- **Frontend:** Vite + React + TypeScript, hash-based routing (`#/...`), code-split lazy routes (e.g., `Insights` loaded as a separate chunk).
- **PWA / Static Hosting:** GitHub Pages with `manifest.webmanifest`, Apple mobile web app meta tags, OpenGraph/Twitter metadata.
- **Data Loading Pattern:** Two-stage static JSON hydration:
  1. `data/app-data-preview.json` preloaded in `<head>` for instant first paint.
  2. Full `data/app-data.json` hydrated asynchronously.
- **ML / Similarity:** Zero client-side CV/ML runtimes. Uses precomputed **TF-IDF cosine similarity** (`top 5` neighbors per item) built offline.
- **Media:** Self-hosted H.264 `.mp4` / `.webp` loops (960px, CRF 18) + external CDN media (`cdn.jsdelivr.net`, `wger.de`).

### Visual Design System
- **Theme:** Dark mode default (`data-theme="dark"`, `#000000` theme color) with deep charcoal/black surfaces, hairline borders, high-contrast white/light-gray text, and light mode toggle.
- **Accent Color:** Emerald green (brand monogram, active nav bar indicator, primary CTA, links, chart bars).
- **Typography:** Self-hosted `Geist` variable sans-serif for UI/headings + `Geist Mono` variable for slugs, numeric metrics (METs, counts, ratios), and tabular alignment.
- **Layout Shell:**
  - **Left Sidebar:** Grouped into `Catalog` (Library, Dataset), `Training` (Planner), `Review` (Insights, About, Credits), plus footer license attribution.
  - **Sticky Top Bar:** Breadcrumb, `Search ⌘K` modal trigger, character/view toggles (`Male`/`Female`, `Motion On`/`Motion Off`), Dark/Light theme toggle.
  - **Slide-over Detail Drawer:** Opens via query param (`#/?e=<slug>`) without losing filter/scroll state.

### Route-by-Route Feature Breakdown
| Route | Core Features |
|---|---|
| **`#/` (Library)** | Text search, dropdown filters (`Category`, `Level`, `Equipment`, `Muscle`, `Visuals only / All / Name only`), `Table` (sortable) & `Cards` (2-col grid) views, `⌘K` global search modal, slide-over detail drawer with looping showcase, `EN/DE/ES/FR` tabs, metadata table, primary/secondary muscle lists + anatomical SVG diagrams, step-by-step instructions, coaching tips, official relations (`alternative`, `regression_of`), and top-5 TF-IDF similar items. |
| **`#/dataset` (Dataset)** | Catalog totals, automated integrity checks (`every-row-has-id-and-name`, `unique-ids`, etc.), multi-source ingestion table with license notes, and media transcoding specs. |
| **`#/planner` (Planner)** | Inputs: `Goal`, `Equipment preset`, `Days/week (2–6)`, `Minutes/session (30–75)`. Outputs: structured multi-day plan with sets/reps/rest rules. Actions: `Build plan`, `Copy link` (hash query params), `Print`, and inline per-exercise `Swap` (5 same-slot alternatives). |
| **`#/insights` (Insights)** | 8 KPI cards, SVG bar charts (category mix, equipment, muscle coverage, goal tags), `Takeaways`, and `Quality notes`. |
| **`#/about` & `#/credits`** | Methodology, licensing (MIT code + CC data), exclusion rationale, and upstream source attributions. |

### Reference Site Edge Cases to Avoid in Our Build
1. **Top-bar overflow at medium widths (~860px):** Toggles (`Motion Off`, theme toggle) can clip/overlap — use responsive collapse or compact icon buttons.
2. **Broken external hotlinks:** Avoid hotlinking unreliable upstream media (like `wger.de` videos that abort); self-host or mirror verified assets with clean fallbacks.
3. **Upstream dirty labels:** Normalize/validate all muscle, equipment, and category enums in our ingestion pipeline (FormCoach had typos like `Bicpes`, `Forerm`, `Gluts`).
4. **Planner domain mismatches:** Ensure rule templates match the activity type (FormCoach assigned `4 × 5–6 reps` to `Running` in Strength mode).
5. **Stale hardcoded ratios:** Compute all `Insights` and `Dataset` KPIs dynamically from the JSON payload — never hardcode preview counts.

---

## 1.5 Product Direction — All Audiences, Beginner-Friendly Entry (Locked 2026-11-29, supersedes Sections 2–4 where they conflict)

### Who it's for
A **swimming compendium and how-to for every level**, built like FormCoach: a browsable, searchable library with a detail drawer, a planner, and transparent sources. All content is **static JSON**, so there is no backend.

| Tier | Who | What they get |
|---|---|---|
| **First swim** | Can't swim 25 m yet; may be nervous in water | Water confidence, floating, breathing, safety, and Swim England's 4-stage adult pathway as a progress map |
| **Beginner** | Can get across the pool but not efficiently | Step-by-step stroke how-tos, first sessions, common mistakes, and drill progressions |
| **Improving / Fitness** | Swims laps regularly | Technique refinement, drill library, workouts, effort/kcal, injury prevention |
| **Experienced / Masters** | Trains or competes | Advanced cues, turns and starts, **CSS pace calculator**, interval send-offs, training zones, and "how the pros swim it" (elite splits) |

**Design rule:** every stroke page opens in **plain language** and puts deeper material in an **"Go deeper"** expandable section (biomechanics, training metrics, research notes). The top bar has a **Level** selector (`New / Beginner / Improving / Experienced`) that sets default filters, planner presets and which sections start expanded. No content is hidden, only reordered.

### Content principles
- Plain language, with no jargon unless it's explained inline (e.g. "catch = the moment your hand grabs the water").
- **Every factual claim carries a citation** (`sources[]` per record) and is shown in the drawer and on `#/credits`.
- Be honest about uncertainty. Muscle-use research varies a lot between swimmers, so say "mainly works…" and never give percentages.
- Include safety cues (when to rest, shoulder-overuse warning signs, never swim alone) on every stroke page.

### Library entries (`#/`)
**Strokes (8):** Freestyle (front crawl) · Backstroke · Breaststroke · Butterfly · Sidestroke · Elementary backstroke · Treading water · Floating & breathing basics.
**Drills (~30–40):** beginner drills tied to each stroke (kick on board, side kick, catch-up, one-arm fly, etc.) and linked as `progression` / `fixes_fault`.
**Filters:** Stroke · Difficulty (First swim / Beginner / Improving) · Body area (Shoulders, Back, Chest, Arms, Core, Legs, Hips) · Goal (Learn to swim, Fitness, Low-impact / joint-friendly, Calorie burn, Relaxation) · Gear (None, Kickboard, Pull buoy, Fins, Goggles).

### Stroke page template (drawer `#/?s=<slug>`)
1. **At a glance:** difficulty, effort (MET, recreational vs. vigorous), roughly kcal per 30 min for a 70 kg person (computed: `MET × 3.5 × kg / 200 × min`), and whether it's beginner-friendly.
2. **How to do it:** body position, arms, legs, breathing, timing, as 5–8 numbered steps with an SVG phase diagram.
3. **Muscles it works:** primary and secondary groups, shown on a front/back body SVG.
4. **What it does for you:** cardio, strength/endurance, joint impact, flexibility, mental benefits.
5. **Common mistakes → fixes:** each linked to a drill.
6. **Your first session:** e.g. "4 × 25 m with 30 s rest," then a 4-week progression.
7. **Safety & who should be careful:** e.g. breaststroke kick and knee pain, butterfly and lower-back or shoulder strain.
8. **Sources** for this page.

### Effort data — 2024 Adult Compendium of Physical Activities (verified, [pacompendium.com/water-activities](https://pacompendium.com/water-activities/))
| Activity | Recreational MET | Vigorous / training MET |
|---|---|---|
| Freestyle / crawl | 5.8 (slow, 30–45 yd/min) | 8.0 (~50 yd/min) · 9.8–10.5 (fast) |
| Backstroke | 4.8 | 9.5 |
| Breaststroke | 5.3 | 10.3 |
| Butterfly | — | 13.8 (general) |
| Sidestroke | 7.0 (general) | — |
| Leisurely swimming (not laps) | 6.0 | — |
| Treading water | 3.5 (moderate) | 9.8 (fast) |
| Water aerobics | 5.5 (general) | 7.5 (high intensity) |
> Codes 18230–18358. Use the values as published (the Compendium asks that they not be modified). Some values are estimates on the source site; flag them once we check against the PDF.

### Source list (to cite in content)
| Topic | Source | Status |
|---|---|---|
| Effort / calories | 2024 Adult Compendium ([PubMed 38242596](https://pubmed.ncbi.nlm.nih.gov/38242596/)) | ✅ Verified |
| Muscles, all 4 strokes | EMG systematic review, 2015 ([PubMed 25556010](https://www.pubmed.gov/25556010/)) | ✅ Verified |
| Muscles, front crawl | sEMG review, *J Sports Sci Med* 2023 ([jssm 22-1](https://jssm.org/jssm-22-1.xml-abst)) | ✅ Verified |
| Breaststroke mechanics | *Sports Med Open* 2022 ([10.1186/s40798-022-00467-2](https://doi.org/10.1186/s40798-022-00467-2)) | ✅ Verified |
| Wrist HR unreliable in water | Polar/Garmin swim HR study, 2026 ([News-Medical](https://www.news-medical.net/news/20260812/Swimming-sends-wrist-worn-heart-rate-monitors-off-track.aspx)) | ✅ Study confirmed |
| Adult learning pathway (4 stages, beginner → experienced) | Swim England Adult Swimming Framework ([swimming.org](https://swimming.org/learntoswim/asa-adult-swimming-framework)) | ✅ Verified (stage outcomes still to read) |
| Stroke technique, drills & sets (pull / kick / body position / breathing) | USMS Freestyle Complete Guide ([usms.org](https://www.usms.org/fitness-and-training/guides/freestyle)) · Swimming 101: Stroke Basics ([usms.org](https://www.usms.org/fitness-and-training/guides/swimming-101/the-stroke-basics)) · Adult Swim Training ([usms.org](https://www.usms.org/fitness-and-training/guides/swimming-101/adult-swim-training)) | ✅ Verified |
| Freestyle drill progression (scull → long dog paddle → full stroke) | USMS Freestyle Evolution Drill Progression ([usms.org](https://www.usms.org/fitness-and-training/articles-and-videos/videos/freestyle-evolution-drill-progression)) | ✅ Verified |
| Health benefit: lower all-cause mortality | Oja et al. 2024 meta-analysis (136 papers, 2.6 M people): swimming linked to 24% lower all-cause mortality, HR 0.76 ([Sports Med Open 2024](https://doi.org/10.1186/s40798-024-00692-x)) | ✅ Verified from full text (observational; say "linked to"). **Corrected:** the earlier link (s13102-023-00799-w) was a different paper about causes of death while swimming. |
| Health & wellbeing across the lifespan | Swim England Commission report, 2017 ([PDF](https://www.aquaticsgb.com/documents/1079/1._The_Health_and_Wellbeing_Benefits_of_Swimming_June_2017.pdf)) | ✅ Verified (older; use for broad benefits) |
| Injury: swimmer's shoulder | Risk-factor systematic review ([PubMed 26366502](https://pubmed.ncbi.nlm.nih.gov/26366502/)) · Updated epidemiology review, 2020 ([PDF](https://reunir.unir.net/bitstream/123456789/13111/2/Updated_review_of_epidemiology_of_swimming_injuries_postprint_autor.pdf)) | ✅ Verified (prevalence 3–91% depending on definition, so never quote a single number) |
| Injury: breaststroker's knee | Wanivenhaus 2012 review ([PMC3435931](https://pmc.ncbi.nlm.nih.gov/articles/PMC3435931)) · Aspetar "Knee and back in swimming" ([journal.aspetar.com](https://journal.aspetar.com/en/journals/volume-4-targeted-topic-aquatic-sports/the-knee-and-back-in-swimming)) | ✅ Verified (data mostly small and old; flag it) |
| Water safety & drowning | WHO drowning fact sheet ([who.int](https://who.int/news-room/fact-sheets/detail/drowning)) · CDC Preventing Drowning ([cdc.gov](https://www.cdc.gov/Drowning/Prevention/)) · American Red Cross water safety (confirm on redcross.org) | ✅ WHO/CDC verified · ⏳ Red Cross wording |
| Advanced: elite pacing ("how the pros swim it") | World Aquatics Paris 2024 Results Report (see 3.1) · `swimset` splits | ✅ Verified |
| Advanced: CSS, SWOLF, training zones | Standard formulas (Section 3, D) | ✅ Standard; ⏳ add a CSS validation citation |

### Routes (FormCoach mapping)
| FormCoach | SwimCoach | Notes |
|---|---|---|
| `#/` Library | `#/` Stroke & Drill Library | Table/Cards, `⌘K` search, filters above, drawer |
| `#/planner` | `#/planner` **Plan Builder (all levels)** | Inputs: Level (*Can you swim 25 m yet?* sets the start) · Goal (Learn / Fitness / Technique / Endurance / Speed) · Days/week (1–6) · Minutes (20–75) · Stroke preference · Pool (25m/25yd/50m) · **Optional CSS pace** (Experienced only; turns on send-off intervals and zones). Output: week-by-week plan with warm-up / drills / main / cool-down, plus `Swap`, `Copy link`, and `Print`. |
| `#/insights` | `#/compare` **Compare Strokes** | Charts computed from the JSON: effort/kcal by stroke, muscle coverage matrix, difficulty vs. benefit, joint-friendliness. **Advanced tab:** elite 50m split profiles (Paris 2024). |
| — | `#/tools` **Calculators** | Calorie estimator (MET), CSS from 400/200 times, SWOLF, pace converter (m ↔ yd, per 100). |
| — | `#/learn` **Guides** | Learn-to-swim pathway, water safety, injury prevention, gear guide, pool etiquette, open-water basics. |
| `#/dataset` | `#/dataset` | Content counts, integrity checks (`every-claim-has-source`, `valid-muscle-enum`, `unique-slugs`), source table. |
| `#/about`, `#/credits` | same | Method, licenses, citations. |

### Data schema changes (replaces Section 4 where conflicting)
- `SwimDrill` → split into `Stroke` and `Drill` records. Remove `biomechanics.targetElbowAngleDeg`, `targetSpmRange`, and `intensityZone`.
- Add `met: { recreational?: number; vigorous?: number; compendiumCodes: string[] }`, `bodyAreas[]`, `goals[]`, `benefits[]`, `safetyNotes[]`, `firstSession`, `sources: { id; title; url; claimIds? }[]`.
- `insights-data.json` → `compare-data.json`, derived from the stroke records only.

### Scope
- **In the MVP:** all four tiers. Advanced metrics (CSS, SWOLF, zones, elite splits) are back in as the **Experienced** layer, never in a beginner's way.
- **Additions:** `level` on every record becomes `'first_swim' | 'beginner' | 'improving' | 'experienced'`, and each content section is tagged `depth: 'basic' | 'deep'`.
- **Post-MVP:** ACWR/training-load tracking, pose check, `.FIT` import.

---

## 2. Swimming Adaptation Blueprint (Working Name: SwimCoach)
> ⚠️ Partly superseded by Section 1.5 (beginner-first). Keep it for layout and visual reference.

### Theme & Visual Identity
- Keep FormCoach's crisp, high-contrast dark-first layout (`Geist` + `Geist Mono`, hairline borders, fast keyboard navigation, zero clutter).
- Shift the primary accent from emerald green to **aquatic cyan / deep pool teal** (e.g., `#06B6D4` / `#22D3EE` on dark, `#0891B2` on light) with secondary semantic tones for intensity zones (Zone 1–5 / Aerobic / Threshold / Sprint).
- Add a **`Units` toggle (`Meters` / `Yards`)** and **`Motion On/Off`** in the top bar (replacing FormCoach's Male/Female toggle, or keeping view-angle toggles like `Side / Underwater` where media supports it).

### Route Mapping (FormCoach -> SwimCoach)
1. **`#/` — Stroke, Drill & Skill Library**
   - **Filters:**
     - `Stroke`: Freestyle, Backstroke, Breaststroke, Butterfly, IM / Medley, Starts & Turns, Underwater / Kick, Dryland
     - `Phase / Focus`: Entry & Catch, Pull, Recovery, Breathing, Kick, Body Position, Streamline & Turns, Pacing
     - `Level`: Beginner, Intermediate, Advanced, Competitive
     - `Gear`: None, Pull Buoy, Kickboard, Fins, Hand Paddles, Center Snorkel, Tempo Trainer, Drag Chute
     - `Media Coverage`: Visuals only / All / Text only
   - **Table Columns:** Drill/Skill Name, Stroke, Focus Phase, Gear, Level, Intensity (MET / Zone), Footage.
   - **Slide-Over Detail Drawer (`#/?d=<slug>`):**
     - Looping stroke/drill demo (side view / underwater angle when available) + license attribution.
     - **Biomechanical Targets:** Key joint angles (e.g., catch elbow flexion `80–100°`), target stroke rate (SPM), stroke length impact, and SWOLF effect.
     - **Muscles Worked:** Primary & secondary swimming musculature (lats, deltoids, pectorals, core, hip flexors, quads, calves) with SVG highlight diagram.
     - **Step-by-Step Execution** & **Form Cues / Common Faults** (e.g., dropped elbow, crossover entry, late breath).
     - **Relations:** `progression_of`, `regression_of`, `fixes_fault`, `alternative` + top-5 TF-IDF similar drills.

2. **`#/planner` — Rule-Based Swim Workout Planner**
   - **Inputs:**
     - `Goal`: Sprint Speed, Aerobic Endurance, Threshold (CSS), Technique & Form, Fatigue Resistance / Lactate Tolerance
     - `Pool`: `25m (SCM)`, `25yd (SCY)`, `50m (LCM)`
     - `Gear Preset`: No Gear, Basic (Buoy + Board), Full Kit (Fins + Paddles + Snorkel)
     - `Days / Week`: `2–6`
     - `Session Duration`: `30`, `45`, `60`, `75 min`
     - `Optional CSS Pace` (e.g., `1:45 / 100m`): Auto-calculates send-off intervals and target splits per zone.
   - **Workout Structure (per day):**
     - `Warm-Up` (15–20% volume, easy aerobic)
     - `Pre-Set / Drills` (15–25% volume, technique + kick/pull)
     - `Main Set` (45–55% volume, goal-specific intervals, target pace zone, rest/send-off, expected RPE)
     - `Cool-Down` (10% volume, flush/recovery)
   - **Actions:** `Build plan`, `Copy link` (hash query params), `Print` (clean waterproof-sheet print stylesheet for poolside), and inline `Swap` per drill/set.

3. **`#/insights` — Speed, Fatigue & Training Analytics Dashboard**
   - **Catalog KPIs:** Total drills/skills, media coverage, gear breakdown, stroke balance.
   - **Speed & Pacing Charts (from curated datasets):**
     - Split velocity profiles across distances (50m, 100m, 200m, 400m, 1500m).
     - Stroke Rate (SPM) vs. Stroke Length (m/stroke) vs. Velocity tradeoff & SWOLF benchmarks.
   - **Fatigue & Physiological Charts:**
     - Velocity drop-off & stroke-rate drift across progressive intervals / fatiguing sets.
     - Heart rate & RPE response curves across training zones (aerobic, threshold, VO2max, anaerobic).
   - **Training Load & Recovery:**
     - Weekly volume & intensity distribution (polarized vs. pyramidal training models), ACWR (Acute:Chronic Workload Ratio) fatigue risk guardrails.

4. **`#/dataset` — Open Data Lineage & Integrity Audit**
   - Live-computed counts, automated schema integrity checks (e.g., `valid-stroke-enum`, `unique-slugs`, `valid-biomech-ranges`, `license-present`), source ingestion table, and media specs.

5. **`#/about` & `#/credits`**
   - Open-source attribution, biomechanics & sports-science citations, dataset licenses, and exclusion notes.

6. **Optional Phase 2 Extensions (Post-MVP)**
   - **Client-side `.FIT` / Garmin Workout Importer** (inspired by `Swim-Data-Analyser`) so users can drop in a smartwatch swim file and visualize their own lap splits, SWOLF, stroke count, and fatigue drift directly in `#/insights`.
   - **Client-side Pose Check** (MediaPipe Pose / ONNX YOLO-Pose) for uploaded side-view swim clips.

---

## 3. Curated Swimming Datasets (Verified Direct Links · 2024–2026 Priority)

> **Freshness & Link Policy:** Every entry below has a verified direct URL. Prioritize **2024–2026** datasets and active Python/JS SDKs over older/archived packages.

### A. Form, Stroke Mechanics & Pose / Biomechanics
| Resource | Year | Direct Link | Contents & Best Use |
|---|---|---|---|
| **Multi-Activity Optical–Inertial Human Motion Dataset** | **Oct 2026** | https://doi.org/10.6084/m9.figshare.34742223 | Figshare (CC BY 4.0). 22 subjects; optical markers + wearable IMU + inverse kinematics `.csv` files including **swimming**. |
| **Nobut Swimmer Pose (ViTPose-L ONNX)** | **2024–2026** | https://huggingface.co/Nobut1/nobut-swimmer-pose | ViTPose-Large fine-tuned on SwimXYZ, exported to **fp16 ONNX** for in-browser WebGPU inference (`ONNX Runtime Web`). |
| **SwimAnalysisPro (`KadyT/Swimmer`)** | **2024–2026** | https://huggingface.co/KadyT/Swimmer | **YOLO11-Pose** fine-tuned on 28,000 side-view swimming images across all 4 strokes (7 keypoints). |
| **SwimXYZ Dataset** | **2023–2024** | https://g-fiche.github.io/research-pages/swimxyz/ | 3.4M synthetic frames across 11,520 videos; 2D/3D keypoints + SMPL body parameters. |
| **Roboflow Universe (Swim Pose/Strokes)** | **Active** | https://universe.roboflow.com/ | Search `swimstrokes` or `swim-stroke-pose` for community-labeled stroke & keypoint sets. |

### B. Speed, Splits & Pacing
| Resource | Year | Direct Link | Contents & Best Use |
|---|---|---|---|
| **Paris 2024 Olympic Summer Games** | **2024** | https://www.kaggle.com/datasets/piterfm/paris-2024-olympic-summer-games | Kaggle dataset with Paris 2024 athlete, event, schedule, and finals result matrices. |
| **Central Lyon Swimming (`SwimTrack` / `Aquanote`)** | **2024–2025** | https://github.com/centralelyon/swimming | Elite race tracking & video analysis datasets geared toward Paris 2024 (position, stroke rate, turn splits). |
| **Swimrankings Python Wrapper** | **Active** | https://github.com/MauroDruwel/Swimrankings | Lightweight Python library to pull live competitive swimmer profiles & meet times from swimrankings.net. |
| **World Aquatics Official Results** | **2024–2026** | https://www.worldaquatics.com | Official 50m lap-by-lap split PDFs for Paris 2024, World Cups, and World Championships. |

### C. Fatigue, IMU & Physiological Signals
| Resource | Year | Direct Link | Contents & Best Use |
|---|---|---|---|
| **Wearable Heart Rate Dataset during Swimming Trials** | **Zenodo** | https://zenodo.org/records/18992173 | Polar Vantage V2, Polar H10 chest strap, & Garmin Venu Sq synchronized HR across dry rest, water rest, swimming, and running. |
| **Shoulder Fatigue Estimation Using Wearables (*Scientific Data*)** | **Apr 2024** | https://doi.org/10.1038/s41597-024-03254-8 | Nature *Scientific Data*. Multi-sensor IMU + sEMG + PPG + Borg RPE to exhaustion on shoulder rotation (freestyle/butterfly fatigue). |

### D. General Training Load & `.FIT` Telemetry
| Resource | Year | Direct Link | Contents & Best Use |
|---|---|---|---|
| **Swim Data Analyser (`@garmin/fitsdk`)** | **Active** | https://swimdata.org | Client-side web tool parsing Garmin `.fit` swim files (strokes, laps, intervals, SWOLF) locally in-browser. |
| **FIT-test-files (`ThomasKuehne`)** | **Active** | https://github.com/ThomasKuehne/FIT-test-files | Standard `.fit` test corpus including **lap swimming (`subsport: 17`)** and **open water (`subsport: 18`)** files. |
| **Swim Fitness Tracker Dataset** | **Kaggle** | https://www.kaggle.com/datasets/2920838 | Pool & open-water workout logs, distances, lap paces, and efficiency metrics. |
| **Derived Swim Formulas (Built into App)** | **Standard** | Built-in | **SWOLF** = `lap_time_sec + strokes_per_length`; **CSS** = `(400 - 200) / (T400 - T200)`; **Stroke Index** = `velocity × stroke_length`; **ACWR** = `7d_load / 28d_avg_load`. |

### Data Gaps & Mitigation Strategy
- **Gap 1 (Multi-dataset stitching):** Optical/IMU kinematics (`Figshare 34742223`), aquatic HR (`Zenodo 18992173`), shoulder fatigue (`Nature s41597-024-03254-8`), and elite splits (`Paris 2024` / `centralelyon`) live in separate repositories. **Mitigation:** Ingest each into normalized JSON modules (`drills.json`, `benchmarks_speed.json`, `benchmarks_fatigue.json`, `training_loads.json`) and surface exact DOIs and licenses on `#/dataset`.
- **Gap 2 (Open-licensed drill videos):** Publicly redistributable swimming drill videos remain sparse. **Mitigation:** Start with custom SVG stroke-phase diagrams + animated keypoint loops (CC-attributed), and optionally add in-browser WebGPU pose (`Nobut1/nobut-swimmer-pose`) in Phase 2.

---

## 3.1 Dataset Verification Audit (Claude · 2026-11-29)

> Every entry in Section 3 was checked with web searches. "Not found" means the exact link or record couldn't be confirmed. It may still exist, but we can't use what we can't verify. **This section replaces the tables above as the source of truth.**

### ✅ Keep — useful for MVP
| Resource | Verified | Why it matters | Used in |
|---|---|---|---|
| **World Aquatics — Paris 2024 Swimming Results Report** | ✅ [PDF](https://resources.fina.org/fina/document/2024/10/03/fbd120cc-9c34-4a55-ac29-ad778d159b0e/Paris-2024-Swimming-Results-Report.pdf) | Official 50m splits, reaction times. The most accurate elite pacing source. | `benchmarks_speed.json` |
| **swimset (`adghayes/swimset`)** | ✅ [GitHub](https://github.com/adghayes/swimset) | FINA-sourced results **with a splits table** (R `.rda`, normalized). Machine-readable splits to complement the PDF. Check license before redistributing. | `benchmarks_speed.json` |
| **Paris 2024 ODF Swimming Data Dictionary** | ✅ [PDF](https://odf.olympictech.org/2024-Paris/OG/PDF/ODF_SWM_Data_Dictionary.pdf) | Official field definitions for splits/reaction/rank. Use it as the schema reference for the speed benchmarks. | Schema design |
| **Derived formulas (SWOLF, CSS, Stroke Index, ACWR)** | ✅ Standard | Core math for the Planner and Insights. No external dependency. | Planner, Insights |

### ⚠️ Keep with caveats — limited or secondary
| Resource | Verified | Caveat |
|---|---|---|
| **Wearable HR during swimming (Polar H10 / Vantage V2 / Garmin Venu Sq)** | ⚠️ Study confirmed via [News-Medical, Aug 2026](https://www.news-medical.net/news/20260812/Swimming-sends-wrist-worn-heart-rate-monitors-off-track.aspx); Zenodo ID `18992173` **not confirmed** | Useful as a "wrist HR is unreliable in water" note in Insights (Garmin error about −44 bpm when wet). Not a source for HR zone curves. Confirm the Zenodo record before ingesting. |
| **Shoulder fatigue dataset (*Sci Data* 2024, s41597-024-03254-8)** | ✅ Real, CC BY 4.0 ([PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11055894/)) | **Not swimming.** It records land-based shoulder rotation to exhaustion (34 subjects). Use it only as a generic fatigue/RPE-curve reference, labeled as such. |
| **SwimXYZ** | ✅ Real ([arXiv](https://arxiv.org/html/2310.04360v1)) | Synthetic data from 2023, for pose estimation. Useless for the static MVP; Phase 2 only. |
| **`KadyT/Swimmer` (YOLO11-Pose, MIT)** | ✅ [HF](https://huggingface.co/KadyT/Swimmer/blob/main/README.md) | A model, not a dataset. Only 7 keypoints, and no published accuracy metrics. Phase 2 only. |
| **`willalexm/vitpose-l-swimxyz`** | ✅ [HF](https://huggingface.co/willalexm/vitpose-l-swimxyz) | **Replaces Nobut1.** ViTPose-L fine-tuned on SwimXYZ, with a stroke classifier. Phase 2 only. |
| **Centrale Lyon `swimming` / SwimTrack** | ✅ [Project page](https://centralelyon.github.io/swimming) | Only samples are public; the full dataset is "upon request". Research reference, not an MVP ingest. |
| **ETH Zurich swim-style + lap-count dataset (2019)** | ✅ [Paper](https://tik-old.ee.ethz.ch/file/0f8e59e6f86814ae7d7cb042effa8a5b/Swimming_paper_ISWC2019___camera_ready.pdf) | Real smartwatch IMU data (40 swimmers, 17h, all strokes), but older. A candidate for the Phase 2 `.FIT`/IMU work. |

### ❌ Drop — unverifiable or not useful
| Resource | Reason |
|---|---|
| Figshare `34742223` "Multi-Activity Optical–Inertial" | Record not found; no evidence it contains swimming. |
| `Nobut1/nobut-swimmer-pose` | Repo not found. Replaced by `willalexm/vitpose-l-swimxyz`. |
| Kaggle `piterfm/paris-2024-olympic-summer-games` | Multi-sport medal/schedule data, **no swim splits**. The official PDF above is strictly better. |
| `MauroDruwel/Swimrankings` | Repo owner not confirmed. Scraping swimrankings.net raises ToS and licensing issues for a redistributed static dataset. |
| `swimdata.org` (Swim Data Analyser) | Site not found. |
| `ThomasKuehne/FIT-test-files` | Repo not found. If Phase 2 needs sample files, use Garmin's FIT SDK samples or [`msimms/TestFilesForFitnessApps`](https://www.github.com/msimms/TestFilesForFitnessApps). |
| Kaggle `2920838` "Swim Fitness Tracker" | Record not found. Similar Kaggle "fitness tracker" sets are **synthetic**, so they aren't accurate. |
| Roboflow Universe (generic search) | Not a dataset, and community labels have uneven quality. Pick a specific project only if Phase 2 needs one. |
| `SportsReflector 2026`, `DSIST June 2026` (from the Status Log) | Never linked; no verifiable source. |

### Honest gap
No verified **2025–2026 open dataset** exists for swim-specific HR/RPE-by-zone or fatigue drift. **Recommendation:** build `benchmarks_fatigue.json` and `training_loads.json` from **cited sports-science literature values**, with a DOI per number, rather than from a raw dataset. Elite speed/pacing is the one area with accurate, current (2024) official data.

---

## 3.5 Swimming Color Theory & Dual-Theme Design Tokens (Dark & Light)

### Recommended Direction: **Pool Cyan & Slate** (FormCoach-Native)
- **60% Neutral Deck/Tile Base:** Keeps long data tables, pace charts, and poolside print views effortless to scan without neon fatigue.
- **30% Elevated Surface & Hairline Borders:** Subtle cool-slate tint evokes indoor pool depth in dark mode and sunlit ceramic tile in light mode.
- **10% Aquatic & Lane-Line Accents:** Pool Cyan for primary actions/navigation; Pace-Clock Amber & Lane-Rope Coral reserved strictly for Z4/Z5 fatigue and threshold warnings.

| Token | Dark Mode ("Abyssal Pool") | Light Mode ("Sunlit Lane") | Role |
|---|---|---|---|
| `--bg-canvas` | `#070B12` | `#F7FAFC` | App background |
| `--bg-surface` | `#0D1420` | `#FFFFFF` | Cards, sidebar, detail drawer |
| `--bg-elevated` | `#131D2E` | `#EEF4F8` | Hover rows, active pills, inputs |
| `--border` | `#1E2D42` | `#D7E3EE` | 1px hairline dividers |
| `--text-primary` | `#F1F5F9` | `#0F172A` | Headings, tabular metrics |
| `--text-muted` | `#8CA0B8` | `#4B6078` | Labels, metadata, units |
| `--accent-primary` | `#22D3EE` | `#0891B2` | Active nav, CTAs, primary line |
| `--zone-z1` (Recovery) | `#38BDF8` | `#0284C7` | Easy warm-up / flush |
| `--zone-z2` (Aerobic) | `#22D3EE` | `#0891B2` | Base endurance |
| `--zone-z3` (CSS / Threshold) | `#10B981` | `#059669` | Critical Swim Speed |
| `--zone-z4` (VO2max) | `#F59E0B` | `#D97706` | High-intensity intervals |
| `--zone-z5` (Sprint / Fatigue) | `#FB7185` | `#E11D48` | Max sprint / fatigue alert |

---

## 4. Proposed Data Schema Contract

### `Drill` / `Skill` Record (`data/app-data.json` -> `drills[]`)
```ts
export interface SwimDrill {
  id: string;
  slug: string;
  name: string;
  stroke: 'freestyle' | 'backstroke' | 'breaststroke' | 'butterfly' | 'im' | 'starts_turns' | 'kick_underwater' | 'dryland';
  focus: 'entry_catch' | 'pull' | 'recovery' | 'breathing' | 'kick' | 'body_position' | 'turns_starts' | 'pacing';
  level: 'beginner' | 'intermediate' | 'advanced' | 'competitive';
  gear: string[]; // e.g., ['pull_buoy', 'fins']
  intensityZone: 'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5';
  met: number;
  summary: string;
  instructions: string[];
  formCues: string[];
  commonFaults: string[];
  biomechanics?: {
    targetElbowAngleDeg?: [number, number]; // e.g., [80, 100]
    targetSpmRange?: [number, number];      // strokes per minute
    swolfImpact?: 'high' | 'medium' | 'low';
  };
  muscles: {
    primary: string[];
    secondary: string[];
  };
  media?: {
    type: 'video' | 'loop' | 'svg' | 'none';
    src?: string;
    angle?: 'side' | 'underwater' | 'overhead';
    license?: string;
  };
  relations?: {
    progressionOf?: string[];
    regressionOf?: string[];
    alternatives?: string[];
  };
  similarSlugs?: string[]; // precomputed top-5 TF-IDF
}
```

### `InsightsPayload` (`data/insights-data.json`)
- `catalogStats`: counts by stroke, level, gear, media type.
- `speedBenchmarks`: split velocity curves (50m–1500m), SPM vs. Stroke Length scatter/bar bands, SWOLF tiers (Beginner -> Elite).
- `fatigueCurves`: HR & RPE vs. zone, velocity/stroke-rate degradation over repeated intervals, recovery HR drop-off.
- `trainingLoad`: recommended weekly volume & zone distribution by goal, ACWR safe/caution bands.

---

## 5. Coordination Plan (Claude + Antigravity)

### Division of Responsibilities
| Track | Owner | Scope |
|---|---|---|
| **Data Pipeline & Datasets** | Claude / Antigravity | Write Python scripts in `scripts/` to download/parse open datasets (Kaggle CSVs, Zenodo HR/SwimXYZ metadata, SwimmeR/ACC splits), validate enums & integrity checks, compute TF-IDF similarity, and emit `public/data/app-data-preview.json`, `public/data/app-data.json`, and `public/data/insights-data.json`. |
| **Frontend Shell & Design System** | Claude | Scaffold Vite + React + TypeScript app, dark/light theme tokens (aquatic cyan accent, `Geist` + `Geist Mono`), responsive sidebar + top bar (`⌘K` search, Units `m/yd`, Motion toggle), hash router, and slide-over detail drawer. |
| **Feature Modules** | Split by route | 1) `#/` Library (table/cards/filters/drawer) · 2) `#/planner` Swim Workout Planner (CSS pace calculator, poolside print CSS, inline swap, URL state) · 3) `#/insights` SVG Analytics Dashboard (Speed, Fatigue, Training Load) · 4) `#/dataset`, `#/about`, `#/credits`. |
| **QA & Browser Verification** | Antigravity | Run build/typecheck, verify all routes in headless browser across desktop & mobile widths (checking for FormCoach's 862px top-bar overlap bug), validate zero broken media/console errors, and audit dataset integrity checks. |

### Phased Execution Plan
1. **Phase 0 — Lock Decisions (5 min):** Confirm app name, initial dataset downloads (local CSVs vs. curated seed + ingestion scripts), and whether Phase 2 (`.FIT` upload / pose check) is in or out of MVP.
2. **Phase 1 — Project Scaffold & Data Schema (30 min):** Initialize Vite + React + TS + ESLint/Vitest, set up `scripts/build_data.py` with schema validation and TF-IDF similarity, and generate initial `drills` + `insights` JSON.
3. **Phase 2 — Core UI Shell & Library `#/` (45 min):** Build sidebar, sticky header, `⌘K` modal, filterable Table/Cards view, and slide-over detail drawer with biomechanical targets & SVG muscle highlights.
4. **Phase 3 — Swim Planner `#/planner` (45 min):** Implement rule-based set generator (Warm-up / Pre-set / Main Set / Cool-down), optional CSS pace-to-interval calculator, inline drill swap, URL hash state, and poolside print view.
5. **Phase 4 — Insights `#/insights` & Dataset Audit `#/dataset` (45 min):** Build lazy-loaded SVG charts for Speed/Pacing, Fatigue/HR/RPE, and Training Load + live integrity audit table.
6. **Phase 5 — Polish & QA (20 min):** Responsive checks (including 768px–900px header), print test and Lighthouse check. (Deployment removed by the user, 2026-11-30.)

### Working Agreements for Claude
- **Keep it static & fast:** No backend server required for MVP; all data lives in versioned JSON under `public/data/` built deterministically by `scripts/`.
- **Strict TypeScript:** Share types from `src/types/swim.ts` across UI and data loaders.
- **No hardcoded analytics:** Every KPI on `#/dataset` and `#/insights` must derive from the loaded JSON.
- **Clean attribution:** Every dataset and media asset must carry explicit source + license fields rendered in `#/dataset` and `#/credits`.
- **Update this file:** Whenever a phase finishes or a schema field changes, append a short entry to the Status Log below.

---

## 5.1 Workload Split (Locked 2026-11-30, supersedes the Section 5 ownership table)

Split by file ownership, so the two agents never edit the same files at once.

### Claude: content, research and data
**Owns:** `content/`, `scripts/`, `src/lib/planner.ts`, `src/types/swim.ts`, `src/data/`
1. **Verify the 11 drafts:** 8 drills, backstroke muscles, breaststroke leg muscles and one butterfly tip. Use sources that have actually been opened; update each `status`.
2. **New strokes and skills:** sidestroke, elementary backstroke, treading water, and floating and breathing basics. Each gets steps, muscles, benefits, mistakes and safety notes, all cited, plus Compendium METs.
3. **Drills:** grow from 8 to about 30, each linked to a stroke and a common fault.
4. **Even out stroke pages:** every stroke covers fitness, muscles, joint impact and who it suits.
5. **Guides content** as cited data (`content/guides.json`): learn-to-swim path, water safety, injury prevention, gear and pool etiquette.
6. **Schema and checks:** new types in `swim.ts`, new validations in `build_data.py`, and data tests.

### Antigravity: UI, visuals and QA
**Owns:** `src/components/`, `src/index.css`, `src/App.tsx`, `src/lib/nav.ts`, `src/lib/settings.ts`, `public/media/`
1. **Phase 4, Compare strokes (`#/compare`):** charts computed from `app-data.json` for effort, kcal, muscle coverage and difficulty. Flat only.
2. **Guides page (`#/guides`):** renders `guides.json` once Claude has published its types.
3. **Stroke-phase diagrams:** flat SVG (arms / breathing / kick) and drill visuals. Original artwork or openly licensed only, credited in data.
4. **Calculators (`#/tools`):** kcal with the user's weight, CSS, SWOLF, and m ↔ yd pace.
5. **QA:**
   - WCAG AA contrast for Studio Flat in light and dark (re-check or replace `palettes.test.ts`).
   - Keyboard and screen-reader pass.
   - Planner print layout.
   - Widths: 375px, 862px and desktop.

### Shared rules
- **Contract first:** Claude adds or changes types in `src/types/swim.ts` before Antigravity builds UI on new data. Antigravity reads the types but doesn't edit them; it asks Claude via this file.
- **Before every commit:** `npm run build` (all data checks PASS), `npm test` and `npm run lint` must be clean.
- **Commits:** only your own files, one feature per commit, conventional messages.
- **Design:** no gradients, glows or blur. Studio Flat, light and dark.
- **Honesty:** never present unsourced numbers as facts; label them "our suggestion" or `draft`.
- **Log:** append to the Status Log when a task finishes, prefixed "(Claude)" or "(Antigravity)".
- **Starting order (run in parallel):** Claude starts with tasks 1 and 2; Antigravity starts with tasks 1 and 5.

## 5.2 Round 3 Plan (2026-11-30)

**Goal:** close the last content gaps, add stroke-phase visuals and polish the site, ending in **v1.0**. Ownership and rules from Section 5.1 still apply.

### Claude
1. **Stroke phases (first: unblocks Antigravity's diagrams).** Add a `StrokePhase` type and a `Stroke.phases[]` field (name, short description, `kind`: arms/legs/breathing/body, cited claim) for all 8 strokes. Publish the type, log it, and hand off.
2. **The 8 remaining drafts:** search for backstroke and treading-water/eggbeater EMG studies and for sources on bobs and the butterfly "build up slowly" tip. Anything unsourced stays visibly marked as an estimate.
3. **Drills for the new strokes:** about 6–8 for sidestroke, elementary backstroke and treading water (target: about 40 drills in total).
4. **Planner logic** (`planner.ts`): sidestroke and elementary backstroke as beginner stroke options; an optional 8-week plan; a "repeat this week" option (Swim England: repeat sessions as needed). Inputs are added to `PlanInput` and the URL params.
5. **Search synonyms:** `aka[]` on drills (e.g. "flutter kick").

### Antigravity
1. **Planner session tracking:** tick off sessions as you finish them, saved in localStorage and keyed to the plan's URL params; show a progress bar; clear the ticks when the plan changes.
2. **Faster first load:** paint from `app-data-preview.json`, then load the full `app-data.json`.
3. **Stroke-phase diagrams** (after Claude's step 1): flat, original SVG panels for each phase of the 4 competitive strokes, captioned from `phases`, in the stroke drawer next to the animations. Text alternatives; no gradients.
4. **Planner UI** for Claude's new options (stroke choices, 4/8 weeks, repeat week), after Claude's step 4.
5. **Phase 5 polish:**
   - A Lighthouse audit (performance, accessibility, best practices ≥ 90).
   - Final print, keyboard and screen-reader passes.
   - Every page at 375px, 862px and desktop, in light and dark mode.
   - A friendly data-load error state and a not-found page for unknown routes.

### Order
| Step | Claude | Antigravity |
|---|---|---|
| 1 | Phases type and data | Session tracking, faster first load |
| 2 | Drafts, new drills, synonyms | Stroke diagrams |
| 3 | Planner logic | Planner UI |
| 4 | Log | Phase 5 audit and fixes, log |

**Done = v1.0:** both logs are complete; build, tests and lint are clean; and Claude has run a final review.

## 6. Decisions (Locked 2026-11-29)
0. **Renamed (2026-11-30):** the app is now **KuuKyaMal** (npm package `kuukyamal`). Older entries below say "SwimCoach"; they refer to the same app. Browser storage keys keep the `swimcoach:` prefix on purpose, so existing users keep their settings and planner progress.
1. **App Name:** ✅ `SwimCoach`.
2. **Dataset Ingestion Mode:** ✅ Curated JSON seed + repeatable `scripts/` pipeline that raw CSVs (Kaggle/Zenodo/Figshare) can be fed into later. No raw downloads required for Phase 1.
3. **Phase 2 Scope:** ✅ MVP stays strictly static (Library, Planner, Insights, Dataset, About/Credits). `.FIT` uploader and pose check deferred to post-MVP.

---

## 7. Status Log
- **2026-11-29 (Antigravity):** Inspected `https://smtthese.github.io/formcoach/#/` via browser, researched open swimming datasets (form/pose, speed/splits, fatigue/HR/IMU, training load), confirmed empty workspace, and created `coordination.md`.
- **2026-11-29 (Antigravity):** Upgraded Section 3 to prioritize 2024–2026 datasets (`SportsReflector 2026`, `Multi-Activity Optical-Inertial Oct 2026`, `DSIST June 2026` lactate/HR/RPE, `Paris 2024` + `centralelyon/swimming`, `Swimrankings` Python, `Nobut1/nobut-swimmer-pose` WebGPU ONNX, and `@garmin/fitsdk` `swim-data-analyser`).
- **2026-11-29 (Claude):** Phase 0 complete — locked decisions in Section 6 (name `SwimCoach`, curated seed + scripts pipeline, static MVP). Note: the previous log entry mentions `SportsReflector 2026` and `DSIST June 2026`, but neither appears in Section 3 tables; add their links or drop them. Phase 1 not started.
- **2026-11-29 (Claude):** Audited all Section 3 datasets (see Section 3.1). Keep: World Aquatics Paris 2024 splits PDF, `swimset`, ODF dictionary, and the derived formulas. Drop 9 entries that couldn't be verified or weren't useful. Fatigue/HR benchmarks will come from cited literature. Phase 1 still on hold per user.
- **2026-11-29 (Claude):** Changed direction to a **beginner-first** product (Section 1.5): stroke/drill library with how-to, muscles, benefits, mistakes, and safety, all cited; a beginner plan builder; Compare Strokes instead of Insights. Verified 2024 Compendium METs per stroke. Elite splits, CSS, and ACWR descoped. Next: research technique/benefit/safety sources (⏳ rows), then Phase 1.
- **2026-11-29 (Claude):** Widened the audience to **all levels** (First swim → Experienced) with a Level selector and "Go deeper" sections. Restored CSS, splits and zones as the Experienced layer. Added `#/tools` and `#/learn`. Researched and verified sources for the learning pathway (Swim England), technique and drills (USMS), health benefits (2024 meta-analysis), injuries (shoulder, knee reviews) and safety (WHO, CDC). Remaining ⏳: Swim England stage outcomes, Red Cross wording, a CSS validation citation. Phase 1 still on hold.
- **2026-11-29 (Claude):** **Phase 1 complete.**
  - Scaffolded Vite + React 19 + TypeScript (strict) with Vitest. The Vite template ships `oxlint` instead of ESLint, so we kept it.
  - `src/types/swim.ts` defines Stroke, Drill, Claim, Source and AppData, using the four levels and `depth: basic|deep`.
  - `content/` holds 4 strokes (freestyle, backstroke, breaststroke, butterfly), 9 drills and 12 sources.
  - `scripts/build_data.py` reads the enums from `swim.ts`, runs 7 integrity checks (all pass), computes TF-IDF similar drills, and writes `public/data/app-data.json` and `app-data-preview.json`.
  - 6 Vitest tests pass; `npm run build` and lint are clean.
  - **Content honesty:** 42 claims, of which 5 are `verified` (the Compendium METs and the Kwok 2023 abstract). The other 37 are `draft`, written from standard coaching knowledge with a source attached but not yet checked line by line. The USMS pages return HTTP 403 and PubMed blocks automated fetches, so they need a manual read. Two source titles are marked "to confirm".
  - Next: Phase 2 (UI shell and library).
- **2026-11-29 (Claude):** **Draft verification pass.** Read every source in a real browser and through Europe PMC.
  - **USMS dropped:** the Stroke Basics URL is a 404, and the other USMS pages block automated browsers. Swim England's Just Swim pages (all four strokes, front crawl breathing, breaststroke kick, backstroke arms) replace them for technique.
  - **Corrected a wrong citation:** `10.1186/s13102-023-00799-w` is "Hypothesized mechanisms of death in swimming", not the mortality meta-analysis. The real one is Oja 2024, `10.1186/s40798-024-00692-x`.
  - **Muscles:** the 2015 EMG review abstract names no muscles per stroke, so muscle lists now cite specific EMG studies: Stirn 2011, Ikuta 2012 and Martens 2015 for freestyle; Conceição 2014 for breaststroke; Qi 2023 and Yamakawa 2025 for butterfly.
  - **Content changes:** backstroke moved to `improving`, because Swim England calls it the second-hardest stroke. Rewrote the safety lines to match what WHO actually says (swimming alone and alcohol are risk behaviours). Removed the sculling drill and the uncited claims about backstroke flags and crossover entry.
  - **Result:** 23 sources, all opened. 71 items, 60 verified and 11 draft. The drafts are the 8 drills (technique sourced, drill format not), the backstroke muscle list, the breaststroke leg muscles, and one butterfly tip.
  - **Build:** a new check, `verified-claims-use-opened-sources`, blocks marking anything verified unless we read its source. All 8 checks and 6 tests pass.
- **2026-11-29 (Claude):** **Phase 2 complete: UI shell and library.**
  - **Shell:** sidebar (Learn / Train / Explore) and a sticky top bar with search, Level selector and light/dark toggle. Settings are saved in localStorage. The sidebar collapses to a menu at ≤900px; at 862px there's no overlap or horizontal scroll (FormCoach's bug).
  - **Fonts and tokens:** Geist and Geist Mono are self-hosted. Colours use the §3.5 dark/light tokens.
  - **Library (`#/`):** table and card views; filters for type, stroke, level, body area, goal and gear plus text search. Columns sort. Filters, view and sort are all in the URL. The Level selector **reorders** (nearest level first) and never hides items.
  - **Drawer (`#/?s=<slug>` or `#/?d=<slug>`):**
    - Stroke pages show effort (MET plus a kcal estimate), how-to steps, a front/back muscle diagram (schematic SVG), benefits, mistakes linked to drills, first session, safety, drills, "Go deeper" (open by default for Improving and Experienced), and the sources for that page.
    - Every claim shows an inline citation link; draft items show a "not yet verified" tag.
    - Drill pages show steps, cues, TF-IDF similar drills and the parent stroke.
  - **Search:** `Ctrl/⌘+K` modal with arrow-key navigation.
  - **`#/sources`:** live counts, the integrity-check table and every source with its citation count.
  - **Placeholders:** Guides, Plan builder, Calculators and Compare are marked "soon".
  - **Deferred:** the Units (m/yd) toggle moves to Phase 3, where the planner actually uses it.
  - **Checks:** 18 Vitest tests pass; build and lint are clean. Checked in a browser at desktop, 862px and 375px in dark and light mode, with no console errors. Dev server config is in `.claude/launch.json`.
- **2026-11-29 (Claude):** **Theme picker added (before Phase 3).**
  - Five swimming palettes, each in light and dark: **Sunlit lido** (the new default, warm and welcoming), **Pool cyan** (the original §3.5 palette), **Lane rope**, **Open water** and **Kickboard**.
  - Colours live in `src/lib/palettes.ts` and are applied as CSS variables on `<html>`. A **Theme** button in the top bar opens a picker with a live mini-preview of each palette and a Light/Dark switch; the quick ☀/☾ toggle stays.
  - Choices are saved in localStorage and cached, so the page paints in the right colours before React loads.
  - `palettes.test.ts` checks **WCAG AA (4.5:1)** for 13 text/background pairs in all 10 versions; all pass after darkening two greens.
  - 31 tests pass and the build is clean. Checked in the browser with no console errors. The preview server now runs on port 5174 so it doesn't clash with `npm run dev` on 5173.
- **2026-11-29 (Claude):** **Design critique fixes.** No gradients, glows or blur anywhere (flat top bar, border instead of shadow).
  - **Plain language:** effort is shown as Light/Moderate/Vigorous with a 3-step bar (ACSM bands); METs move into a one-line note that explains what a MET is.
  - **Citations:** short labels (`short` field on sources), shown once at the end of each run of claims that share a source.
  - **"Where are you starting from?"** intro with 4 choices sets your level and suggests 3 starting items; it can be dismissed.
  - **Library:** stroke-first grouping (drills nested under their stroke, in both table and cards); stroke chips plus a "More filters" panel; the filter is renamed "Difficulty". Row names use the normal text colour, with the accent only on hover or selection. A better empty state with a clear button and suggested searches.
  - **Top bar:** "I'm [a beginner]" replaces the ambiguous level selector, with one Theme control (the duplicate sun/moon toggle is gone). The logo shows when the sidebar collapses.
  - **Drawer:** no duplicate subtitle ("Also called …"), mistake fixes in normal text with icon ticks, and no focus ring flash on open.
  - **Icons and favicon:** lucide-react icons replace mixed symbols; a new flat wave favicon and brand mark.
  - **Deliberately left for later** (site not finished): stroke visuals, draft tags, placeholder pages, "soon" nav items and content depth gaps.
  - **Stroke animations found** on Wikimedia Commons (CC BY-SA, by fxqf): animated GIFs for all four strokes in several camera angles. Not added yet.
  - 33 tests pass and the build is clean; checked in the browser at desktop and phone widths.
- **2026-11-30 (Claude):** **Stroke animations added.**
  - 11 openly licensed animated GIFs by fxqf on Wikimedia Commons (CC BY-SA 4.0, and one 3.0) are **self-hosted** in `public/media/strokes/` (~1 MB total), not hotlinked.
  - Coverage: freestyle 3 views, backstroke 3, breaststroke 3, butterfly 2 (from above and front; Commons has no side view). Text-free versions were used where available. The files are unmodified, so the share-alike licence covers only them.
  - **Data:** a `media[]` field on strokes holds src, angle (side/above/front), descriptive alt text and a full credit (title, author, licence, links).
  - **Checks:** a new build check `media-files-and-credits` confirms each file exists and has alt text and an accepted open licence, plus a test.
  - **UI:** the drawer has a "Watch it" player under the summary, with Side/From above/Front tabs and an attribution line. Card view has a thumbnail. "Reduce motion" users get a Play button instead of autoplay. The Sources page has a new **Media credits** table.
  - **Gaps:** no Commons animations for sidestroke or the drills yet.
- **2026-11-30 (Claude):** **Phase 3 complete: Plan builder (`#/planner`).**
  - **Sources (all opened):** Swim England's 20-session fitness programme (lengths for sessions 1–10: 12, 14, 18, 20, 24, 28, 30, 32, 36, 38; four parts per session); Swim England's warm-up guide; WHO 2020 guidelines (150–300 min/week moderate); Scott et al. 2024 (CSS from 200 m and 400 m trials is reliable).
  - **Logic:** `src/lib/planner.ts` is pure and deterministic, with 17 tests.
    - Inputs: "Can you swim one length?" (Not yet / Just about / Yes, easily / I train regularly), goal, stroke (butterfly only for regular trainers), pool (25 m / 25 yd / 50 m — this is the units toggle), days 1–6, minutes 20–60, and optional CSS (as a pace or from 400/200 times).
    - Output: 4 weeks of sessions (warm up / skill set / main set / swim down) following Swim England's lengths, capped to the time available.
    - "Not yet" swimmers get time-based water-confidence sessions plus a strong pointer to lessons.
  - **Honesty labels:** sessions past step 10 are tagged "estimated", because Swim England's sessions 11–20 are member-only and we interpolate to its stated 70+ lengths. The part split, rest times, pace-fit cap and CSS send-offs are labelled "our suggestion".
  - **UI:** live-updating form; summary of sessions, minutes a week against the WHO bar and calories; "Swap drill" per session (same-stroke plus TF-IDF options); Copy link (all settings and swaps in the URL); Print stylesheet. Drill links open the drawer.
  - **Defaults:** the planner starts from the reader's "I'm …" level. Standing drills (bobs) are excluded from lap sessions.
  - 51 tests pass; build and lint are clean. Checked in the browser on desktop and phone with no console errors. The printed layout hasn't been checked visually yet.
- **2026-11-30 (Antigravity):** Initialised git on branch main and committed the project in 5 commits. Build, tests and lint pass.
- **2026-11-30 (Claude):** Added Section 5.1 Workload Split (Claude: content/research/data; Antigravity: UI/visuals/QA).
- **2026-11-30 (Antigravity):** **Phase 4 complete: Compare strokes (`#/compare`).**
  - Enabled `/compare` in `src/lib/nav.ts` and `src/App.tsx`; built `src/components/ComparePage.tsx` with Studio Flat styling in `src/index.css`.
  - All figures computed dynamically from `app-data.json`: easy vs hard effort bars (Light/Moderate/Vigorous + MET), 30-minute calorie estimator with body-weight input (default 70 kg, ACSM formula), strokes × muscles coverage matrix (● Primary, ○ Secondary, — Not listed, plus `not yet verified` chip when `muscles.status === 'draft'`), and difficulty/body-areas table.
  - Every section carries dynamic `source.short` captions and accessible text/table equivalents (never colour alone).
  - Build (9/9 integrity checks), 51/51 tests, and `oxlint` (0 errors) pass. Browser width/a11y verification next in Task B.
- **2026-11-30 (Antigravity):** **Task B complete: QA pass (contrast, keyboard, screen reader, print CSS, responsive widths).**
  - **Contrast:** moved Studio Flat dark tokens (`#090A0C` / `#121418` / `#1B1E25` / `#20242D`) into `src/lib/palettes.ts` (single source of truth, removed duplicate CSS override in `index.css`) and added `accent` on `elevated` + `warn` on `canvas` to `palettes.test.ts`. Caught and fixed `accent` on `elevated` failing 4.5:1 in Sunlit light (`4.25:1` → darkened `#0B7C86` to `#096F78`) and Open water light (`4.39:1` → `#117469`). All 51/51 tests pass.
  - **Keyboard & screen reader:** added window-level `Escape` close to `SearchModal.tsx`, Left/Right arrow navigation to Planner `Pills`, `Escape` close to `Swap drill`, `role="progressbar"` + `aria-valuenow`/`valuemin`/`valuemax` to the WHO bar, and `aria-describedby` on CSS pace errors. Verified `Ctrl+K`/Escape, Drawer Escape, icon-button `aria-label`s, and visible `<label>` association on `"Pace per 100"`, `"400 time"`, and `"200 time"`.
  - **Print CSS:** updated `@media print` in `src/index.css` to zero out Studio Flat content padding, stack `.sessions` cleanly with `break-inside: avoid` on `.session` and `.plan-summary`, `break-after: avoid` on week headings, and `print-color-adjust: exact` on `.who-bar`. (Note: live print-preview emulation is unsupported in the webview sandbox, so visual print-preview confirmation remains open for a quick `Ctrl+P` check.)
  - **Responsive widths:** verified `#/`, `#/compare`, and `#/planner` at `375px`, `862px`, and `1440px` in light and dark modes (18 combinations) with 0 console errors, 0 top-bar overlaps, and 0 horizontal page overflow.
  - Build (9/9 integrity checks), 51/51 tests, and `oxlint` (0 errors) pass. No data/type changes needed from Claude.
- **2026-11-30 (Claude):** Per the user, removed GitHub Pages deployment from the plan (Section 5.1). No deploy or remote work is scheduled.
- **2026-11-30 (Claude):** **Tasks 1–3 (content) done** (commit `8d04d57`).
  - **Drafts verified:** 11 → 8 remaining. The drills were rebuilt against openable sources: Swim Wales drill progression frameworks for all four strokes (2025), Special Olympics coach cards, Scouting America and the UGA open textbook (CC BY 4.0).
  - **Breaststroke leg muscles** are now verified (Olstad 2017, Vaz 2016, Guo 2026); glutes removed because they weren't measured. The **backstroke flags** tip is back, sourced to UGA.
  - **New strokes/skills:** sidestroke (Compendium 7.0), elementary backstroke (no Compendium entry), treading water (3.5 / 9.8) and floating & breathing (no Compendium entry). Technique comes from Scouting America and UGA.
  - **Drills:** 34, of which 33 are verified. Renamed `dolphin-kick` → `chest-press`. The planner's water-confidence slugs (`bobs`, `back-kick`, `kick-on-board`) are kept.
  - **Still draft (8):** bobs (standing format unsourced); backstroke muscles; muscles for the 4 new strokes (no EMG studies exist); the butterfly "too far too soon" tip; the treading-water "learn near the wall" safety tip.
  - **Totals:** 147 claims, 139 verified. 40 sources. 9 data checks and 53 tests pass; lint is clean.
  - **Schema:** `effort(met?)` now returns `{ band: 'unknown', label: 'Not measured', level: 0 }` when there's no MET. A stroke may have `met.compendiumCodes: []` only when it has no MET values.
  - **REQUEST → Antigravity** (`src/components/Drawer.tsx`): for strokes with no MET (elementary backstroke, floating & breathing), the drawer currently shows "Calories ≈ — / hard pace" and "From the 2024 Compendium …: ." Please show "Not measured — no Compendium entry for this activity" and hide the kcal tile/note when `met.recreational` and `met.vigorous` are both undefined. Compare page: confirm these strokes appear as "not measured" rather than 0.
  - **Next (Claude):** task 4 (even out stroke benefit sections) and task 5 (`content/guides.json` + Guide types).
- **2026-11-30 (Claude):** **Tasks 4–5 done** (commit `a0a0858`).
  - **Task 4: even benefits.** Every stroke now covers fitness, muscles, joints and who it suits, tagged with `Claim.topic` (`BENEFIT_TOPICS` in `swim.ts`) and enforced by the build check `benefits-cover-core-topics`.
    - Joint claims are sourced to Versus Arthritis (low-impact), the Arthritis Foundation (freestyle keeps the legs straight; breaststroke may aggravate hip or knee pain) and Cochrane 2016 (water exercise slightly improves knee/hip OA pain short-term).
    - For strokes with no EMG study, the muscles claim says so honestly.
  - **Task 5: Guides content.** `content/guides.json` has 5 guides and 51 claims, all verified: `learn-to-swim`, `water-safety`, `injury-prevention`, `gear` and `pool-etiquette`.
    - Sources: Swim England framework and fitness programme, UGA open textbook, WHO, Versus Arthritis, Swim Wales, Scouting America and the injury reviews.
    - New build check `guides-complete-and-cited`. `DATA_VERSION` is 2.
  - **Totals:** 213 claims, 205 verified (8 draft). 43 sources. 11 data checks and 59 tests pass.
  - **HANDOFF → Antigravity (Guides page, `#/guides`):** the types are published in `src/types/swim.ts`:
    - `Guide { id, slug: GuideKey, title, summary, level, sections: GuideSection[], related: { strokes, drills, pages } }`
    - `GuideSection { heading, intro?, claims: Claim[] }`
    - `AppData.guides` holds the data.
    - Suggested UI: a list of guide cards (title, summary, level); `#/guides?g=<slug>` opens an article; render each claim with its `Source.short` citation and a draft tag (same pattern as the stroke drawer); `depth: 'deep'` claims go behind "Go deeper"; show `related` strokes/drills as links that open the drawer, and `pages` as links to `#/planner`, `#/compare` or `#/`.
    - Remove the "soon" flag for `/guides` in `nav.ts`.
  - **Still open from earlier:** the MET-less drawer state request (see the previous entry).
- **2026-11-30 (Antigravity):** **Calculators page (`#/tools`) complete** (commit `527a1f5`).
  - Enabled `/tools` in `src/lib/nav.ts` and `src/App.tsx`; built `src/components/ToolsPage.tsx` + pure helpers in `src/components/toolsMath.ts` and 4 unit tests in `src/components/toolsMath.test.ts`.
  - Four live tools in Studio Flat: Calorie estimator (reads all strokes & METs dynamically from `app-data.json`, shows "Not measured in the 2024 Compendium" when no MET exists), Critical Swim Speed (400 m / 200 m trials → pace/100 m, m/s, suggested training zones), SWOLF efficiency (25 m / 25 yd / 50 m → SWOLF, stroke rate, distance/stroke), and Pace converter (100 m ↔ 100 yd + projected race distances).
  - Build (11/11 integrity checks), 59/59 Vitest tests, and `oxlint` (0 warnings, 0 errors) pass.
  - Noted Claude's handoffs (MET-less drawer/compare polish + `#/guides` page) — ready for next turn.
- **2026-11-30 (Antigravity):** **Guides page (`#/guides`), MET-less stroke states, and CSS wording fix complete** (commits `b4f27ed`, `4e2e33d`, `d27dfdc`, `d009410`).
  - **Task 1 — Guides (`#/guides`):** extracted shared `Cite`, `Draft`, and `ClaimList` into `src/components/ClaimList.tsx` (reused by `Drawer.tsx` and `GuidesPage.tsx`); enabled `/guides` in `nav.ts` and `App.tsx`; built `GuidesPage.tsx` with 5-card index, `?g=<slug>` article view (`Source.short` run-grouped citations, `draft` tags, "Go deeper" sections, related stroke/drill drawer links, related page links, source list, and "Back to all guides"), plus friendly "Guide not found" state and stale-payload guard (`data.guides ?? []`).
  - **Task 2 — MET-less strokes:** updated `Drawer.tsx` (shows "Not measured" / "no Compendium entry", hides calories tile, displays the no-Compendium note; MET-bearing strokes unchanged) and `ComparePage.tsx` (Elementary backstroke and Floating & breathing render as `"Not measured — no 2024 Compendium entry"` in both effort and calorie charts).
  - **Task 3 — Calculators CSS wording:** updated `ToolsPage.tsx` to describe CSS as `"critical swim speed: the pace you can roughly sustain for a long swim"` and added the 200 m / 400 m slight-overestimation note citing `scott2024_css` (`Source.short`).
  - **Checks:** `npm run build` (11/11 data checks PASS), 59/59 Vitest tests PASS, `oxlint` (0 warnings, 0 errors). Verified `#/guides` (5 cards, article view, related drawer, unknown `?g=`, 375px & 862px), `#/compare` + Drawer (Elementary backstroke, Floating & breathing, Freestyle), and `#/tools` in both light and dark modes in the browser with 0 console errors. Nothing left open from Tasks 1–3.
- **2026-11-30 (Claude):** Added Section 5.2 Round 3 Plan (stroke phases and diagrams, last drafts, more drills, planner options, session tracking, Phase 5 polish → v1.0).
- **2026-11-30 (Claude):** **Round 3, step 1: stroke phases published.**
  - **Data:** `StrokePhase { id, name, kind: 'arms'|'legs'|'breathing'|'body'|'timing', claim: Claim }` and `Stroke.phases[]` (in order, 3–6 per stroke, 38 in total, all cited and verified).
  - **Sources:** Swim England stroke pages, Scouting America and the UGA open textbook. `PHASE_KINDS` is in `swim.ts`; the build check is `stroke-phases-cited`.
  - **HANDOFF → Antigravity (Task 3, phase diagrams):** read `stroke.phases`; draw one panel per phase for freestyle, backstroke, breaststroke and butterfly, captioned with `phase.name` and `phase.claim.text`, cited with `Source.short`. The other 4 strokes have phases too: show them as a text-only strip, or draw them if you have time.
- **2026-11-30 (Antigravity):** **Round 3, Task 1 complete: Planner session tracking** (commit `235afc0`).
  - Added a real `<input type="checkbox">` ("Done") to each `SessionCard` in `src/components/PlannerPage.tsx`, persisted in `localStorage` keyed by plan settings (`start|goal|days|minutes|stroke|pool|css`) so swapping a drill never clears ticks while changing plan settings starts fresh.
  - Replaced the static Sessions tile with a live Progress tile (`X / Y`, flat `role="progressbar"` bar, `X of Y sessions done`) and an inline two-step `Reset progress` → `Confirm reset / Cancel` flow.
  - Print CSS renders empty poolside checkboxes and clears strikethrough/dimming on paper.
  - Build (12/12 checks), 60/60 tests, and `oxlint` (0 warnings, 0 errors) pass.
- **2026-11-30 (Antigravity):** **Round 3, Task 2 complete: Faster first load & 404 route** (commit `f14f6bc`).
  - `src/App.tsx` now fetches `loadPreview()` and `loadAppData()` in parallel so `#/` paints immediately from `app-data-preview.json` and swaps in full `app-data.json` seamlessly.
  - `src/components/Drawer.tsx` accepts `data: AppData | null` and renders a clean `"Loading full details…"` state (or retryable error) if opened before full hydration.
  - Added a friendly retryable error view (`Try again`) and a `"Page not found"` view for unknown routes (e.g. `#/nope`) with links to Library, Guides, and Plan builder.
  - Build (12/12 checks), 60/60 tests, and `oxlint` (0 warnings, 0 errors) pass.
- **2026-11-30 (Antigravity):** **Round 3, Task 3 complete: Stroke-phase diagrams** (commit `e534f28`).
  - Created `src/components/StrokePhases.tsx` with original flat schematic swimmer SVGs (using only theme CSS tokens — no gradients, glows, blur, or shadows) for all 22 phases across the 4 competitive strokes (freestyle 6, backstroke 6, breaststroke 5, butterfly 5), plus text-only phase cards for the other 4 strokes.
  - Each phase panel is a `<figure>` with `role="img"` + descriptive `aria-label` and `<figcaption>` showing phase name, kind chip, `phase.claim.text`, and `Source.short` citation.
  - Wired into `Drawer.tsx` under the stroke animation/stats as a horizontally scrollable `"Phases"` strip and included phase sources in the drawer's Sources list.
  - Build (12/12 checks), 60/60 tests, and `oxlint` (0 warnings, 0 errors) pass. Waiting on Claude's `PlanInput` handoff for Task 4.
- **2026-11-30 (Claude):** **Round 3, Claude steps 2–4 done** (commits `431e74e`, plus the planner commit).
  - **Drafts 8 → 5:**
    - Treading-water muscles verified via eggbeater studies (Oliveira 2017 EMG; Zinner 2015 strength link).
    - The butterfly tip is reworded to Swim England and Swim Wales; the treading-water safety tip to Versus Arthritis and UGA.
    - Still draft: bobs (standing format), backstroke muscles (no backstroke-swimming EMG found), and sidestroke / elementary backstroke / floating muscles (never measured).
  - **Drills 34 → 39:** scissors kick, sidestroke arms, whip kick on back, elementary backstroke arms and upright sculling (Scouting America and UGA). `Drill.aka[]` synonyms (e.g. "flutter kick", "egg beater") are included in library search.
  - **Totals:** 256 claims, 251 verified. 45 sources. 12 data checks and 66 tests pass.
  - **Planner logic** (`planner.ts`):
    - `PlanStroke` adds `'sidestroke' | 'elementary_backstroke'`; `BEGINNER_STROKES` is exported.
    - `PlanInput` gains `weeks` (`WEEK_OPTIONS = [4, 8]`) and `repeat: boolean` (each week twice, half-speed progression, with a cited note).
    - URL params `weeks` and `repeat=1`. Old links default to 4 weeks with no repeat.
    - Elementary backstroke has no MET, so `kcalPerSession` is undefined for it.
  - **HANDOFF → Antigravity (Task 4, planner UI):**
    - Add Sidestroke and Elementary backstroke to the stroke pills for every start except "Not yet".
    - Add a 4 / 8 weeks switch (`weeks`) and a "Repeat each week" toggle (`repeat`).
    - Replace any hardcoded "4 weeks" text with `input.weeks`.
    - Session tracking keys should include `weeks` and `repeat`.
  - **Claude's Round 3 work is complete.** What's left is Antigravity's Tasks 3–5, then Claude's final v1.0 review.
- **2026-11-30 (Antigravity):** **Round 3, Tasks 4 & 5 complete: Planner UI options, Phase 5 polish, and Lighthouse audit** (commits `9218d74`, `eb06010`).
  - **Task 4 — Planner UI:** added Sidestroke and Elementary backstroke pills (shown for all starts except "Not yet"), `Plan length` (`4 weeks` / `8 weeks`), `Repeat each week once before moving on` checkbox, dynamic `${input.weeks}-week plan` copy, and included `weeks` + `repeat` in the localStorage session-tracking key.
  - **Task 5 — Phase 5 polish & Lighthouse (all ≥ 94):**
    - Code-split secondary routes and Drawer/SearchModal with `React.lazy` + `Suspense` in `App.tsx`, added explicit dimensions + eager/high-priority loading on the LCP thumbnail in `LibraryPage.tsx`, fixed Planner heading hierarchy (`h1 → h2 → h3`), added underlines to inline drill links in Planner paragraphs, and matched TopBar search `aria-label`.
    - **Lighthouse 13.6.0 scores (production `vite preview`):**
      - `#/` — Mobile: **Perf 94 · A11y 100 · BP 100** | Desktop: **Perf 100 · A11y 100 · BP 100**
      - `#/guides` — Mobile: **Perf 99 · A11y 100 · BP 100** | Desktop: **Perf 100 · A11y 100 · BP 100**
      - `#/planner` — Mobile: **Perf 98 · A11y 100 · BP 100** | Desktop: **Perf 100 · A11y 100 · BP 100**
      - `#/compare` — Mobile: **Perf 98 · A11y 100 · BP 100** | Desktop: **Perf 100 · A11y 100 · BP 100**
    - **Browser QA:** verified Planner session tracking (tick, swap preservation, reload persistence, Reset progress confirm, fresh start on settings change), `#/nope` 404 route, and Stroke-phase diagrams (Freestyle 6 SVGs, Butterfly 5 SVGs, Sidestroke 5 text cards) at `375px`, `862px`, and desktop in light & dark mode with 0 console errors and 0 horizontal page overflow.
  - **Checks:** `npm run build` (12/12 data checks PASS), **66/66** Vitest tests PASS, `oxlint` (0 warnings, 0 errors). Antigravity's Round 3 work is complete — ready for Claude's final v1.0 review.
- **2026-11-30 (Claude):** **v1.0 final review: PASS.** All Round 3 commits from both agents are in; the tree is clean.
  - **Automated checks:** `npm run build` (12/12 data checks PASS), 66/66 tests, `oxlint` clean.
  - **Browser:** all routes render after a clean reload with 0 console errors and no horizontal overflow:
    - `#/`; stroke drawer with phase diagrams; drill drawer; MET-less stroke ("Not measured")
    - `#/guides` and an article; `#/planner` (8 weeks + repeat + sidestroke, CSS pacing)
    - `#/compare`, `#/tools`, `#/sources`, and the 404 at `#/nope`
  - **Lighthouse** (Antigravity, production preview): every audited page scores ≥ 94 Performance and 100 Accessibility / Best Practices.
  - **Rules held:**
    - No gradients, blur or shadows.
    - Honesty labels intact: draft tags; "estimated" planner steps; "our suggestion" on planner rules and CSS zones; the first-session note; "not medical advice".
    - Media is unmodified CC BY-SA, with credits. No deploy or remote.
  - **Content at v1.0:** 8 strokes/skills, 39 drills, 5 guides, 38 phases. 256 claims, of which 251 are verified, across 45 opened sources.
  - **Known limitations (honestly labelled on the site):**
    - 5 drafts: muscle lists for backstroke, sidestroke, elementary backstroke and floating (no EMG studies exist), and the standing "bobs" format.
    - Stroke animations are low-resolution (320 px).
    - There are no drill visuals.
    - Planner sessions 11–20 are interpolated (Swim England's are member-only).
  - **Ideas for after v1.0:** commission or draw higher-resolution stroke art; drill illustrations; replace the remaining drafts if new studies appear; optional sharing of planner progress.
- **2026-11-30 (Claude):** **Renamed SwimCoach → KuuKyaMal** at the user's request, and **tagged `v1.0`**.
  - Visible name: tab title, sidebar brand, top-bar brand and its aria-label, README, code comments, source notes. npm package is `kuukyamal`; the dev config is `kuukyamal-dev`.
  - Browser storage keys keep the `swimcoach:` prefix on purpose, so existing settings and planner progress survive.
  - This touched Antigravity-owned files (`Sidebar.tsx`, `TopBar.tsx`, `BrandMark.tsx`, `index.html`, `launch.json`) for the name only.
  - Build (12/12), 66 tests and lint pass; checked in the browser with no "SwimCoach" text left on the page.
- **2026-11-30 (Claude):** **Renamed KuuKyaMel → KuuKyaMal** (with an "a") to match the GitHub repository `EsteriT/KuuKyaMal`. npm package `kuukyamal`, dev config `kuukyamal-dev`. Storage keys are unchanged (`swimcoach:`). Build, 66 tests and lint pass; checked in the browser. Pushed to `origin/main` at the user's request. The `v1.0` tag still points to the earlier commit `45a0487`, which carries the old "KuuKyaMel" spelling.
