import Link from "next/link";
import { cacheLife } from "next/cache";

import { buildFooterNav, toServiceNavItems } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { getServices } from "@/server/content/queries";
import { getSettings } from "@/server/content/settings";
import { Container } from "@/components/ui/section";
import { Logo } from "./logo";

/** Footer công khai trên nền navy: thương hiệu + liên hệ, ba cột liên kết, dòng bản quyền. */
export async function SiteFooter() {
  const [services, settings] = await Promise.all([getServices(), getSettings()]);
  const { contact, social } = settings;
  const footerNav = buildFooterNav(toServiceNavItems(services));
  const socialLinks = [
    { label: "Facebook", href: social.facebook },
    { label: "LinkedIn", href: social.linkedin },
    { label: "GitHub", href: social.github },
  ].filter((l): l is { label: string; href: string } => !!l.href);
  const contactLinks = [
    contact.email && { label: contact.email, href: `mailto:${contact.email}` },
    contact.phone && { label: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
  ].filter((l): l is { label: string; href: string } => !!l);

  return (
    <footer className="bg-navy text-navy-foreground">
      <Container className="grid gap-12 py-14 sm:py-16 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-4">
          <Logo variant="dark" size={40} />
          <p className="mt-5 max-w-[34ch] text-[0.9375rem] leading-relaxed text-navy-foreground/70">
            Website theo mẫu và thiết kế riêng cho doanh nghiệp Việt Nam.
          </p>
          {contactLinks.length > 0 && (
            <ul className="mt-6 flex flex-col gap-2 text-[0.9375rem]">
              {contactLinks.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="font-medium text-white underline-offset-4 hover:underline">{l.label}</a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:col-span-7 lg:col-start-6">
          {footerNav.map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2 className="text-sm font-semibold text-white">{group.title}</h2>
              <ul className="mt-4 flex flex-col gap-2.5">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-navy-foreground/70 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-3 py-6 text-[0.8125rem] text-navy-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {siteConfig.name} · {siteConfig.domain}
          </p>
          {socialLinks.length > 0 && (
            <ul className="flex gap-5">
              {socialLinks.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer" className="hover:text-white">{l.label}</a>
                </li>
              ))}
            </ul>
          )}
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
