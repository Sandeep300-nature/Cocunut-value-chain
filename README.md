# Coconut Value Chain Research & Innovation Platform

**Context:** ASIP B18 – SELCO Foundation  
**Team:** SynthX  
**Scope:** Frontend Prototype & Experimental Coconut Disease Detection Integration (`demo`)

---

## 1. Project Overview

The **Coconut Value Chain Research & Innovation Platform** is an enterprise-style research and livelihood innovation prototype built for the **ASIP B18** problem statement in collaboration with **SELCO Foundation**.

It enables researchers to map the end-to-end coconut value chain, research individual stages, document stakeholders, curate and verify evidence records, assemble structured 10-section ASIP B18 reports, and demonstrate three practical project prototypes under **Project Solutions**.

All research records, report drafts, and solution demonstration schedules persist locally in browser `localStorage`. Demonstration records are explicitly marked as sample/demo data to distinguish them from field-verified findings.

---

## 2. Main Platform Sections

### Mapping & Research
- **Overview:** Summary metrics across nodes, stakeholders, evidence claims, ASIP report sections, recently updated nodes, and quick shortcuts (all demonstration counts labelled clearly).
- **Coconut Value Chain:** Interactive horizontal 10-stage process map (`Input Supply` → `Cultivation` → `Crop Maintenance` → `Harvesting` → `Collection` → `Dehusking` → `Processing` → `Storage` → `Transportation` → `Marketing & Sales`) with Visual Process Map, Table View, and Stage Detail drawer, plus Add / Edit / Delete node support.
- **Node Explorer:** Stage-by-stage research workspace tracking activities, inputs/outputs, existing practices, technologies, challenges, energy requirements, linked stakeholders, linked evidence references, and completion progress.
- **Stakeholders:** Directory supporting filtering, search, and CRUD management across coconut value-chain stakeholder groups (`Farmers`, `Harvest workers`, `Processors`, `Traders`, `Transporters`, `Retailers`, `Technology providers`, `Government/Financial institutions`, etc.).

### Synthesis & Solutions
- **Evidence Library:** Research source & claim ledger with simulated local PDF metadata registration, verification workflow (`Pending Verification`, `Verified`, `Rejected`, `Insufficient Evidence`), and search/filtering.
- **Research Workspace:** Placeholder interface (`ResearchEngineService`) displaying **Research Engine Integration Pending** — ready for future AI document analysis integration without fabricating automated extraction results.
- **Reports:** Manual 10-section **ASIP B18** report editor (`Lifecycle`, `Nodal Points`, `Stakeholders`, `Challenges`, `Package of Practices`, `Technology Interventions`, `Capacity Building`, `Enterprise Opportunities`, `SELCO Opportunity`, `Income Impact`) with draft/reviewed status, evidence references, missing-information warnings, preview mode, and browser print/PDF export.
- **Project Solutions:** Dedicated section housing three functional Coconut prototypes:
  1. **Coconut Disease Detection** — Upload a whole coconut photograph (`.jpg`, `.jpeg`, `.png`, `.webp`), preview/remove/replace it, stage optional PDF documents separately, and click **Analyse Coconut** to send the image to the local `coconut-ai` TensorFlow.js inference server (`http://127.0.0.1:3001/api/predict`). Displays `HEALTHY` (`0`), `DISEASED` (`1`), or `UNCERTAIN` with confidence score, `EXPERIMENTAL` status badge, and model version. If the inference server is offline or no trained model is available, honestly displays `MODEL_UNAVAILABLE` without fabricating results.
  2. **Coconut Harvest Planner** — Interactive farmer harvest scheduling prototype backed by `mock-data/` JSON seeds, `SolutionDataService` (`localStorage` key `coconut_solutions_data_v1`), climber & transport assignments, edit/cancel controls, and client-side `.docx` structured table/record import preview via `mammoth`.
  3. **Coconut Climber Booking** — Interactive service-provider directory with location search, availability filtering, provider details drawer, simulated local booking confirmations, CRUD management, and `.docx` import preview.

### Workspace
- **Settings:** Project metadata configuration, demo-badge visibility toggle, JSON dataset export/import, and workspace reset controls.

---

## 3. Technology Stack

- **Frontend Framework:** React 19, TypeScript
- **Build & Tooling:** Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** Lucide React
- **Client Document Parsing:** Mammoth (`mammoth`) for `.docx` extraction in Harvest Planner & Climber Booking
- **State & Persistence:** React Context (`PlatformContext`) + `localStorage` + `mock-data/*.json` seed files
- **Optional External AI Inference Service:** Separate `coconut-ai` Node.js / TensorFlow.js WASM (`MobileNetV2` transfer learning) HTTP service (`http://127.0.0.1:3001`)

---

## 4. Installation & Running Locally

### Prerequisites
- Node.js v18+ (tested on Node.js v22.24.0) and npm

### Install Dependencies
```bash
npm install
```

### Run Development Server
```bash
npm run dev
```
By default, Vite serves the application at `http://127.0.0.1:5173/`.

### Typecheck & Production Build
```bash
npm run typecheck
npm run build
npm run preview
```

### Vercel Production Environment Variable
Set the following environment variable in **Vercel → Project Settings → Environment Variables** and redeploy:

```env
VITE_COCONUT_API_URL=https://<your-render-service>.onrender.com
```

When running locally (`localhost` / `127.0.0.1`) without `VITE_COCONUT_API_URL`, the frontend automatically falls back to `http://127.0.0.1:3001`. In production builds without `VITE_COCONUT_API_URL`, the frontend will not call localhost and will instead show an honest `API URL Not Configured` state.

---

## 5. Current Limitations & Experimental AI Status

- **Frontend-Only Architecture:** No backend database, authentication server, live farmer/climber registry API, or live RAG/LLM engine is implemented in this repository. All workspace edits are persisted only in the user's browser `localStorage`.
- **Research Workspace:** Intentionally displays **Research Engine Integration Pending** via the `ResearchEngineService` contract; it does not run automated AI document extraction.
- **Experimental Disease Classifier Status:** The connected `coconut-ai` `coconut-binary-classifier v1.1` (`MobileNetV2` transfer learning on `224x224` whole-coconut images) is **EXPERIMENTAL**. It was trained on a small provisional demonstration dataset (`11 HEALTHY`, `10 DISEASED` images) and uses a `0.65` confidence uncertainty threshold (`UNCERTAIN` when below threshold). Predictions reflect softmax scores on that small dataset and are **not** laboratory-verified or guaranteed diagnostic accuracy. Running live predictions inside **Coconut Disease Detection** requires starting the separate `coconut-ai` Node.js inference server (configured via `VITE_COCONUT_API_URL` in production or `http://127.0.0.1:3001` locally); otherwise the UI safely reports `MODEL_UNAVAILABLE`.
