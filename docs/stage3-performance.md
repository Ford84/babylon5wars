# Stage 3 — performance and architecture
Baseline: combined Stage 1/2 commit dd995f0beae9a132b5f05f31137686eb712ca2e0. All four CI workflows passed on that exact revision. Keep its activation and acceptance gates. No release or model quality reduction is implied.

## 3.1 browser baseline
Run the Stage 3 fleet performance workflow, or start Vite on port 5173 and run node scripts/stage3-fleet-performance.mjs with Playwright 1.51.1 and Chromium installed. Three fresh browser contexts, 1280x900 DPR 1, cold HTTP cache: 8/24/48 ships, 2/6/12 six-fighter flights, 2/6/12 pods. Four existing hull types, actual Map3D GLBs and real movement/facing presentation updates. Wait for all six model factories; verify persistent canvas and capture actual renderer calls, submitted triangles, geometries, textures, CPU render wall time and two-animation-frame update latency, CDP JS heap and model Resource Timing transfer bytes. Save screenshots and JSON with commit and runner identity. Fixture is a rendering stress workload, not legal battle command simulation. The probe is opt-in and does not traverse model resources in ordinary play. No arbitrary FPS threshold. SwiftShader is software rendering, not physical GPU timing; CPU render time does not prove GPU completion. Renderer resource counts are not VRAM bytes; JS heap excludes GPU and other native memory. Vite local transfer sizes are not Cloudflare bandwidth.

## 3.2–3.7 remaining
- Record local Worker request latency, payloads and DB statements under representative large-fleet commands, distinguish local SQLite from D1.
- Select optional tactical mesh and GPU texture variants only after baseline results; retain full-resolution showcase sources, validate appearance and model bounds/facing. Test decompression and cache behaviour, measure before/after transfer and resource costs.
- Cache currently retains promises indefinitely; Map3D and showcase clones share source geometries/materials/textures. Implement ownership/leases before disposal, with pending loads and concurrent views covered. Do not dispose live shared objects.
- Split account/lobby Worker routes only with existing authentication, origin and private-state gates preserved.
- Repeat matched benchmarks and full Stage 1/2 regression before release; no extrapolated Cloudflare cost claims. Final source-artwork review and font exceptions remain outstanding.
