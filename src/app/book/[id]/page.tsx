import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookDetail } from "@/components/book/book-detail";
import { getCollectionBook } from "@/lib/collection";

export async function generateMetadata({
  params,
}: PageProps<"/book/[id]">): Promise<Metadata> {
  const { id } = await params;
  const book = await getCollectionBook(id);
  return { title: book?.title ?? "Libro no encontrado" };
}

export default function BookPage({ params }: PageProps<"/book/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/library"
        className="self-start text-sm text-stone-600 hover:text-stone-900 hover:underline dark:text-stone-400 dark:hover:text-stone-100"
      >
        ← Biblioteca
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <BookDetailForParams params={params} />
      </Suspense>
    </div>
  );
}

async function BookDetailForParams({
  params,
}: {
  params: PageProps<"/book/[id]">["params"];
}) {
  const { id } = await params;
  return <BookDetail id={id} />;
}

function DetailSkeleton() {
  return (
    <div className="grid animate-pulse gap-8 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr]">
      <div className="mx-auto aspect-[2/3] w-48 rounded-md bg-stone-200 md:w-full dark:bg-stone-800" />
      <div className="flex flex-col gap-4">
        <div className="h-9 w-3/4 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-5 w-1/3 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-20 rounded-lg bg-stone-200 dark:bg-stone-800" />
        <div className="h-4 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-4 rounded bg-stone-200 dark:bg-stone-800" />
        <div className="h-4 w-5/6 rounded bg-stone-200 dark:bg-stone-800" />
      </div>
    </div>
  );
}
