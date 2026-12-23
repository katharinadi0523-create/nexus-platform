"use client";

import "@arco-design/web-react/es/_util/react-19-adapter";
import { useEffect, type ReactNode } from "react";
import { Message } from "@arco-design/web-react";
import { setGlobalMessageApi } from "../patterns/globalMessage";
import { ArcoTheme19155Provider } from "./ArcoTheme19155Provider";

const MESSAGE_ROOT_ID = "yb-message-root";

function MessageHost() {
  const [api, holder] = Message.useMessage({
    maxCount: 3,
    getContainer: () => document.getElementById(MESSAGE_ROOT_ID) ?? document.body,
  });

  useEffect(() => {
    setGlobalMessageApi(api);
    return () => setGlobalMessageApi(null);
  }, [api]);

  return holder;
}

/** 平台 UX 规范的根：Arco 主题、中文语言包和全局提示。放在布局里，页面不用再包。 */
export function AiuxRoot({ children }: { children: ReactNode }) {
  return (
    <ArcoTheme19155Provider>
      <MessageHost />
      {children}
    </ArcoTheme19155Provider>
  );
}

/** 全局提示的挂载点，放在内容区顶部。 */
export function AiuxMessageRoot() {
  return <div id={MESSAGE_ROOT_ID} className="yb-message-root" />;
}
