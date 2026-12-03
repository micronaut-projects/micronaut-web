"use client";

import { useEffect, useState } from "react";
import { ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { docsSnippetCodeLanguageIcons } from "@/components/web/docs-snippet-icons";
import { dropConflictingCodeQuery } from "@/lib/code-preference-query";
import {
  isProgrammingLanguage,
  PROGRAMMING_LANGUAGE_EVENT,
  PROGRAMMING_LANGUAGE_LABELS,
  PROGRAMMING_LANGUAGES,
  readProgrammingLanguagePreference,
  saveProgrammingLanguagePreference,
  type ProgrammingLanguage,
} from "@/lib/programming-language-preference";
import { cn } from "@/lib/utils";

/**
 * The trigger shows the language named by the root `data-code-language`
 * attribute, which the layout's head script sets from the saved cookie before
 * the first paint. Every language is rendered and CSS shows the selected one,
 * so the server markup never depends on the cookie and the header neither
 * flashes Java nor shifts when it hydrates. Literal class names, so Tailwind
 * generates them.
 */
const selectedLanguageVisibility: Record<ProgrammingLanguage, string> = {
  java: "[:root[data-code-language]:not([data-code-language=java])_&]:hidden",
  kotlin: "hidden [:root[data-code-language=kotlin]_&]:inline-flex",
  groovy: "hidden [:root[data-code-language=groovy]_&]:inline-flex",
  python: "hidden [:root[data-code-language=python]_&]:inline-flex",
};

function CodeLanguageIcon({
  language,
  className,
}: {
  language: ProgrammingLanguage;
  className?: string;
}) {
  const icon = docsSnippetCodeLanguageIcons[language];
  return (
    <svg
      viewBox={icon.viewBox}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={cn("size-4 shrink-0", className)}
      dangerouslySetInnerHTML={{ __html: icon.body }}
    />
  );
}

/**
 * Site-wide language for code examples: docs snippet tabs and guide variants
 * open in it on every page and surface. Choosing a snippet tab or a guide
 * variant saves the same preference, so this menu always reflects the last
 * choice wherever it was made.
 */
export function CodeLanguageMenu({ className }: { className?: string }) {
  const [language, setLanguage] = useState<ProgrammingLanguage>("java");

  useEffect(() => {
    setLanguage(readProgrammingLanguagePreference());

    function onLanguageChange(event: Event) {
      const next = (event as CustomEvent<{ language?: unknown }>).detail
        ?.language;
      if (isProgrammingLanguage(next)) {
        setLanguage(next);
      }
    }

    window.addEventListener(PROGRAMMING_LANGUAGE_EVENT, onLanguageChange);
    return () =>
      window.removeEventListener(PROGRAMMING_LANGUAGE_EVENT, onLanguageChange);
  }, []);

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        // The checked item follows the same root attribute the trigger shows,
        // so it is right even after a change that announced no event.
        const shown = document.documentElement.dataset.codeLanguage;
        if (open && isProgrammingLanguage(shown)) {
          setLanguage(shown);
        }
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 w-9 gap-1.5 px-0 text-muted-foreground xl:w-auto xl:px-2.5",
            className,
          )}
          title="Code examples language"
          data-code-language-menu
        >
          <span className="sr-only">Code examples language: </span>
          {PROGRAMMING_LANGUAGES.map((option) => (
            <CodeLanguageIcon
              key={option}
              language={option}
              className={selectedLanguageVisibility[option]}
            />
          ))}
          {PROGRAMMING_LANGUAGES.map((option) => (
            <span
              key={option}
              className={cn(
                "sr-only text-foreground xl:not-sr-only",
                selectedLanguageVisibility[option],
              )}
            >
              {PROGRAMMING_LANGUAGE_LABELS[option]}
            </span>
          ))}
          <ChevronDownIcon
            className="hidden size-3.5 opacity-60 xl:block"
            aria-hidden="true"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Code examples</DropdownMenuLabel>
        <p className="px-2 pb-1.5 text-xs leading-5 text-muted-foreground">
          Docs snippets and guides open in this language on every page.
        </p>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={language}
          onValueChange={(value) => {
            if (isProgrammingLanguage(value)) {
              setLanguage(value);
              // Before saving: a guide follows the change using this URL.
              dropConflictingCodeQuery(value);
              saveProgrammingLanguagePreference(value);
            }
          }}
        >
          {PROGRAMMING_LANGUAGES.map((option) => (
            <DropdownMenuRadioItem key={option} value={option}>
              <CodeLanguageIcon
                language={option}
                className="text-muted-foreground"
              />
              {PROGRAMMING_LANGUAGE_LABELS[option]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
