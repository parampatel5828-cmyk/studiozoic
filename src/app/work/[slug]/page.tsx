import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WORK_PROJECTS } from "@/data/studio";
import { WorkCaseStudyView } from "@/components/work/WorkCaseStudyView";

export function generateStaticParams() {
  return WORK_PROJECTS.map((work) => ({ slug: work.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const work = WORK_PROJECTS.find((item) => item.slug === slug);
  if (!work) {
    return { title: "Concept Not Found — STUDIOZOIC" };
  }
  return {
    title: `${work.title} (${work.statusLabel}) — STUDIOZOIC`,
    description: work.subtitle,
  };
}

async function WorkDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const work = WORK_PROJECTS.find((item) => item.slug === slug);
  if (!work) notFound();

  return <WorkCaseStudyView work={work} />;
}

export default function WorkDetailPage({
  params,
}: PageProps<"/work/[slug]">) {
  return (
    <main className="min-h-screen bg-[#050505] text-[#EAE8E3]">
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-[#050505] font-mono text-xs uppercase tracking-[0.26em] text-[#A7A7A7]">
            LOADING CONCEPT ARCHIVE...
          </div>
        }
      >
        <WorkDetailContent params={params} />
      </Suspense>
    </main>
  );
}
