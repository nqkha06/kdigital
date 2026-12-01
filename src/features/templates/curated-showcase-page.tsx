import { curatedShowcases } from "@/content/template-showcases";
import { upcomingTemplates } from "@/content/upcoming-templates";
import { TemplateShowcase } from "./template-showcase";

export function CuratedShowcasePage({ slug }: { slug: keyof typeof curatedShowcases }) {
  const data = curatedShowcases[slug];
  const related = upcomingTemplates
    .filter((item) => item.slug !== slug)
    .map((item) => ({ slug: item.slug, name: item.name, category: item.category.name, image: item.screenshots.homeDesktop }));
  return <TemplateShowcase data={data} related={related} />;
}
