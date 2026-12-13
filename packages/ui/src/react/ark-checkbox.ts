import * as React from "react";
import { createComponent, type EventName } from "@lit/react";
import {
  ArkCheckbox as ArkCheckboxElement,
  defineArkCheckbox,
} from "@arkaes/ui";

defineArkCheckbox();

export const ArkCheckbox = createComponent({
  react: React,
  tagName: "ark-checkbox",
  elementClass: ArkCheckboxElement,
  events: {
    onInput: "input" as EventName<
      CustomEvent<{ checked: boolean; value: string }>
    >,
    onChange: "change" as EventName<
      CustomEvent<{ checked: boolean; value: string }>
    >,
  },
});
