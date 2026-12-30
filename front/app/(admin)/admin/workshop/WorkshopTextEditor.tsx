"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { workshopTextClass } from "@/components/WorkshopFormattedText";
import { safeWorkshopHtml } from "@/lib/events/workshop-details";

const extensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    codeBlock: false,
    link: false,
    underline: false,
  }),
];

export function WorkshopTextEditor({
  id,
  labelId,
  text,
  html,
  placeholder,
  onChange,
}: {
  id: string;
  labelId: string;
  text: string;
  html?: string | null;
  placeholder: string;
  onChange: (text: string, html: string | null) => void;
}) {
  const editor = useEditor({
    extensions,
    immediatelyRender: false,
    content: safeWorkshopHtml(html) ?? {
      type: "doc",
      content: text.split("\n").map((line) => ({
        type: "paragraph",
        content: line ? [{ type: "text", text: line }] : [],
      })),
    },
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelId,
        "aria-placeholder": placeholder,
        "aria-description": "Ketik tanda hubung atau angka dengan titik, lalu spasi, untuk membuat daftar.",
        class: `${workshopTextClass} min-h-16 px-3 py-2.5 text-sm leading-relaxed outline-none`,
      },
    },
    onUpdate: ({ editor }) => {
      const plain = editor.state.doc.textBetween(0, editor.state.doc.content.size, "\n", "\n").trim();
      onChange(plain, plain ? safeWorkshopHtml(editor.getHTML()) : null);
    },
  });

  return (
    <div className="group relative min-h-16 rounded-[10px] border border-zinc-300/90 bg-white focus-within:border-zinc-900 focus-within:ring-2 focus-within:ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950/60 dark:focus-within:border-zinc-300 dark:focus-within:ring-white/15">
      {!text && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-3 top-2.5 text-sm leading-relaxed text-text-muted group-focus-within:hidden">
          {placeholder}
        </span>
      )}
      <EditorContent editor={editor} />
    </div>
  );
}
