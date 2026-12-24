import { Studio } from "@/features/studio";

export default async function Page({ searchParams }: { searchParams: Promise<{ sample?: string }> }) {
  const { sample } = await searchParams;
  return <Studio startWithSample={sample === "1"} />;
}
