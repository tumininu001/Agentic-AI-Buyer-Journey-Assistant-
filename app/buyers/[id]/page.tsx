"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import styles from "./buyer.module.css";

type Buyer = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  budget: number;
  preferred_location: string;
  requirement: string;
  stage: string;
  source: string;
  updated_at: string;
};

type Property = { id: number; title: string; location: string; price: number; bedrooms: number; property_type: string; status: string };
type Match = Property & { match_score: number; match_label: string; within_budget: boolean | null; reasons: string[]; considerations: string[] };
type TimelineItem = { id: string; kind: string; summary: string; property_title: string | null; channel: string; created_at: string };

const API = "";
const money = (value: number) => `₦${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(value)}`;

export default function BuyerJourneyPage() {
  const params = useParams<{ id: string }>();
  const buyerId = params.id;
  const [buyer, setBuyer] = useState<Buyer | null>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [eventType, setEventType] = useState<"Viewing feedback" | "Agent note">("Viewing feedback");
  const [propertyId, setPropertyId] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    try {
      const [buyerResponse, timelineResponse, propertyResponse, matchResponse] = await Promise.all([
        fetch(`${API}/api/buyers/${buyerId}`),
        fetch(`${API}/api/buyers/${buyerId}/timeline`),
        fetch(`${API}/api/properties`),
        fetch(`${API}/api/buyers/${buyerId}/matches`),
      ]);
      if (!buyerResponse.ok || !timelineResponse.ok || !propertyResponse.ok || !matchResponse.ok) throw new Error("Could not load this buyer journey.");
      setBuyer(await buyerResponse.json());
      setTimeline(await timelineResponse.json());
      setProperties(await propertyResponse.json());
      setMatches((await matchResponse.json()).matches);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load this buyer journey.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [buyerId]);

  async function saveEvent(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const response = await fetch(`${API}/api/buyers/${buyerId}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event_type: eventType, property_id: propertyId ? Number(propertyId) : null, summary }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.detail === "string" ? result.detail : "Could not save this update.");
      setSummary("");
      setPropertyId("");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save this update.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}><a className={styles.brand} href="/">E <span>estateflow</span></a><a className={styles.backLink} href="/">← Back to workspace</a></header>
      {loading ? <div className={styles.centerMessage}>Loading buyer journey…</div> : !buyer ? <div className={styles.centerMessage}>{error || "Buyer not found."}<a href="/">Return to the workspace</a></div> : <>
        <section className={styles.profileHero}>
          <div className={styles.profileMain}><div className={styles.avatar}>{buyer.name.split(" ").slice(0, 2).map((word) => word[0]).join("").toUpperCase()}</div><div><p className={styles.eyebrow}>BUYER JOURNEY</p><h1>{buyer.name}</h1><p className={styles.contact}>{buyer.phone}{buyer.email ? ` · ${buyer.email}` : ""}</p></div></div>
          <span className={styles.stage}>{buyer.stage}</span>
        </section>

        {error && <div className={styles.error} role="alert">{error}</div>}
        <div className={styles.columns}>
          <section className={styles.card}>
            <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>BUYER REQUIREMENTS</p><h2>What they’re looking for</h2></div><span className={styles.source}>{buyer.source}</span></div>
            <div className={styles.requirementGrid}><div><small>Budget</small><strong>{money(buyer.budget)}</strong></div><div><small>Preferred area</small><strong>{buyer.preferred_location || "Not set"}</strong></div></div>
            <div className={styles.requirementText}><small>Requirements and preferences</small><p>{buyer.requirement || "No extra details recorded yet."}</p></div>
          </section>

          <section className={styles.card}>
            <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>RECORD AN UPDATE</p><h2>Viewing feedback or note</h2></div><span className={styles.noteIcon}>＋</span></div>
            <form className={styles.eventForm} onSubmit={(event) => void saveEvent(event)}>
              <label>Update type<select value={eventType} onChange={(event) => setEventType(event.target.value as "Viewing feedback" | "Agent note")}><option>Viewing feedback</option><option>Agent note</option></select></label>
              {eventType === "Viewing feedback" && <label>Property viewed<select value={propertyId} onChange={(event) => setPropertyId(event.target.value)}><option value="">Select a property (optional)</option>{properties.map((property) => <option value={property.id} key={property.id}>{property.title} · {property.location}</option>)}</select></label>}
              <label>{eventType === "Viewing feedback" ? "What did the buyer think?" : "Note"}<textarea value={summary} onChange={(event) => setSummary(event.target.value)} required minLength={3} maxLength={2000} rows={4} placeholder={eventType === "Viewing feedback" ? "Record what they liked, concerns, and what they want next…" : "Add a useful detail for the next conversation…"} /></label>
              <button className={styles.saveButton} disabled={saving}>{saving ? "Saving…" : "Save to buyer journey"}<span>→</span></button>
            </form>
          </section>
        </div>

        <section className={`${styles.card} ${styles.matchesCard}`}>
          <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>AGENCY INVENTORY</p><h2>Property matches</h2><p className={styles.matchIntro}>Ranked from the buyer’s recorded budget, preferred area, and stated requirements.</p></div><span className={styles.matchIcon}>⌂</span></div>
          {matches.length === 0 ? <div className={styles.emptyTimeline}>No available properties are in the agency inventory yet. Add an available property to compare it with this buyer’s requirements.</div> : <div className={styles.matchList}>{matches.slice(0, 5).map((match) => <article className={styles.matchItem} key={match.id}><div className={styles.matchMain}><div><div className={styles.matchTitle}><strong>{match.title}</strong><span className={`${styles.matchLabel} ${match.within_budget === false ? styles.overBudget : ""}`}>{match.match_label}</span></div><p>{match.location} · {match.bedrooms} bedrooms · {match.property_type}</p><b>{money(match.price)}</b></div><div className={styles.score}><strong>{match.match_score}%</strong><small>fit score</small></div></div>{match.reasons.length > 0 && <ul className={styles.reasonList}>{match.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}{match.considerations.length > 0 && <ul className={`${styles.reasonList} ${styles.considerations}`}>{match.considerations.map((reason) => <li key={reason}>{reason}</li>)}</ul>}</article>)}</div>}
          <p className={styles.matchFootnote}>These are explainable rule-based matches for agent review. They do not contact the buyer automatically.</p>
        </section>

        <section className={`${styles.card} ${styles.timelineCard}`}>
          <div className={styles.sectionHeading}><div><p className={styles.eyebrow}>BUYER HISTORY</p><h2>Journey timeline</h2></div><span className={styles.timelineCount}>{timeline.length} update{timeline.length === 1 ? "" : "s"}</span></div>
          {timeline.length === 0 ? <div className={styles.emptyTimeline}>There are no journey updates yet. Website enquiries, WhatsApp messages, and agent feedback will appear here.</div> : <div className={styles.timeline}>{timeline.map((item) => <article className={styles.timelineItem} key={item.id}><div className={`${styles.timelineMarker} ${item.kind === "WhatsApp message" ? styles.whatsappMarker : ""}`} /><div className={styles.timelineBody}><div className={styles.timelineTop}><strong>{item.kind}</strong><time>{new Date(item.created_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}</time></div>{item.property_title && <small className={styles.propertyRef}>{item.property_title}</small>}<p>{item.summary}</p><small className={styles.channel}>{item.channel}</small></div></article>)}</div>}
        </section>
      </>}
      <footer className={styles.footer}><span>EstateFlow</span><span>Keep the buyer’s context together as their journey progresses.</span></footer>
    </main>
  );
}
