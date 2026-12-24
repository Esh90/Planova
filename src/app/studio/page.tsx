import { Studio } from "@/features/studio";
import { PAGE_FONT } from "@/ui/font";

export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string; find?: string }> }) {
  const { sample, find } = await searchParams;
  return <div className={PAGE_FONT}><Studio key={sample ?? "own"} startWithSample={sample === "1"} find={find} /></div>;
}
