import { Fragment, type CSSProperties } from 'react';
import type { Dictionary } from '@/i18n';
import { SECTION_IDS } from '@/lib/site';
import { PrimaryLink } from '../ui/Button';
import { HeroMedia } from './HeroMedia';
import { RichText } from '../ui/RichText';

// Entrance order in milliseconds: eyebrow, then each heading line, the description and the button.
const EYEBROW_AT = 150;
const TITLE_AT = 350;
const TITLE_STEP = 300;

const delay = (ms: number) => ({ '--delay': `${ms}ms` }) as CSSProperties;

// background is the image the admin chose under Hero Background, or null for the plain gradient
export const Hero = ({ t, background }: { t: Dictionary['hero']; background: string | null }) => {
  const subtitleAt = TITLE_AT + t.titleLines.length * TITLE_STEP + 150;
  const buttonAt = subtitleAt + 300;

  return (
    <section id="top" className="hero-sky hero-screen relative isolate flex flex-col justify-center overflow-hidden">
      {background && <HeroMedia src={background} />}
      <div className="container-page flex flex-col items-center pb-16 pt-28 text-center sm:pt-32">
        <p style={delay(EYEBROW_AT)} className="hero-fade rounded-full border border-fg/20 bg-fg/[0.06] px-4 py-1.5 text-[13px] font-medium">
          <RichText text={t.eyebrow} />
        </p>

        <h1 className="mt-7 text-[clamp(1.75rem,7.4vw,4rem)] font-medium leading-none dark:text-white [&:lang(bn)]:leading-[1.28] [&:lang(en)]:tracking-[-0.03em]">
          {t.titleLines.map((line, index) => (
            <span key={line} className="hero-line">
              <span style={delay(TITLE_AT + index * TITLE_STEP)}><RichText text={line} /> </span>
            </span>
          ))}
        </h1>

        {/* One centred paragraph, its lines evened out by the browser (text-wrap: balance), so a long description reads as
            two or three lines of similar length instead of one very wide line. Admins can still break it with <br>. */}
        <p style={delay(subtitleAt)} className="hero-fade hero-subtitle mt-8 max-w-xl text-balance leading-[1.625] text-fg/70 sm:max-w-[42rem]">
          {t.subtitleLines.map((line, index) => (
            <Fragment key={index}>
              <RichText text={line} />{' '}
            </Fragment>
          ))}
        </p>

        <div style={delay(buttonAt)} className="hero-fade mt-9">
          <PrimaryLink size="lg" href={`#${SECTION_IDS.contact}`}><RichText text={t.primaryCta} /></PrimaryLink>
        </div>
      </div>
    </section>
  );
};
