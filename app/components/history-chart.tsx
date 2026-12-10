import history from "@/data/group_history.json";
import type { GroupId } from "@/lib/groups";
import { testFor, TEST_YEARS, validationFor, VAL_YEARS, type Period } from "@/lib/hrp";

type Point = { date: string; value: number };
type Series = { points: Point[]; end_value: number; worst_drop: number };

const W = 320;
const H = 200;
const PAD = { left: 44, right: 10, top: 10, bottom: 26 };

const data = history.groups as unknown as Record<string, Series | undefined>;

// Tiny line for the deck tile: only the shape, no labels.
export function Spark({ groupId }: { groupId: GroupId }) {
  const mine = data[String(groupId)];
  if (!mine || mine.points.length < 2) return null;
  const values = mine.points.map((p) => p.value);
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const step = 100 / (values.length - 1);
  const d = values.map((v, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)},${(30 - ((v - lo) / (hi - lo)) * 28 - 1).toFixed(1)}`).join("");
  return (
    <svg className="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

export function HistoryChart({ groupId, headingRef }: { groupId: GroupId; headingRef?: React.Ref<HTMLHeadingElement> }) {
  const mine = data[String(groupId)];

  if (!mine || mine.points.length < 2) {
    return (
      <section className="history" aria-label="Past results">
        <h1 className="card-title" tabIndex={-1} ref={headingRef}>
          How this mix did in the past
        </h1>
        <p className="history-note">The chart is not available right now. Everything else on this page still applies.</p>
      </section>
    );
  }

  const all = Object.entries(data).filter((entry): entry is [string, Series] => Boolean(entry[1]));
  const first = new Date(history.start).getTime();
  const last = new Date(history.end).getTime();
  const values = all.flatMap(([, s]) => s.points.map((p) => p.value));
  const maxV = Math.ceil(Math.max(...values) / 20) * 20;
  const minV = Math.floor(Math.min(...values) / 20) * 20;

  const x = (time: number) => PAD.left + ((time - first) / (last - first)) * (W - PAD.left - PAD.right);
  const y = (v: number) => PAD.top + (1 - (v - minV) / (maxV - minV)) * (H - PAD.top - PAD.bottom);
  const path = (s: Series) => s.points.map((p, i) => `${i ? "L" : "M"}${x(new Date(p.date).getTime()).toFixed(1)},${y(p.value).toFixed(1)}`).join("");

  const ticks = [minV, (minV + maxV) / 2, maxV];
  const startYear = Number(history.start.slice(0, 4));
  const endYear = Number(history.end.slice(0, 4));
  const years: number[] = [];
  for (let year = startYear + 1; year <= endYear; year += 1) if ((year - startYear) % 2 === 0) years.push(year);

  const summary = `In the past, $100 in this mix grew to $${mine.end_value.toFixed(0)} between ${startYear} and ${endYear}. Its biggest drop was ${Math.abs(mine.worst_drop)}%.`;

  return (
    <section className="history" aria-label="How this mix did in the past">
      <h1 className="card-title" tabIndex={-1} ref={headingRef}>
        How this mix did in the past
      </h1>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} className="grid" />
            <text x={PAD.left - 5} y={y(t) + 4} textAnchor="end" className="axis">
              ${t}
            </text>
          </g>
        ))}
        <text x={PAD.left} y={H - 6} textAnchor="start" className="axis">
          {startYear}
        </text>
        {years.filter((year) => year < endYear).map((year) => (
          <text key={year} x={x(Date.UTC(year, 0, 1))} y={H - 6} textAnchor="middle" className="axis">
            {year}
          </text>
        ))}
        <text x={W - PAD.right} y={H - 6} textAnchor="end" className="axis">
          {endYear}
        </text>
        {all
          .filter(([id]) => id !== String(groupId))
          .map(([id, s]) => (
            <path key={id} d={path(s)} className="line other" />
          ))}
        <path d={path(mine)} className="line mine" />
      </svg>
      <ul className="key">
        <li>
          <i className="key-line mine" aria-hidden="true" />
          This group
        </li>
        <li>
          <i className="key-line other" aria-hidden="true" />
          The other four groups
        </li>
      </ul>
      <p className="history-stats">
        {summary} <span className="history-note">A look back, not a promise.</span>
      </p>
      <Periods groupId={groupId} />
    </section>
  );
}

const pct = (value: number) => `${value < 0 ? "-" : ""}${Math.abs(value * 100).toFixed(1)}%`;
const dollars = (value: number) => `$${value.toFixed(0)}`;

// Two years of results next to simpler ways of splitting the same money.
function Recent({
  period,
  heading,
  intro,
  note,
  labelId,
}: {
  period: Period | null;
  heading: string;
  intro?: string;
  note: string;
  labelId: string;
}) {
  if (!period) return null;
  const { hrp, equalWeight, reference } = period;
  const rows = [
    { label: "This mix", outcome: hrp, mine: true },
    { label: "Same funds, equal split", outcome: equalWeight, mine: false },
    ...(reference ? [{ label: "Simple 60/40 (stocks and bonds)", outcome: reference, mine: false }] : []),
  ];
  const allLost = rows.every((row) => row.outcome.end_value_100 < 100);
  const allGained = rows.every((row) => row.outcome.end_value_100 > 100);
  const lead = allLost
    ? "Stocks and bonds fell together in these two years, so every option lost money. "
    : allGained
      ? "Every option grew in these two years. "
      : "";
  const versusSplit = hrp.end_value_100 > equalWeight.end_value_100 ? "This mix did better than an equal split of the same funds." : "This mix did not beat an equal split of the same funds.";
  const versusSixtyForty = reference
    ? ` Next to a simple 60/40 mix it ended ${hrp.end_value_100 >= reference.end_value_100 ? "higher" : "lower"}, and its biggest drop was ${Math.abs(hrp.max_drawdown) < Math.abs(reference.max_drawdown) ? "smaller" : "larger"}.`
    : "";
  return (
    <section className="recent" aria-labelledby={labelId}>
      <h2 id={labelId}>{heading}</h2>
      {intro ? <p className="history-note">{intro}</p> : null}
      <p>
        {lead}
        {versusSplit}
        {versusSixtyForty}
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">Option</th>
            <th scope="col">$100 became</th>
            <th scope="col">Biggest drop</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ label, outcome, mine }) => (
            <tr key={label} className={mine ? "mine" : undefined}>
              <th scope="row">{label}</th>
              <td>{dollars(outcome.end_value_100)}</td>
              <td>{pct(outcome.max_drawdown)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="history-note">{note}</p>
    </section>
  );
}

const yearsText = (years: string) => years.replace(" to ", " and ");

function Periods({ groupId }: { groupId: GroupId }) {
  const validation = validationFor(groupId);
  const test = testFor(groupId);
  return (
    <>
      <Recent
        period={validation}
        labelId="recent-validation"
        heading={`How it did in ${yearsText(VAL_YEARS)}`}
        note="Only two years, so a small sample. A look back, not a promise."
      />
      <Recent
        period={test}
        labelId="recent-test"
        heading={`The final test: ${yearsText(TEST_YEARS)}`}
        intro={`These two years were kept locked away until everything else was fixed, then used once to check the mixes. The line chart above stops in ${history.end.slice(0, 4)}, so ${yearsText(TEST_YEARS)} appear only here.`}
        note="Also only two years, and one test. A look back, not a promise."
      />
    </>
  );
}
