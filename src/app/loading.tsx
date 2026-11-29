import { Leaf } from "lucide-react";

export default function Loading() {
  return (
    <section className="vh-card vh-empty" role="status" aria-live="polite" aria-busy="true">
      <Leaf aria-hidden="true" size={40} />
      <h1>VayuHearth</h1>
      <p>Preparing your clean-air planner…</p>
      <span className="vh-loading-dot" aria-hidden="true" />
    </section>
  );
}
