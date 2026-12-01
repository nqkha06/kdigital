import Link from "next/link";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Container, Section } from "@/components/ui/section";
import { JsonLd } from "./json-ld";

export interface FaqItem {
  q: string;
  a: string;
}

/** Khối FAQ dùng chung: tiêu đề trái, accordion phải, kèm JSON-LD FAQPage. */
export function FaqBlock({
  items,
  title = "Câu hỏi thường gặp",
  tone = "surface",
  contactHref = "/contact",
  withJsonLd = true,
}: {
  items: readonly FaqItem[];
  title?: React.ReactNode;
  tone?: "default" | "surface" | "tint";
  contactHref?: string;
  withJsonLd?: boolean;
}) {
  return (
    <Section aria-labelledby="faq-title" tone={tone}>
      <Container>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="faq-title" className="text-h2 font-semibold">
              {title}
            </h2>
            <p className="mt-5 max-w-[40ch] leading-relaxed text-muted-foreground">
              Không thấy câu hỏi của bạn?{" "}
              <Link href={contactHref} className="font-medium text-primary underline-offset-4 hover:underline">
                Gửi câu hỏi cho chúng tôi
              </Link>
              .
            </p>
          </div>
          <Accordion type="single" collapsible className="border-t border-border lg:col-span-7 lg:col-start-6">
            {items.map((f, i) => (
              <AccordionItem key={f.q} value={`faq-${i}`}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Container>
      {withJsonLd && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: items.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          }}
        />
      )}
    </Section>
  );
}
