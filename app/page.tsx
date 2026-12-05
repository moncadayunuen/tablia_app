import ComparisonView from "@/components/comparison-view";
import { publishedTable } from "@/lib/published-table";

export default function Home() {
  return <ComparisonView table={publishedTable} />;
}
