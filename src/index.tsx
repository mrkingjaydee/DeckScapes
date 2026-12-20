import { definePlugin } from "@decky/api";
import { initializeLifecycle } from "./core/lifecycle";
import { Content, markPluginListEntry } from "./ui/Content";
import { PluginIcon } from "./ui/PluginIcon";

export default definePlugin(() => {
  const onDismount = initializeLifecycle();

  return {
    name: "DeckScapes",
    titleView: <div>DeckScapes</div>,
    content: <Content />,
    icon: <PluginIcon markPluginListEntry={markPluginListEntry} />,
    onDismount,
  };
});
