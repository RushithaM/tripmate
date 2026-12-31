import { rupees } from "@/lib/dates";
import { Bar } from "./ui";

/** How much of a cost, or of all costs, has been paid. */
export function PaidCard({ label, paid, total }: { label?: string; paid: number; total: number }) {
  return (
    <section className="flex flex-col gap-3.5 rounded-[28px] bg-night p-5.5 text-white">
      <div>
        {label && <p className="mb-0.5 text-sm text-night-muted">{label}</p>}
        <p className="text-3xl leading-[1.15] font-medium tracking-[-0.02em]">
          {rupees(paid)} <span className="text-[15px] tracking-normal text-night-muted">of {rupees(total)}</span>
        </p>
      </div>
      <Bar dark part={paid / total} />
    </section>
  );
}
