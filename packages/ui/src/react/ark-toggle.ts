import * as React from "react";
import { createComponent, type EventName } from "@lit/react";
import { ArkToggle as ArkToggleElement, defineArkToggle } from "@arkaes/ui";

defineArkToggle();

export const ArkToggle = createComponent({
  react: React,
  tagName: "ark-toggle",
  elementClass: ArkToggleElement,
  events: {
    onInput: "input" as EventName<
      CustomEvent<{ checked: boolean; value: string }>
    >,
    onChange: "change" as EventName<
      CustomEvent<{ checked: boolean; value: string }>
    >,
  },
});
