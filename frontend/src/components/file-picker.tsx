"use client";

import { Icon, icons } from "./ui";

export function FilePicker({ label, icon = icons.upload, file, accept = "application/pdf,image/*", onChoose }: { label: string; icon?: string; file: File | null; accept?: string; onChoose: (file: File) => void }) {
  return (
    <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-[1.5px] border-dashed border-edge bg-soft px-4 py-3 text-center text-[15px] font-semibold hover:bg-mint has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal">
      <Icon path={file ? icons.check : icon} size={26} />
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
