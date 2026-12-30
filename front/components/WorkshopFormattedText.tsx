import { safeWorkshopHtml } from "@/lib/events/workshop-details";
import { cn } from "@/lib/utils";

export const workshopTextClass =
  "whitespace-pre-wrap break-words [&_ol]:list-decimal [&_ul]:list-disc [&_ol]:ps-5 [&_ul]:ps-5 [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic [&_h2]:text-base [&_h2]:font-semibold [&_h3]:font-semibold [&_blockquote]:border-s-2 [&_blockquote]:border-current/25 [&_blockquote]:ps-3 [&_code]:font-mono [&_hr]:my-2 [&_hr]:border-current/25";

export function WorkshopFormattedText({
  text,
  html,
  className,
}: {
  text: string;
  html?: string | null;
  className?: string;
}) {
  const safeHtml = safeWorkshopHtml(html);
  const classes = cn(workshopTextClass, className);
  return safeHtml
    ? <div className={classes} dangerouslySetInnerHTML={{ __html: safeHtml }} />
    : <div className={classes}>{text}</div>;
}
