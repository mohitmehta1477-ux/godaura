import { useSettings, type SettingKey } from "@/lib/settings";

export function PolicyPage({ title, settingKey }: { title: string; settingKey: SettingKey }) {
  const setting = useSettings();
  const paragraphs = setting(settingKey)
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:py-16">
      <p className="eyebrow">The Goddess Aura</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl">{title}</h1>
      <div className="gold-rule mt-4" />
      <div className="mt-8 space-y-5 leading-relaxed text-muted-foreground">
        {paragraphs.map((p, i) => (
          <p key={i} className="whitespace-pre-line">
            {p}
          </p>
        ))}
      </div>
    </div>
  );
}
