import Link from "next/link";
import { ChartNoAxesCombined } from "lucide-react";
export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Raksharth home">
      <span>
        <ChartNoAxesCombined size={21} strokeWidth={2.6} />
      </span>
      Raksharth
    </Link>
  );
}
