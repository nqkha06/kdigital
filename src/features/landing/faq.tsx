import Link from "next/link";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { JsonLd } from "@/components/marketing/json-ld";
import { getHomepageFaqs } from "@/server/content/queries";
import { LpContainer, LpHeading } from "./primitives";

export async function Faq() {
  const homepageFaqs = await getHomepageFaqs();
  if (!homepageFaqs.length) return null;
  return (
    <section aria-labelledby="faq-title" className="border-t border-border bg-background py-20 sm:py-28">
      <LpContainer className="grid gap-9 lg:grid-cols-[minmax(0,0.6fr)_minmax(0,1fr)] lg:gap-20">
        <div>
          <LpHeading id="faq-title">Bạn cần biết thêm?</LpHeading>
          <p className="mt-5 max-w-[36ch] leading-relaxed text-muted-foreground">
            Tìm câu trả lời nhanh tại đây, hoặc <Link href="/contact" className="font-semibold text-primary hover:underline">liên hệ KDigital</Link> để trao đổi nhu cầu của bạn.
          </p>
        </div>
        <Accordion type="single" collapsible className="min-w-0 border-t border-border">
          {homepageFaqs.map((item, index) => (
            <AccordionItem key={item.id} value={`faq-${index}`}>
              <AccordionTrigger className="py-5 text-left text-[1rem] font-semibold text-heading sm:text-[1.0625rem]">{item.question}</AccordionTrigger>
              <AccordionContent className="max-w-[65ch] pb-5 text-[0.9375rem] leading-relaxed text-muted-foreground">{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </LpContainer>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: homepageFaqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
      }} />
    </section>
  );
}
