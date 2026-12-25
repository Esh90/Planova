import { Studio } from "@/features/studio";
import { PAGE_FONT } from "@/ui/font";

export default async function Page({ searchParams }: { searchParams: Promise<{ find?: string }> }) {
  const { find } = await searchParams;
  return <div className={PAGE_FONT}><Studio find={find} /></div>;
}
