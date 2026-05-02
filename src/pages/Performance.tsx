import { useEffect, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Activity, Gauge, Timer, Zap } from "lucide-react";

type Metric = {
  key: "LCP" | "FCP" | "TTFB" | "CLS" | "INP";
  label: string;
  value: number | null;
  unit: string;
  good: number;
  needs: number;
  description: string;
};

const initialMetrics: Metric[] = [
  { key: "LCP", label: "Largest Contentful Paint", value: null, unit: "ms", good: 2500, needs: 4000, description: "Time until the largest visible element is rendered." },
  { key: "FCP", label: "First Contentful Paint", value: null, unit: "ms", good: 1800, needs: 3000, description: "Time until the first text or image appears." },
  { key: "TTFB", label: "Time to First Byte", value: null, unit: "ms", good: 800, needs: 1800, description: "Time until the first byte of the response is received." },
  { key: "INP", label: "Interaction to Next Paint", value: null, unit: "ms", good: 200, needs: 500, description: "Latency from user interaction to next paint." },
  { key: "CLS", label: "Cumulative Layout Shift", value: null, unit: "", good: 0.1, needs: 0.25, description: "Visual stability of the page." },
];

function rating(m: Metric): "good" | "needs-improvement" | "poor" | "pending" {
  if (m.value == null) return "pending";
  if (m.value <= m.good) return "good";
  if (m.value <= m.needs) return "needs-improvement";
  return "poor";
}

function ratingVariant(r: ReturnType<typeof rating>) {
  switch (r) {
    case "good": return "default" as const;
    case "needs-improvement": return "secondary" as const;
    case "poor": return "destructive" as const;
    default: return "outline" as const;
  }
}

export default function Performance() {
  const [metrics, setMetrics] = useState<Metric[]>(initialMetrics);

  useEffect(() => {
    const update = (key: Metric["key"], value: number) => {
      setMetrics((prev) => prev.map((m) => (m.key === key ? { ...m, value } : m)));
    };

    // TTFB from Navigation Timing
    try {
      const nav = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
      if (nav) update("TTFB", Math.round(nav.responseStart));
    } catch {}

    // FCP from Paint Timing
    try {
      const fcp = performance.getEntriesByName("first-contentful-paint")[0];
      if (fcp) update("FCP", Math.round(fcp.startTime));
    } catch {}

    const observers: PerformanceObserver[] = [];

    const safeObserve = (type: string, cb: (list: PerformanceObserverEntryList) => void) => {
      try {
        const po = new PerformanceObserver(cb);
        po.observe({ type, buffered: true } as PerformanceObserverInit);
        observers.push(po);
      } catch {}
    };

    safeObserve("paint", (list) => {
      for (const e of list.getEntries()) {
        if (e.name === "first-contentful-paint") update("FCP", Math.round(e.startTime));
      }
    });

    safeObserve("largest-contentful-paint", (list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) update("LCP", Math.round(last.startTime));
    });

    let cls = 0;
    safeObserve("layout-shift", (list) => {
      for (const e of list.getEntries() as unknown as Array<{ value: number; hadRecentInput: boolean }>) {
        if (!e.hadRecentInput) cls += e.value;
      }
      update("CLS", Math.round(cls * 1000) / 1000);
    });

    safeObserve("event", (list) => {
      let max = 0;
      for (const e of list.getEntries() as unknown as Array<{ duration: number }>) {
        if (e.duration > max) max = e.duration;
      }
      if (max > 0) update("INP", Math.round(max));
    });

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <AppLayout variant="public" title="Performance">
      <div className="max-w-5xl mx-auto space-y-6">
        <header className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground flex items-center gap-2">
            <Gauge className="h-7 w-7 text-accent" /> Web Vitals Report
          </h1>
          <p className="text-sm text-muted-foreground">
            Live measurements from your current browser session. Use this page after deployment to validate SEO and performance changes.
          </p>
        </header>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {metrics.map((m) => {
            const r = rating(m);
            return (
              <Card key={m.key}>
                <CardHeader className="pb-2 flex-row items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    {m.key === "LCP" && <Timer className="h-4 w-4 text-accent" />}
                    {m.key === "FCP" && <Zap className="h-4 w-4 text-info" />}
                    {m.key === "TTFB" && <Activity className="h-4 w-4 text-warning" />}
                    {m.key === "INP" && <Activity className="h-4 w-4 text-success" />}
                    {m.key === "CLS" && <Gauge className="h-4 w-4 text-muted-foreground" />}
                    {m.key}
                  </CardTitle>
                  <Badge variant={ratingVariant(r)} className="text-[10px]">{r}</Badge>
                </CardHeader>
                <CardContent className="space-y-1">
                  <p className="text-2xl font-bold text-foreground">
                    {m.value == null ? "—" : `${m.value}${m.unit ? ` ${m.unit}` : ""}`}
                  </p>
                  <p className="text-xs text-muted-foreground">{m.label}</p>
                  <p className="text-[11px] text-muted-foreground/80 pt-1">{m.description}</p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">How to read this</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>Values reflect this single page load in your current browser. Reload the page to take a fresh sample.</p>
            <p>Thresholds follow Google's Core Web Vitals guidance. For accurate field data, run Lighthouse against the published URL.</p>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}