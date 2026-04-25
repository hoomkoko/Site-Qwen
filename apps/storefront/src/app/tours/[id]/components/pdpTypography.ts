export const PDP_CONTENT_WIDTH = 'max-w-[760px]';

export const PDP_CONTENT_TEXT = 'text-foreground font-sans text-sm leading-relaxed font-normal';

export const PDP_SHORT_DESCRIPTION_TEXT =
  'text-foreground font-sans text-base leading-7 font-semibold';

export const PDP_CONTENT_LIST =
  'text-foreground font-sans m-0 max-w-[760px] list-disc space-y-1.5 pl-5 text-sm leading-relaxed font-normal';

export const PDP_CONTENT_HTML = [
  'max-w-[760px] font-sans text-sm leading-relaxed text-foreground',
  '[&_p]:my-4 [&_p]:font-sans [&_p]:text-sm [&_p]:leading-relaxed [&_p]:font-normal [&_p]:text-foreground',
  '[&_ul]:my-4 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5',
  '[&_ol]:my-4 [&_ol]:list-decimal [&_ol]:space-y-1.5 [&_ol]:pl-5',
  '[&_li]:my-1.5 [&_li]:font-sans [&_li]:text-sm [&_li]:leading-relaxed [&_li]:font-normal [&_li]:text-foreground',
  '[&_strong]:font-normal [&_b]:font-normal',
  '[&_a]:text-foreground [&_a]:underline',
].join(' ');
