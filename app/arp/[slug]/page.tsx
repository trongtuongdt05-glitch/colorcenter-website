import Page from "../page";
import { notFound } from "next/navigation";
import { routes } from "../routes";
export { metadata } from "../page";
export default async function Module({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string>>;
}) {
  const { slug } = await params;
  const tab = Object.keys(routes).find((k) => routes[k] === slug);
  if (!tab) notFound();
  return Page({
    searchParams: Promise.resolve({ ...(await searchParams), tab }),
  });
}
