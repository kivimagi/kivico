import { lunchvotesHtml } from "@/lib/lunchvotes-pages";

export async function GET() {
  return lunchvotesHtml("advertise.html");
}
