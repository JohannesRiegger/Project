---
mode: agent
description: Debug a Chronicle (live/replay) subscription issue for this report using the harness's real/fixture Chronicle inspect-and-replay panel.
---

Diagnose a Chronicle subscription problem for this report.

1. Confirm `report-plugin.json`'s `capabilities` actually includes
   `"chronicle:subscribe"` and that a `chronicle` block declares the
   stream(s)/bundle/typePrefix this report subscribes to -- a missing
   capability declaration surfaces as a silent `capability_denied` error
   from `sdk.chronicle.subscribe(...)`, not a connection failure.
2. Start `bmg-report dev` and open the report inside
   `reporting/apps/report-harness`'s preview shell.
3. Use the harness's **protocol log** panel to inspect the raw
   `chronicle.subscribe`/`chronicle.data`/`chronicle.status` messages
   exchanged over the sandbox `MessageChannel` -- confirm a
   `chronicle.subscribe` request was actually sent (not swallowed by an
   unhandled promise rejection in report code) and that an ack was
   received.
4. In **mock mode**, use the harness's Chronicle **fixture inspect and
   replay** controls to load a canned event sequence and replay it at
   controllable speed -- confirm the report's subscription handler
   reacts correctly to `chronicle.data`/`chronicle.status` pushes in
   isolation from any real backend.
5. In **real mode**, use the harness's Chronicle **real inspect** view
   (backed by the authenticated dev-gateway's Chronicle bridge) to watch
   the live stream and compare its shape against the fixture data used in
   mock mode -- a shape mismatch here is usually the actual defect.
6. Common root causes to check first: an `onDeactivate`/`onDispose`
   handler is unsubscribing too early; the report never calls
   `sdk.chronicle.subscribe` because an earlier `await` threw; the
   `typePrefix`/`bundle` filter in the subscription request doesn't match
   what the backend is actually publishing.
7. Once root-caused, add or update a Chronicle-focused assertion in
   `tests/sdk-conformance.spec.ts` using `MockReportHost`'s
   `emitChronicleData`/`emitChronicleStatus` helpers so the specific
   failure mode has a regression test.
