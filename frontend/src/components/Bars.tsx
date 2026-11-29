import { useState } from "react";

interface Props {
  data: { label: string; values: number[] }[];
  series: { name: string; color: string }[];
  format?: (n: number) => string;
  height?: number;
}

/** Small accessible bar chart (grouped when there are two series). */
export function Bars({ data, series, format = (n) => String(n), height = 180 }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const max = Math.max(1, ...data.flatMap((d) => d.values));
  return (
    <div>
      {series.length > 1 && (
        <div className="mb-3 flex gap-4 text-sm text-umber">
          {series.map((s) => <span key={s.name} className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} />{s.name}</span>)}
        </div>
      )}
      <div className="relative" style={{ height }} aria-hidden>
        <div className="absolute inset-x-0 top-0 border-t border-dashed border-linen" />
        <span className="absolute -top-2.5 right-0 bg-ivory pl-1 text-[11px] text-umber">{format(max)}</span>
        <div className="absolute inset-0 flex items-end gap-2 border-b border-walnut/25 pt-3">
          {data.map((d, i) => (
            <div key={d.label} className="relative flex h-full flex-1 cursor-default items-end justify-center gap-[2px]"
              onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              {d.values.map((v, j) => (
                <div key={j} className="w-full max-w-9 rounded-t-[4px] transition-opacity"
                  style={{ height: `${(v / max) * 100}%`, minHeight: v ? 3 : 0, background: series[j].color, opacity: hover === null || hover === i ? 1 : 0.45 }} />
              ))}
              {hover === i && (
                <div className="pointer-events-none absolute bottom-full z-10 mb-2 whitespace-nowrap rounded-lg bg-espresso px-3 py-2 text-xs text-ivory shadow-lg">
                  <p className="font-medium">{d.label}</p>
                  {d.values.map((v, j) => <p key={j}>{series.length > 1 ? `${series[j].name}: ` : ""}{format(v)}</p>)}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className="mt-1.5 flex gap-2">
        {data.map((d) => <span key={d.label} className="flex-1 text-center text-[11px] text-umber">{d.label}</span>)}
      </div>
      <table className="sr-only">
        <thead><tr><th>Period</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead>
        <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td>{d.values.map((v, j) => <td key={j}>{format(v)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
