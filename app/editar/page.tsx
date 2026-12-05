import ComparisonView from "@/components/comparison-view";
import { publishedTable } from "@/lib/published-table";

export default function EditorPage() {
  return <ComparisonView table={publishedTable} showCSV />;
}
