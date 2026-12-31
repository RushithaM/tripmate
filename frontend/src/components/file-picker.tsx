"use client";

import { Icon, icons } from "./ui";

export function FilePicker({ label, file, accept = "application/pdf,image/*", onChoose }: { label: string; file: File | null; accept?: string; onChoose: (file: File) => void }) {
  return (
    <label className="flex min-h-14 cursor-pointer items-center justify-center gap-2.5 rounded-2xl border border-dashed border-edge bg-soft p-4 text-center text-[15px] font-semibold has-focus-visible:outline-2 has-focus-visible:outline-brand">
      <Icon path={file ? icons.check : icons.upload} size={20} />
      <span className="min-w-0 break-all">{file ? file.name : label}</span>
      <input
        type="file"
        accept={accept}
        aria-label={file ? `${label}. Chosen: ${file.name}` : label}
        className="sr-only"
        onChange={(e) => {
          const chosen = e.target.files?.[0];
          if (chosen) onChoose(chosen);
          e.target.value = ""; // so the same file can be chosen again
        }}
      />
    </label>
  );
}
