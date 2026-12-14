import "@arkaes/ui/register/ark-input";

// Expose this module URL to the browser fixture. A fresh iframe imports it in
// its own realm so its custom element registry starts empty, independently of
// Storybook's preview registration.
export const browserFormsRegistrationUrl = import.meta.url;
