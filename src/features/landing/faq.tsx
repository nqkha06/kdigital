import Link from "next/link";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Container } from "@/components/ui/section";
import { JsonLd } from "@/components/marketing/json-ld";
import { getHomepageFaqs } from "@/server/content/queries";

export async function Faq() {
  const homepageFaqs = await getHomepageFaqs();
  if (!homepageFaqs.length) return null;
  return (
    <section aria-labelledby="faq-title" className="border-t border-border py-16 sm:py-24">
      <Container className="grid gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-4">
          <h2 id="faq-title" className="font-display text-h2 font-semibold text-heading">Câu hỏi thường gặp</h2>
          <p className="mt-4 max-w-[36ch] leading-relaxed text-muted-foreground">
            Chưa thấy câu trả lời? <Link href="/contact" className="font-semibold text-heading underline underline-offset-4 hover:text-primary">Hỏi trực tiếp KDigital</Link>.
          </p>
        </div>
        <Accordion type="single" collapsible className="min-w-0 border-t border-heading lg:col-span-8">
          {homepageFaqs.map((item, index) => (
            <AccordionItem key={item.id} value={`faq-${index}`}>
              <AccordionTrigger className="py-5 text-left text-base font-semibold text-heading sm:text-[1.0625rem]">{item.question}</AccordionTrigger>
              <AccordionContent className="max-w-[65ch] pb-5 text-[0.9375rem] leading-relaxed text-muted-foreground">{item.answer}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Container>
      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: homepageFaqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
      }} />
    </section>
  );
}
