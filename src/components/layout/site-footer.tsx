import Link from "next/link";
import { cacheLife } from "next/cache";
import { Mail, Phone } from "lucide-react";

import { buildFooterNav, toServiceNavItems } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { getServices } from "@/server/content/queries";
import { getSettings } from "@/server/content/settings";
import { Container } from "@/components/ui/section";
import { Logo } from "./logo";

export async function SiteFooter() {
  const [services, settings] = await Promise.all([getServices(), getSettings()]);
  const { contact, social } = settings;
  const footerNav = buildFooterNav(toServiceNavItems(services));
  const socialLinks = [
    { label: "Facebook", href: social.facebook },
    { label: "LinkedIn", href: social.linkedin },
    { label: "GitHub", href: social.github },
  ].filter((l): l is { label: string; href: string } => !!l.href);

  return (
    <footer className="border-t border-border bg-surface">
      <Container className="grid gap-12 pb-12 pt-16 sm:pt-20 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo showTagline />
          <p className="mt-4 max-w-[34ch] text-sm leading-relaxed text-muted-foreground">
            Website theo mẫu và thiết kế riêng cho từng thương hiệu.
          </p>
          <ul className="mt-6 flex flex-col gap-2.5 text-sm">
            {contact.email && (
              <li>
                <a href={`mailto:${contact.email}`} className="inline-flex items-center gap-2 text-foreground hover:text-primary">
                  <Mail className="size-4 text-muted-foreground" aria-hidden />
                  {contact.email}
                </a>
              </li>
            )}
            {contact.phone && (
              <li>
                <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-2 text-foreground hover:text-primary">
                  <Phone className="size-4 text-muted-foreground" aria-hidden />
                  {contact.phone}
                </a>
              </li>
            )}
          </ul>
          {socialLinks.length > 0 && (
            <ul className="mt-5 flex gap-4 text-sm">
              {socialLinks.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-heading">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 md:col-span-7 md:col-start-6">
        {footerNav.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="text-sm font-semibold text-heading">{group.title}</h2>
            <ul className="mt-4 flex flex-col gap-2.5">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-sm text-muted-foreground transition-colors hover:text-heading">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        </div>
      </Container>

      <Container aria-hidden className="overflow-hidden">
        <p className="select-none whitespace-nowrap font-display text-[clamp(4.5rem,22vw,19rem)] font-semibold leading-[0.8] tracking-[-0.06em] text-heading/[0.06] dark:text-white/[0.06]">
          KDigital
        </p>
      </Container>

      <div className="border-t border-border">
        <Container className="flex flex-col gap-2 py-6 text-[0.8125rem] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {siteConfig.name}. Bảo lưu mọi quyền.
          </p>
          <p>{siteConfig.domain}</p>
        </Container>
      </div>
    </footer>
  );
}

/** Năm hiện tại, được cache để trang vẫn prerender tĩnh (Cache Components). */
async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}
