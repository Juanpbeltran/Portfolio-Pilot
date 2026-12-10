import { HOUSEHOLDS, type Group } from "@/lib/groups";
import { MODEL_CHECK } from "@/lib/hrp";

function money(value: number): string {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
}

// Name, how common the group is, and what a typical household in it looks like.
export function GroupCard({ group, headingRef }: { group: Group; headingRef?: React.Ref<HTMLHeadingElement> }) {
  const typical = HOUSEHOLDS.find((household) => household.group === group.id);

  return (
    <section className="profile" aria-label={`Your group: ${group.name}`}>
      <p className="profile-kicker">Your group</p>
      <h1 className="group-name" tabIndex={-1} ref={headingRef}>
        {group.name}
      </h1>
      <p className="description">{group.description}</p>

      <div className="crowd">
        <div className="dots" role="img" aria-label={`About ${group.share} of every 100 households are in this group`}>
          {Array.from({ length: 100 }, (_, i) => (
            <i key={i} className={i < group.share ? "dot on" : "dot"} />
          ))}
        </div>
        <p>
          <strong>{group.share} of every 100</strong> households in the survey look like this.
        </p>
      </div>

      {typical ? (
        <dl className="typical">
          <div>
            <dt>Typical age</dt>
            <dd>{typical.age}</dd>
          </div>
          <div>
            <dt>Yearly income</dt>
            <dd>{money(typical.income)}</dd>
          </div>
          <div>
            <dt>Cash and savings</dt>
            <dd>{money(typical.liquid)}</dd>
          </div>
          <div>
            <dt>Debt</dt>
            <dd>{money(typical.debt)}</dd>
          </div>
        </dl>
      ) : null}

      <ModelCheck />
    </section>
  );
}

const outOf100 = (share: number) => Math.round(share * 100);

// How well the model placed households it had never seen (the single final test).
function ModelCheck() {
  const { n_test, accuracy, within_one, over_risk, severe_over_risk } = MODEL_CHECK;
  return (
    <section className="reliable" aria-labelledby="reliable-title">
      <h2 id="reliable-title">How reliable is this?</h2>
      <p>
        We checked the model on {n_test} households it had never seen. Of every 100 of them, about {outOf100(accuracy)} were placed in the right group, and about{" "}
        {outOf100(within_one)} in the right group or the next safer or riskier one.
      </p>
      <p>
        About {outOf100(over_risk)} of every 100 were placed in a riskier group than theirs.{" "}
        {severe_over_risk === 0 ? "None were placed two or more groups too risky." : `${(severe_over_risk * 100).toFixed(1)} of every 100 were placed two or more groups too risky.`}
      </p>
      <p className="history-note">So treat your group as a good guide, not a verdict. Your own situation can differ.</p>
    </section>
  );
}
