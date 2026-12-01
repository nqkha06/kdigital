import { homepageProcessSteps } from "@/content/home";
import { LpContainer, LpHeading } from "./primitives";

export function Process() {
  return (
    <section aria-labelledby="process-title" className="border-t border-border bg-surface py-20 sm:py-28">
      <LpContainer className="grid gap-9 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <LpHeading id="process-title" className="max-w-[13ch]">Cách chúng ta làm việc</LpHeading>
          <p className="mt-5 max-w-[42ch] leading-relaxed text-muted-foreground">
            Từng bước được trao đổi rõ ràng, từ nhu cầu ban đầu đến khi bàn giao.
          </p>
        </div>
        <ol className="min-w-0 border-t border-border">
          {homepageProcessSteps.map((step, index) => (
            <li key={step.title} className="grid gap-2 border-b border-border py-5 sm:grid-cols-[3rem_minmax(0,1fr)] sm:gap-5 sm:py-6">
              <span className="font-display text-2xl font-semibold tabular-nums text-primary">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3 className="text-lg font-semibold text-heading">{step.title}</h3>
                <p className="mt-1.5 max-w-[58ch] text-[0.9375rem] leading-relaxed text-muted-foreground">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </LpContainer>
    </section>
  );
}
