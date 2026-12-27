import Link from "@/components/link";
import { ArrowUpRight } from "lucide-react";
import { version } from "../../package.json";

const footerGroups = [
    {
        title: "Explore",
        links: [
            { label: "All mousepads", href: "/mousepads" },
            { label: "Glasspads", href: "/mousepads/glasspads" },
            { label: "Guides", href: "/mousepads/guides" },
            { label: "IEMs", href: "/iems" },
            { label: "Mouse skates", href: "/accessories/mouse-skates" },
        ],
    },
    {
        title: "Brands",
        links: [
            { label: "All mousepad brands", href: "/mousepads/brand" },
            { label: "Artisan mousepads", href: "/mousepads/brand/artisan" },
            { label: "Xraypad mousepads", href: "/mousepads/brand/xraypad" },
            { label: "Zowie mousepads", href: "/mousepads/brand/zowie" },
            { label: "LGG mousepads", href: "/mousepads/brand/lgg" },
        ],
    },
    {
        title: "Research",
        links: [
            {
                label: "Universal compare",
                href: "/mousepads/compare/universal",
            },
            { label: "Popular comparisons", href: "/mousepads/compare" },
            { label: "Compare IEMs", href: "/iems/compare" },
            { label: "Best gear lists", href: "/best" },
        ],
    },
    {
        title: "Community",
        links: [
            { label: "My account", href: "/account" },
            {
                label: "Submit a review",
                href: "https://forms.gle/5b1QejGptx63eQHw9",
            },
            { label: "Editorial policy & disclosures", href: "/editorial-policy" },
            { label: "Affiliate disclosure", href: "/disclosure" },
            { label: "Follow on X", href: "https://x.com/suryansu87" },
        ],
    },
] as const;

// "3.0.0" reads as "3.0".
const release = version.split(".").slice(0, 2).join(".");

export function SiteFooter() {

    return (
        <footer className="relative isolate overflow-hidden border-y border-white/8 bg-[#08080b] text-white">
            <div className="grid border-y border-white/8 sm:grid-cols-2 lg:grid-cols-4 lg:border-l lg:border-t-0 px-6">
                {footerGroups.map((group) => (
                    <section
                        key={group.title}
                        className="border-b border-white/8 p-5 last:border-b-0 sm:border-b-0 sm:border-r sm:p-7 sm:last:border-r-0 lg:p-9"
                    >
                        <p className="text-[10px] font-semibold uppercase text-white/65 sm:text-xs">
                            {group.title}
                        </p>
                        <nav aria-label={`${group.title} links`} className="mt-6 space-y-4">
                            {group.links.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="group flex items-center justify-between gap-3 text-sm text-white/66 transition-colors hover:text-white sm:text-[15px]"
                                >
                                    {link.label}
                                    <ArrowUpRight className="size-3.5 -translate-x-1 translate-y-1 opacity-0 transition-all group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100" />
                                </Link>
                            ))}
                        </nav>
                    </section>
                ))}
            </div>

            <div className="flex flex-col gap-4 px-5 py-6 text-xs text-white/65 sm:px-8 md:flex-row md:items-center md:justify-between lg:px-12 xl:px-16">
                <p>© 2026 FragBasic {release}. FPS gear research.</p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    <span>No sponsored rankings</span>
                    <span>Built in India</span>
                    <Link
                        href="/sitemap"
                        className="transition-colors hover:text-white"
                    >
                        Sitemap
                    </Link>
                </div>
            </div>

            <svg aria-hidden="true" focusable="false" viewBox="0 0 1000 145" className="w-full select-none border-t border-white/8 px-3 pt-4">
                <text x="500" y="116" textAnchor="middle" fill="white" opacity="0.035" fontSize="157" fontWeight="600" letterSpacing="-10">FRAGBASIC</text>
            </svg>
        </footer>
    );
}
