import TryAgent from "@/components/TryAgent";
import { rank } from "@/lib/board";
import { listRuns } from "@/lib/db";
import { silks, variantName } from "@/lib/form";

export const dynamic = "force-dynamic";

export default async function Try() {
  const runs = rank(await listRuns());
  const best = runs[0];
  if (!best) return <p className="empty">No benchmarked variant yet.</p>;
  return (
    <TryAgent
      variant={{ id: best.variant_id, model: best.model, tools: best.tools, instructions: best.instructions }}
      run={{ id: best.id, name: variantName(best), silks: silks(best.variant_id, 0), metrics: best.metrics }}
    />
  );
}
