import Image from "next/image";

/** Agent 的统一图标，两层叠在一起。 */
export function AgentLogo({ image }: { image?: string }) {
  if (image) {
    return (
      <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-[#edefff]">
        <Image src={image} alt="" width={32} height={32} className="size-8 object-contain" />
      </span>
    );
  }
  return (
    <span className="relative block size-12 shrink-0 rounded-[6px] bg-[#edefff]">
      <Image src="/icons/plaza/agent-front.svg" alt="" width={22} height={22} className={AGENT_LAYER_CLASS} />
      <Image src="/icons/plaza/agent-back.svg" alt="" width={22} height={22} className={AGENT_LAYER_CLASS} />
    </span>
  );
}

const AGENT_LAYER_CLASS = "absolute top-[13.17px] left-[13.17px] size-[21.67px] max-w-none -scale-x-100";

/** 连接器图标。 */
export function ConnectorLogo() {
  return <Image src="/icons/plaza/mcp.svg" alt="" width={48} height={48} className="size-12 shrink-0" />;
}
