import { redirect } from "next/navigation";
import {
  vectorizeHrefFromSearchParams,
  type SearchParamRecord,
} from "@/lib/vectorize-routes";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<SearchParamRecord>;
}) {
  const params = await searchParams;
  redirect(vectorizeHrefFromSearchParams(params));
}
