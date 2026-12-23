import { Portal } from "@/components/Portal";
import { getOrder } from "@/server/order";
import { isStage } from "@/lib/stages";

type Search = Promise<{ stage?: string | string[] }>;

export default async function Page({ searchParams }: { searchParams: Search }) {
  const { stage } = await searchParams;
  const order = getOrder(isStage(stage) ? stage : "matching");
  return <Portal key={order.stage} order={order} />;
}
