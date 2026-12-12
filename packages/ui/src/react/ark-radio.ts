import * as React from "react";
import { createComponent, type EventName } from "@lit/react";
import { ArkRadio as ArkRadioElement, defineArkRadio } from "@arkaes/ui";

defineArkRadio();

export const ArkRadio = createComponent({
  react: React,
  tagName: "ark-radio",
  elementClass: ArkRadioElement,
  events: {
    onInput: "input" as EventName<
      CustomEvent<{ checked: boolean; value: string }>
    >,
    onChange: "change" as EventName<
      CustomEvent<{ checked: boolean; value: string }>
    >,
    onSelect: "ark-radio-select" as EventName<
      CustomEvent<{ value: string; radio: ArkRadioElement }>
    >,
  },
});
