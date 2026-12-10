"use client";

import { MessageCircle } from "lucide-react";
import { COMPANY_INFO } from "@/lib/constants";

export function WhatsAppFloat() {
  const message = encodeURIComponent(
    "Hello Rethanesh Bus Service! I need assistance with a bus ticket / charter booking."
  );

  return (
    <a
      href={`https://wa.me/919585569778?text=${message}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp with Rethanesh Bus Service"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white px-4 py-3 shadow-card transition-all hover:scale-105"
    >
      <MessageCircle className="h-5 w-5 fill-white/20" />
    </a>
  );
}
