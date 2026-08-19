"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { ru } from "@/locales/ru";

const messages: Readonly<Record<string, string>> = {
  invited: ru.common.invitationSent,
  created: ru.common.created,
  saved: ru.common.saved,
  archived: ru.common.archived,
  consent: ru.common.consentSaved,
};

export function QueryToast(): null {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();
  const feedbackKey = Object.keys(messages).find(
    (candidate) => searchParams.get(candidate) === "1",
  );
  const { notify } = useToast();
  const handledUrl = useRef("");

  useEffect(() => {
    const currentUrl = `${pathname}?${queryString}`;
    if (handledUrl.current === currentUrl) return;
    if (!feedbackKey) return;
    handledUrl.current = currentUrl;
    notify(
      "success",
      messages[feedbackKey] ?? ru.common.actionSucceeded,
    );
    const clean = new URLSearchParams(queryString);
    clean.delete(feedbackKey);
    router.replace(clean.size > 0 ? `${pathname}?${clean}` : pathname, {
      scroll: false,
    });
  }, [feedbackKey, notify, pathname, queryString, router]);

  return null;
}
