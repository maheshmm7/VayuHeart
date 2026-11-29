"use client";
import type { ImpactCategoryComparison } from "@/lib/impactCalculator";
export function ImpactChart({ items, title = "Your selected commute scenario", subtitle = "Illustrative estimates, not measured emissions.", compact = false }: { items: ImpactCategoryComparison[]; title?: string; subtitle?: string; compact?: boolean }) {
  return <section className="vh-card" aria-label="Impact comparison"><h3>{title}</h3>{!compact && <p className="vh-muted">{subtitle}</p>}
    {items.map((item) => { const max = Math.max(1, item.baselineScore, item.optimizedScore); const delta = item.baselineScore ? Math.round((item.optimizedScore - item.baselineScore) / item.baselineScore * 100) : 0;
      return <div className="vh-chart" key={item.category}><div className="vh-inline"><strong>{item.category}</strong><span>{delta > 0 ? "+" : ""}{delta}%</span></div>
        <p>Baseline <strong>{item.baselineScore} {item.unit}</strong></p><div className="vh-bar" aria-hidden="true"><span style={{ width: `${item.baselineScore / max * 100}%` }} /></div>
        <p>Selected alternative <strong>{item.optimizedScore} {item.unit}</strong></p><div className="vh-bar vh-bar-plan" aria-hidden="true"><span style={{ width: `${item.optimizedScore / max * 100}%` }} /></div>
        {item.optimizedScore > item.baselineScore && <p className="vh-warning">This alternative increases estimated commute emissions. Choose another option or keep your current routine.</p>}
      </div>;
    })}
  </section>;
}
