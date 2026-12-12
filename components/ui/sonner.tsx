"use client";

import { Toaster as SonnerToaster } from "sonner";

export function Toaster() {
  return (
    <SonnerToaster
      theme="light"
      position="top-right"
      duration={4000}
      gap={8}
      offset={16}
      visibleToasts={4}
      closeButton={false}
      icons={{ success: null }}
      containerAriaLabel="Notifications"
      style={{ fontFamily: "inherit" }}
      toastOptions={{
        duration: 4000,
        classNames: {
          toast: "!rounded-md !border !border-outline !p-5 !shadow-sm",
          title: "!text-sm !leading-5 !font-normal",
          success: "!bg-success-container !text-on-success-container",
          default: "!bg-surface !text-on-surface",
        },
      }}
    />
  );
}
