import React, { useState } from 'react';
import {
  BLOG_ARTICLES,
  BlogArticle,
  COMPANY,
  NAV_ITEMS,
  STUDIO_FAQS,
  STUDIO_SERVICES,
} from '../data/incredoo';
import { scrollToTarget } from '../motion/clock';
import { FitWord, Sheen } from '../motion/TextPrimitives';
import { InkSweepButton } from '../motion/Controls';
import { Sonar } from '../motion/NumbersAndLines';
import { AccordionItem } from '../motion/ScrollAndAtmosphere';
import { playSelectSound } from '../motion/sound';

interface ContactFooterSectionProps {
  onBookService: (serviceTitle: string) => void;
  onSelectArticle: (article: BlogArticle) => void;
}

export const ContactFooterSection: React.FC<ContactFooterSectionProps> = ({
  onBookService,
  onSelectArticle,
}) => {
  const [copied, setCopied] = useState<string | null>(null);
  const [drawerTab, setDrawerTab] = useState<'none' | 'journal' | 'faqs'>('none');
  const [openFaqIdx, setOpenFaqIdx] = useState<number>(0);

  const copyField = async (label: string, val: string) => {
    playSelectSound();
    try {
      await navigator.clipboard.writeText(val);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      window.location.href = label === 'email' ? `mailto:${val}` : `tel:${val}`;
    }
  };

  return (
    <section
      id="contact"
      data-chapter="6"
      data-ground="#050506"
      className="relative border-t border-[var(--line)] bg-[#070708]/90 backdrop-blur-md"
    >
      <div className="mx-auto max-w-[92rem] px-5 pb-24 pt-16 md:px-10 lg:px-14">
        {/* Compact Capabilities Bar + Verified Client Voice + CTA */}
        <div className="mb-10 flex flex-wrap items-start justify-between gap-6 border-b border-[var(--line)] pb-10">
          <div className="max-w-3xl space-y-3">
            <div className="flex items-center gap-2 font-mono-label text-[11px] text-[var(--cyan)]">
              <Sonar size={6} color="var(--amber)" />
              <span>ARCHITECTURE · INTERIORS · TURNKEY · 360° VR</span>
            </div>
            <h2 className="font-display text-3xl font-semibold text-white sm:text-4xl">
              Begin a{' '}
              <span className="font-serif-editorial font-normal italic text-[var(--amber)]">
                Commission
              </span>
            </h2>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {STUDIO_SERVICES.map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  title={`${srv.tagline} (${srv.duration})`}
                  onClick={() => {
                    playSelectSound();
                    onBookService(srv.title);
                  }}
                  className="focus-ring cursor-pointer rounded-full border border-[var(--line)] bg-black/50 px-3 py-1 font-mono-label text-[10px] text-white/85 transition-colors hover:border-[var(--amber)] hover:text-[var(--amber)]"
                >
                  {srv.title} · {srv.duration}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col items-start gap-4 md:items-end">
            <InkSweepButton
              label="Book Consultation ↗"
              variant="amber"
              onClick={() => {
                playSelectSound();
                onBookService(STUDIO_SERVICES[0].title);
              }}
            />
            <p className="max-w-md text-xs italic text-white/65 md:text-right">
              “{COMPANY.testimonial.quote}”{' '}
              <span className="not-italic font-mono-label text-[10px] text-[var(--amber)]">
                — {COMPANY.testimonial.author}, {COMPANY.testimonial.role}
              </span>
            </p>
          </div>
        </div>

        {/* Minimal Direct Contacts + Compact Journal & FAQ Drawers */}
        <div className="mb-10 grid gap-6 border-b border-[var(--line)] pb-10 md:grid-cols-12">
          <div className="space-y-1.5 md:col-span-5">
            <p className="font-display text-base font-semibold text-white">{COMPANY.legalName}</p>
            <p className="text-xs text-white/65">HQ: {COMPANY.addressMain}</p>
            <p className="text-xs text-white/65">Studio: {COMPANY.addressConsultation}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:col-span-7 md:justify-end">
            <button
              type="button"
              onClick={() => void copyField('phone1', COMPANY.phone1)}
              className="focus-ring cursor-pointer rounded-full border border-[var(--line)] bg-black/50 px-3.5 py-2 font-mono-label text-xs text-white/85 hover:border-[var(--amber)] hover:text-[var(--amber)]"
            >
              {copied === 'phone1' ? 'Copied ✓' : COMPANY.phone1}
            </button>
            <button
              type="button"
              onClick={() => void copyField('phone2', COMPANY.phone2)}
              className="focus-ring cursor-pointer rounded-full border border-[var(--line)] bg-black/50 px-3.5 py-2 font-mono-label text-xs text-white/85 hover:border-[var(--amber)] hover:text-[var(--amber)]"
            >
              {copied === 'phone2' ? 'Copied ✓' : COMPANY.phone2}
            </button>
            <button
              type="button"
              onClick={() => void copyField('email', COMPANY.email)}
              className="focus-ring cursor-pointer rounded-full border border-[var(--line)] bg-black/50 px-3.5 py-2 font-mono-label text-xs text-white/85 hover:border-[var(--cyan)] hover:text-[var(--cyan)]"
            >
              {copied === 'email' ? 'Copied ✓' : COMPANY.email}
            </button>
            <button
              type="button"
              onClick={() => {
                playSelectSound();
                setDrawerTab((t) => (t === 'journal' ? 'none' : 'journal'));
              }}
              className={`focus-ring cursor-pointer rounded-full border px-3 py-2 font-mono-label text-[10px] transition-colors ${
                drawerTab === 'journal'
                  ? 'border-[var(--amber)] bg-[var(--amber)] font-semibold text-[#080706]'
                  : 'border-white/15 bg-black/45 text-white/75 hover:text-white'
              }`}
            >
              Journal ({BLOG_ARTICLES.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playSelectSound();
                setDrawerTab((t) => (t === 'faqs' ? 'none' : 'faqs'));
              }}
              className={`focus-ring cursor-pointer rounded-full border px-3 py-2 font-mono-label text-[10px] transition-colors ${
                drawerTab === 'faqs'
                  ? 'border-[var(--amber)] bg-[var(--amber)] font-semibold text-[#080706]'
                  : 'border-white/15 bg-black/45 text-white/75 hover:text-white'
              }`}
            >
              FAQs ({STUDIO_FAQS.length})
            </button>
          </div>
        </div>

        {/* Optional On-Click Interactive Drawer (zero visual clutter until opened) */}
        {drawerTab === 'journal' ? (
          <div className="mb-10 grid gap-4 md:grid-cols-3">
            {BLOG_ARTICLES.map((art) => (
              <button
                key={art.id}
                type="button"
                onClick={() => {
                  playSelectSound();
                  onSelectArticle(art);
                }}
                className="focus-ring glass-surface-tight flex cursor-pointer flex-col justify-between p-4 text-left transition-colors hover:border-[var(--amber)]/60"
              >
                <div>
                  <span className="font-mono-label text-[10px] text-[var(--amber)]">
                    {art.published} · {art.readTime}
                  </span>
                  <h3 className="font-display mt-1.5 text-base font-semibold text-white">
                    {art.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs text-white/65">{art.excerpt}</p>
                </div>
                <span className="font-mono-label mt-3 text-[10px] text-[var(--cyan)]">
                  READ BRIEF →
                </span>
              </button>
            ))}
          </div>
        ) : null}

        {drawerTab === 'faqs' ? (
          <div className="glass-surface mb-10 divide-y divide-[var(--line)] px-5 py-2">
            {STUDIO_FAQS.map((faq, idx) => (
              <AccordionItem
                key={faq.q}
                question={faq.q}
                answer={faq.a}
                isOpen={openFaqIdx === idx}
                onToggle={() => setOpenFaqIdx((prev) => (prev === idx ? -1 : idx))}
              />
            ))}
          </div>
        ) : null}

        {/* Anchor Jump Pills */}
        <div className="mb-8 flex flex-wrap gap-2">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                playSelectSound();
                scrollToTarget(`#${item.id}`);
              }}
              className="focus-ring cursor-pointer rounded-full border border-white/10 px-3 py-1.5 font-mono-label text-[10px] text-white/65 hover:border-[var(--amber)]/50 hover:text-white"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Monumental FitWord Mark */}
        <div className="relative overflow-hidden py-1">
          <FitWord text="INCREDOO" maxVw={22} fillRatio={0.99}>
            {(fittedStyle) => (
              <div className="relative w-full">
                <div
                  className="font-display w-full select-none whitespace-nowrap text-center font-semibold uppercase text-white/95"
                  style={fittedStyle}
                >
                  INCREDOO
                </div>
                <Sheen
                  text="INCREDOO"
                  className="font-display whitespace-nowrap text-center font-semibold uppercase"
                  style={fittedStyle}
                />
              </div>
            )}
          </FitWord>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 font-mono-label text-[10px] text-white/50">
          <span>{COMPANY.copyright}</span>
          <span>JABALPUR · MUMBAI · HYDERABAD · DELHI NCR · DUBAI</span>
        </div>
      </div>
    </section>
  );
};
