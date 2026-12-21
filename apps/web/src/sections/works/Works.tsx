import WorkCylinder, { type CylinderItem } from './WorkCylinder'
import { getDictionary } from '@/i18n/dictionaries'
import type { Locale } from '@/i18n/config'

interface Project {
  id: string
  name: string
  name_ar?: string | null
  description: string | null
  description_ar?: string | null
  year: string | null
  tags: string[] | null
  image_url: string | null
  url?: string | null
  slug?: string | null
  is_case_study?: boolean | null
}

interface WorksProps {
  projects: Project[]
  locale?: Locale
  title?: string
  intro?: string
  autoSpin?: boolean
}

export default function Works({ projects, locale = 'en', title, intro, autoSpin }: WorksProps) {
  const dictionary = getDictionary(locale)
  const isAr = locale === 'ar'

  const items: CylinderItem[] = projects.map((project) => {
    const internal = project.is_case_study && project.slug ? `${isAr ? '/ar' : ''}/work/${project.slug}` : null
    return {
      id: project.id,
      name: isAr ? project.name_ar || project.name : project.name,
      description: isAr ? project.description_ar || project.description : project.description,
      year: project.year,
      tags: project.tags ?? [],
      image: project.image_url,
      href: internal || project.url || null,
      internal: Boolean(internal),
    }
  })

  return (
    <section id="works" className="n-section" data-depart="fold" lang={locale} dir={dictionary.direction} aria-labelledby="works-title">
      <div className="n-container">
        <header className="n-head" data-reveal="copy">
          <h2 id="works-title" className="n-h2">{title ?? dictionary.works.title}</h2>
          <p className="n-lead">{intro ?? (isAr ? 'مشاريع حقيقية، ونتائج حقيقية. أدِر العجلة واكتشف.' : 'Real projects, real results. Turn the wheel to explore.')}</p>
        </header>

        {projects.length === 0 ? (
          <p className="n-body">{dictionary.works.empty}</p>
        ) : (
          <WorkCylinder
            items={items}
            rtl={isAr}
            autoSpin={autoSpin}
            labels={{
              region: isAr ? 'أعمالنا' : 'Selected work',
              all: isAr ? 'كل المشاريع' : 'All projects',
              caseStudy: isAr ? 'أعجبك؟ اقرأ المزيد' : 'Interested? Explore more',
              visit: isAr ? 'زر الموقع' : 'Visit site',
            }}
          />
        )}
      </div>

      <style>{`
        .n-cyl { display: grid; gap: 28px; }
        .n-cyl__stage {
          --open: 480px;
          position: relative;
          height: clamp(380px, 42vw, 540px);
          perspective: 1100px;
          perspective-origin: 50% 45%;
          touch-action: pan-y;
          cursor: grab;
          user-select: none;
          -webkit-user-select: none;
          border-radius: var(--n-r-md);
          outline: none;
        }
        .n-cyl__stage:active { cursor: grabbing; }
        .n-cyl__stage:focus-visible { box-shadow: 0 0 0 3px rgb(var(--n-tone) / .35); }
        .n-cyl__drum { position: absolute; inset: 0; transform-style: preserve-3d; }
        .n-cyl__strip {
          position: absolute;
          top: 4%;
          bottom: 4%;
          left: 50%;
          overflow: hidden;
          border-radius: 12px;
          background: var(--n-tint);
          cursor: pointer;
          will-change: transform;
          -webkit-tap-highlight-color: transparent;
        }
        .n-cyl__img { position: absolute; top: 0; bottom: 0; left: 50%; width: var(--open); transform: translateX(-50%); }
        /* The glyph stage draws each picture in from the top once its symbols land (--reveal 0..1). */
        .n-cyl__img { clip-path: inset(0 0 calc((1 - var(--reveal, 1)) * 100%) 0); }
        /* Where the glyph stage carries T4 the drum does not also rise; everywhere else (phones, calm mode) it does. */
        #works[data-stage] .n-cyl__stage { animation: none; }
        .n-cyl__strip img { pointer-events: none; }
        .n-cyl__shade {
          position: absolute;
          inset: 0;
          background: #110F2E;
          opacity: var(--shade, 0);
          pointer-events: none;
        }
        .n-cyl__empty {
          position: absolute; inset: 0; display: grid; place-items: center;
          font-family: var(--font-display); font-size: var(--t-h3); color: var(--n-muted);
        }
        /* Every project at a glance; tapping one turns the drum to it. */
        .n-cyl__rail {
          display: flex;
          justify-content: center;
          gap: 8px;
          max-width: 860px;
          width: 100%;
          margin-inline: auto;
          padding: 4px 2px;
          overflow-x: auto;
          scroll-snap-type: x proximity;
          scrollbar-width: none;
        }
        .n-cyl__rail::-webkit-scrollbar { display: none; }
        .n-cyl__thumb {
          display: flex; align-items: center; gap: 10px; flex: 0 0 auto;
          min-height: 52px; padding: 6px 14px 6px 6px;
          border: 1px solid var(--n-line); border-radius: var(--n-r-sm);
          background: var(--n-card);
          color: var(--n-muted);
          scroll-snap-align: center;
          cursor: pointer;
          transition: border-color .25s var(--ease-out), color .25s var(--ease-out), transform .2s var(--ease-out);
        }
        [dir="rtl"] .n-cyl__thumb { padding: 6px 6px 6px 14px; }
        .n-cyl__thumb:hover { color: var(--n-ink); border-color: var(--n-line-strong); }
        .n-cyl__thumb:active { transform: scale(.98); }
        .n-cyl__thumb:focus-visible { outline: 2px solid var(--n-accent); outline-offset: 2px; }
        .n-cyl__thumb[aria-pressed="true"] { color: var(--n-ink); border-color: var(--n-strong); box-shadow: inset 0 -3px 0 var(--lime-300); }
        .n-cyl__thumb-img {
          position: relative; flex: 0 0 auto;
          width: 40px; height: 40px; border-radius: 6px; overflow: hidden;
          background: var(--n-tint);
          filter: grayscale(1); opacity: .65;
          transition: filter .3s var(--ease-out), opacity .3s var(--ease-out);
        }
        .n-cyl__thumb:hover .n-cyl__thumb-img,
        .n-cyl__thumb[aria-pressed="true"] .n-cyl__thumb-img { filter: none; opacity: 1; }
        .n-cyl__thumb-name { font-size: var(--t-small); font-weight: 500; white-space: nowrap; }
        .n-cyl__info {
          display: grid;
          max-width: 860px;
          margin-inline: auto;
          width: 100%;
        }
        .n-cyl__copy { display: grid; justify-items: start; gap: 12px; }
        .n-cyl__title { display: flex; align-items: baseline; gap: 12px; }
        .n-cyl__title .n-h3 { margin: 0; }
        .n-cyl__copy .n-body { margin: 0; max-width: 56ch; }
        @media (prefers-reduced-motion: no-preference) {
          .n-cyl__copy { animation: n-cyl-in .5s var(--ease-out) both; }
        }
        @keyframes n-cyl-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @media (max-width: 640px) {
          .n-cyl__stage { height: clamp(320px, 92vw, 400px); perspective: 700px; }
          .n-cyl__rail {
            justify-content: flex-start;
            width: auto;
            margin-inline: calc(var(--n-gutter) * -1);
            padding-inline: var(--n-gutter);
            scroll-padding-inline: var(--n-gutter);
          }
        }
        /* No panel behind the wheel: it sits straight on the page. */
        .n-cyl { gap: 32px; }
        .n-cyl__thumb[aria-pressed="true"] { border-color: var(--n-accent); box-shadow: inset 0 -3px 0 var(--lime-300); }
        .n-cyl__copy { gap: 14px; }
        .n-cyl__title { align-items: center; flex-wrap: wrap; }
        .n-cyl__title .n-h3 { font-size: clamp(1.75rem, 3.2vw, 2.5rem); line-height: 1.1; letter-spacing: -.02em; }
        [dir="rtl"] .n-cyl__title .n-h3 { letter-spacing: 0; line-height: 1.3; }
        .n-cyl__title .n-small {
          padding: 3px 10px; border-radius: 999px;
          background: var(--n-tint); color: var(--n-accent); font-weight: 500;
        }
        .n-cyl__copy .n-link {
          display: inline-flex; align-items: center; gap: 8px;
          min-height: 44px; padding: 0 20px; margin-top: 6px;
          border-radius: 999px;
          background: var(--lime-300); color: var(--indigo-900);
          font-weight: 600; text-decoration: none;
          transition: transform .2s var(--ease-out), background-color .2s ease;
        }
        .n-cyl__copy .n-link:hover { background: #B5EC5A; }
        .n-cyl__copy .n-link:active { transform: scale(.98); }
        .n-cyl__copy .n-link:focus-visible { outline: 2px solid var(--n-accent); outline-offset: 3px; }
        @media (max-width: 640px) {
          .n-cyl { gap: 22px; }
          .n-cyl__copy .n-link { width: 100%; justify-content: center; }
        }
      `}</style>
    </section>
  )
}
