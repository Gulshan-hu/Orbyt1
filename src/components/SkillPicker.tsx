import { useEffect, useState } from "react";
import { Tag } from "./Tag";
import { fetchAllSkills, type OrbytSkill } from "@/lib/data";

export function SkillPicker({
  selected,
  onToggle,
}: {
  selected: string[];
  onToggle: (s: string) => void;
}) {
  const [skills, setSkills] = useState<OrbytSkill[]>([]);

  useEffect(() => {
    fetchAllSkills().then(setSkills);
  }, []);

  const byCategory = new Map<string, string[]>();
  for (const s of skills) {
    const arr = byCategory.get(s.category) ?? [];
    arr.push(s.name);
    byCategory.set(s.category, arr);
  }

  return (
    <div className="flex flex-col gap-4 max-h-[280px] overflow-y-auto pr-2">
      {[...byCategory.entries()].map(([cat, names]) => (
        <div key={cat}>
          <div className="text-[12px] text-[#A1A1A1] font-[Proza_Libre] mb-1.5">{cat}</div>
          <div className="flex flex-wrap gap-1.5">
            {names.map((s) => (
              <Tag key={s} small selected={selected.includes(s)} onClick={() => onToggle(s)}>
                {s}
              </Tag>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
