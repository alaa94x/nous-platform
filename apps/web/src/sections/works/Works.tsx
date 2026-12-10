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
}

export default function Works({ projects, locale = 'en', title, intro }: WorksProps) {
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
    <section id="works" className="n-section" lang={locale} dir={dictionary.direction} aria-labelledby="works-title">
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
            labels={{
              region: isAr ? 'أعمالنا' : 'Selected work',
              previous: isAr ? 'المشروع السابق' : 'Previous project',
              next: isAr ? 'المشروع التالي' : 'Next project',
              caseStudy: isAr ? 'اقرأ دراسة الحالة' : 'View case study',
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
        .n-cyl__stage:focus-visible { box-shadow: 0 0 0 3px rgba(8, 71, 52, .35); }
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
        .n-cyl__strip img { pointer-events: none; }
        .n-cyl__shade {
          position: absolute;
          inset: 0;
          background: #06261C;
          opacity: var(--shade, 0);
          pointer-events: none;
        }
        .n-cyl__empty {
          position: absolute; inset: 0; display: grid; place-items: center;
          font-family: var(--font-display); font-size: 24px; color: var(--n-muted);
        }
        .n-cyl__info {
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
          align-items: end;
          gap: 24px;
          max-width: 860px;
          margin-inline: auto;
          width: 100%;
        }
        .n-cyl__copy { display: grid; justify-items: start; gap: 12px; }
        .n-cyl__title { display: flex; align-items: baseline; gap: 12px; }
        .n-cyl__title .n-h3 { margin: 0; }
        .n-cyl__copy .n-body { margin: 0; max-width: 56ch; }
        .n-cyl__controls { display: flex; gap: 8px; }
        .n-cyl__btn {
          display: grid;
          place-items: center;
          width: 44px;
          height: 44px;
          border: 1px solid var(--n-line);
          border-radius: 999px;
          background: transparent;
          color: var(--n-ink);
          cursor: pointer;
          transition: background-color .2s var(--ease-out), transform .2s var(--ease-out);
        }
        .n-cyl__btn:hover { background: var(--n-tint); }
        .n-cyl__btn:active { transform: scale(.96); }
        @media (prefers-reduced-motion: no-preference) {
          .n-cyl__copy { animation: n-cyl-in .5s var(--ease-out) both; }
        }
        @keyframes n-cyl-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
        @media (max-width: 640px) {
          .n-cyl__stage { height: clamp(320px, 92vw, 400px); perspective: 700px; }
          .n-cyl__info { grid-template-columns: 1fr; gap: 20px; }
        }
      `}</style>
    </section>
  )
}
