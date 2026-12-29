"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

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

type Property = {
  id: number;
  title: string;
  location: string;
  price: number;
  bedrooms: number;
  property_type: string;
  status: string;
};

type Message = {
  id: number;
  buyer_id: number;
  buyer_name: string;
  channel: string;
  direction: string;
  sender_phone: string;
  message_type: string;
  body: string;
  received_at: string;
};

const API = "";
const money = (value: number) => `₦${new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(value)}`;

export default function Home() {
  const [buyers, setBuyers] = useState<Buyer[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<"buyer" | "property" | null>(null);
  const [activeNav, setActiveNav] = useState("Overview");
  const [buyerSearch, setBuyerSearch] = useState("");
  const [saving, setSaving] = useState(false);

  async function refresh() {
    setError("");
    try {
      const [buyerResponse, propertyResponse, messageResponse] = await Promise.all([
        fetch(`${API}/api/buyers`),
        fetch(`${API}/api/properties`),
        fetch(`${API}/api/messages`),
      ]);
      if (!buyerResponse.ok || !propertyResponse.ok || !messageResponse.ok) throw new Error("The API did not return the workspace data.");
      setBuyers(await buyerResponse.json());
      setProperties(await propertyResponse.json());
      setMessages(await messageResponse.json());
    } catch {
      setError("Could not reach the app server. Make sure the web app is running, then refresh this page.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void refresh(); }, []);

  const available = useMemo(() => properties.filter((item) => item.status === "Available").length, [properties]);
  const followUps = useMemo(() => buyers.filter((buyer) => buyer.stage !== "Closed").length, [buyers]);
  const filteredBuyers = useMemo(() => {
    const needle = buyerSearch.trim().toLowerCase();
    if (!needle) return buyers;
    return buyers.filter((buyer) => [buyer.name, buyer.phone, buyer.preferred_location, buyer.requirement].some((value) => value.toLowerCase().includes(needle)));
  }, [buyers, buyerSearch]);
  const visibleBuyers = activeNav === "Buyers" ? filteredBuyers : filteredBuyers.slice(0, 5);
  const initials = (name: string) => name.split(" ").slice(0, 2).map((word) => word[0]).join("").toUpperCase();

  function navigate(item: string) {
    if (item === "Follow-ups") return;
    setActiveNav(item);
    const target = item === "Buyers" ? "buyers-section" : item === "Properties" ? "properties-section" : item === "Messages" ? "messages-section" : "page-top";
    document.getElementById(target)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function saveItem(event: FormEvent<HTMLFormElement>, kind: "buyer" | "property") {
    event.preventDefault();
    setSaving(true);
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch(`${API}/api/${kind === "buyer" ? "buyers" : "properties"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.detail ?? "Unable to save this record.");
      }
      setModal(null);
      await refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save this record.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">E</div><span>estateflow</span></div>
        <div className="workspace-switch"><div className="workspace-avatar">H</div><div><strong>Harbor Homes</strong><small>Agency workspace</small></div><span className="switch-caret">⌄</span></div>
        <p className="nav-label">WORKSPACE</p>
        <nav aria-label="Workspace navigation">
          {["Overview", "Buyers", "Properties", "Messages", "Follow-ups"].map((item, index) => (
            <button className={`nav-item ${activeNav === item ? "active" : ""}`} key={item} onClick={() => navigate(item)} disabled={item === "Follow-ups"} title={item === "Follow-ups" ? "This part is coming in a later build step" : undefined}>
              <span className="nav-icon">{["◫", "◎", "⌂", "◌", "↗"][index]}</span>{item}
              {item === "Messages" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="agent-card"><div className="agent-spark">✳</div><div><strong>AI assistant</strong><small>Planned workflow layer</small></div><span className="online-dot" /></div>
          <div className="user-profile"><div className="profile-avatar">AG</div><div><strong>Agency admin</strong><small>Workspace owner</small></div><span className="more">•••</span></div>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar"><div className="crumb">Workspace <span>/</span> <b>{activeNav}</b></div><div className="top-actions"><button className="icon-button" aria-label="Notifications">♧<i /></button><div className="top-avatar">AG</div></div></header>
        <div className="content-wrap" id="page-top">
          <div className="page-heading"><div><p className="eyebrow">YOUR WORKSPACE AT A GLANCE</p><h1>Good morning, Agency team <span>✦</span></h1><p className="heading-sub">Here’s what’s happening with your buyers and properties today.</p></div><button className="button primary" onClick={() => setModal(activeNav === "Properties" ? "property" : "buyer")}><span>＋</span> Add {activeNav === "Properties" ? "property" : "buyer"}</button></div>
          {error && <div className="notice error"><span>!</span>{error}<button onClick={() => void refresh()}>Retry</button></div>}
          <div className="stats-grid">
            <article className="stat-card"><div className="stat-top"><span>Active buyers</span><span className="stat-icon blue">◎</span></div><div className="stat-number">{loading ? "—" : buyers.length}<small className="stat-trend">in your workspace</small></div><div className="stat-foot"><span className="tiny-avatar-stack"><i>A</i><i>J</i><i>M</i></span><span>Buyer records</span></div></article>
            <article className="stat-card"><div className="stat-top"><span>Available properties</span><span className="stat-icon mint">⌂</span></div><div className="stat-number">{loading ? "—" : available}<small className="stat-trend">ready to match</small></div><div className="stat-foot"><span className="foot-indicator mint-indicator" />Agency inventory</div></article>
            <article className="stat-card"><div className="stat-top"><span>Open journeys</span><span className="stat-icon violet">↗</span></div><div className="stat-number">{loading ? "—" : followUps}<small className="stat-trend">not yet closed</small></div><div className="stat-foot"><span className="foot-indicator violet-indicator" />Across all stages</div></article>
            <article className="stat-card assistant-stat"><div className="stat-top"><span>Assistant suggestions</span><span className="stat-icon gold">✳</span></div><div className="stat-number">0<small className="stat-trend">not connected yet</small></div><div className="stat-foot"><span className="foot-indicator gold-indicator" />Nothing sends without approval</div></article>
          </div>

          <div className="section-row" id="buyers-section"><div><h2>Buyer journeys</h2><p>Recent buyers and where they are in the journey.</p></div><button className="text-button" onClick={() => navigate("Buyers")}>View all buyers <span>→</span></button></div>
          <section className="panel buyer-panel">
            <div className="table-toolbar"><div className="search-box"><span>⌕</span><input aria-label="Search buyers" placeholder="Search buyers or locations" value={buyerSearch} onChange={(event) => setBuyerSearch(event.target.value)} /></div><span className="table-count">{filteredBuyers.length} record{filteredBuyers.length === 1 ? "" : "s"}</span></div>
            <div className="table-scroll"><table><thead><tr><th>BUYER</th><th>REQUIREMENT</th><th>BUDGET</th><th>JOURNEY STAGE</th><th>LAST UPDATED</th><th /></tr></thead><tbody>
              {visibleBuyers.map((buyer) => <tr key={buyer.id}><td><div className="buyer-cell"><div className={`buyer-avatar tone-${buyer.id % 4}`}>{initials(buyer.name)}</div><div><strong><a className="buyer-link" href={`/buyers/${buyer.id}`}>{buyer.name}</a></strong><small>{buyer.phone} · {buyer.source}</small></div></div></td><td><strong>{buyer.preferred_location || "Location not set"}</strong><small className="secondary-line">{buyer.requirement || "Requirements to confirm"}</small></td><td className="budget-cell">{money(buyer.budget)}</td><td><span className={`stage-pill ${buyer.stage.toLowerCase().replaceAll(" ", "-")}`}>{buyer.stage}</span></td><td className="date-cell">{new Date(buyer.updated_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</td><td><button className="row-more" aria-label={`More options for ${buyer.name}`}>•••</button></td></tr>)}
              {!loading && filteredBuyers.length === 0 && <tr><td colSpan={6} className="empty-cell"><div className="empty-icon">◎</div><strong>{buyerSearch ? "No buyers match that search" : "No buyers yet"}</strong><span>{buyerSearch ? "Try another name, phone number, or location." : "Add your first buyer to start a journey record."}</span>{!buyerSearch && <button className="button subtle" onClick={() => setModal("buyer")}>＋ Add buyer</button>}</td></tr>}
              {loading && <tr><td colSpan={6} className="loading-cell">Loading buyer records…</td></tr>}
            </tbody></table></div>
            <div className="panel-footer"><span>Showing <b>{visibleBuyers.length}</b> of <b>{filteredBuyers.length}</b> buyers</span></div>
          </section>

          <div className="lower-grid">
            <section className="panel property-panel" id="properties-section"><div className="panel-heading"><div><h2>Property inventory</h2><p>Agency properties ready for matching.</p></div><button className="small-add" onClick={() => setModal("property")}>＋ Add property</button></div><div className="property-list">
              {properties.slice(0, 3).map((property, index) => <article className="property-item" key={property.id}><div className={`property-art art-${index % 3}`}><span>{property.property_type}</span><div className="house-shape"><i /><b /></div></div><div className="property-info"><div className="property-title"><strong>{property.title}</strong><span className="available-tag">{property.status}</span></div><p>⌖ {property.location} <span>·</span> {property.bedrooms} bedrooms</p><div className="property-price">{money(property.price)} <small>asking price</small></div></div><button className="row-more">•••</button></article>)}
              {!loading && properties.length === 0 && <div className="empty-property">Your inventory is empty. Add a property to start matching buyers.</div>}
              {loading && <div className="empty-property">Loading properties…</div>}
            </div></section>
            <section className="panel message-panel" id="messages-section"><div className="panel-heading"><div><h2>Recent messages</h2><p>Inbound WhatsApp messages linked to buyers.</p></div><span className="sparkle-badge">◌</span></div><div className="message-list">
              {messages.slice(0, 4).map((message) => <article className="message-item" key={message.id}><div className={`buyer-avatar tone-${message.buyer_id % 4}`}>{initials(message.buyer_name)}</div><div className="message-copy"><div className="message-topline"><strong>{message.buyer_name}</strong><time>{new Date(message.received_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}</time></div><p>{message.body}</p><small>{message.channel} · {message.sender_phone}</small></div></article>)}
              {!loading && messages.length === 0 && <div className="message-empty"><div className="message-empty-icon">◌</div><strong>No WhatsApp messages yet</strong><p>Once the Meta webhook is configured, incoming messages will appear here with their buyer record.</p></div>}
              {loading && <div className="message-empty">Loading messages…</div>}
            </div></section>
          </div>
          <section className="panel next-panel"><div className="panel-heading"><div><h2>Next best actions</h2><p>Suggestions for your team to review.</p></div><span className="sparkle-badge">✳</span></div><div className="action-empty"><div className="action-orbit"><span>✦</span></div><strong>Your assistant is getting ready</strong><p>As you add buyer conversations and viewing feedback, relevant next steps will appear here for your approval.</p></div><div className="approval-note"><span>✓</span> You stay in control. Outgoing messages need your approval.</div></section>
          <footer className="page-footer"><span>EstateFlow workspace</span><span>Buyer information is visible to your agency team only.</span></footer>
        </div>
      </section>

      {modal && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}><section className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-head"><div><p className="eyebrow">WORKSPACE RECORD</p><h2 id="modal-title">Add {modal === "buyer" ? "a buyer" : "a property"}</h2></div><button className="close-button" onClick={() => setModal(null)} aria-label="Close">×</button></div><p className="modal-description">{modal === "buyer" ? "Capture the buyer’s current requirements. You can update them as the conversation develops." : "Add a property your agency is authorized to offer."}</p><form onSubmit={(event) => void saveItem(event, modal)} className="record-form">
          {modal === "buyer" ? <><label>Buyer name<input name="name" required placeholder="e.g. Ada Okafor" /></label><div className="form-row"><label>Phone number<input name="phone" required placeholder="+234 …" /></label><label>Email <span className="optional">optional</span><input name="email" type="email" placeholder="buyer@email.com" /></label></div><div className="form-row"><label>Budget (₦)<input name="budget" type="number" min="0" required placeholder="45000000" /></label><label>Preferred location<input name="preferred_location" required placeholder="e.g. Lekki Phase 1" /></label></div><label>What are they looking for?<textarea name="requirement" rows={3} placeholder="Property type, bedrooms, must-haves…" /></label><label>Journey stage<select name="stage" defaultValue="New inquiry"><option>New inquiry</option><option>Qualified</option><option>Viewing scheduled</option><option>Viewed</option><option>Negotiation</option><option>Closed</option></select></label></> : <><label>Property title<input name="title" required placeholder="e.g. 3-bedroom terrace home" /></label><div className="form-row"><label>Location<input name="location" required placeholder="e.g. Ikeja GRA" /></label><label>Property type<input name="property_type" required placeholder="Terrace" /></label></div><div className="form-row"><label>Asking price (₦)<input name="price" type="number" min="0" required placeholder="68000000" /></label><label>Bedrooms<input name="bedrooms" type="number" min="0" required placeholder="3" /></label></div><label>Status<select name="status" defaultValue="Available"><option>Available</option><option>Reserved</option><option>Sold</option></select></label></>}
          {error && <div className="form-error">{error}</div>}<div className="modal-actions"><button type="button" className="button secondary" onClick={() => setModal(null)}>Cancel</button><button className="button primary" disabled={saving}>{saving ? "Saving…" : `Save ${modal}`}</button></div>
        </form></section></div>}
    </main>
  );
}
