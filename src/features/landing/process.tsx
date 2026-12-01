import { Container, SectionHeader } from "@/components/ui/section";
import { homepageProcessSteps } from "@/content/home";

/** Quy trình làm việc — các bước thật sự nối tiếp nhau nên được đánh số. */
export function Process() {
  return (
    <section aria-labelledby="process-title" className="py-16 sm:py-24">
      <Container>
        <SectionHeader id="process-title" title="Cách chúng ta làm việc" lede="Mỗi bước đều được trao đổi và xác nhận trước khi sang bước tiếp theo." />
        <ol className="mt-10 grid border-t border-heading sm:mt-14 sm:grid-cols-2 lg:grid-cols-5">
          {homepageProcessSteps.map((step, index) => (
            <li key={step.title} className="border-b border-border py-6 sm:pr-6 lg:border-b-0 lg:border-r lg:px-5 lg:py-8 lg:first:pl-0 lg:last:border-r-0">
              <span className="font-display text-sm font-semibold tabular-nums text-primary">Bước {index + 1}</span>
              <h3 className="mt-3 text-lg font-semibold text-heading">{step.title}</h3>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
