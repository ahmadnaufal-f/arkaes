import * as React from "react";
import { createComponent, type EventName } from "@lit/react";
import {
  ArkInput as ArkInputElement,
  InputType,
  defineArkInput,
} from "@arkaes/ui";

defineArkInput();

export const ArkInput = createComponent({
  react: React,
  tagName: "ark-input",
  elementClass: ArkInputElement,
  events: {
    onInput: "input" as EventName<CustomEvent<{ value: string }>>,
    onChange: "change" as EventName<CustomEvent<{ value: string }>>,
  },
});

export { InputType };
