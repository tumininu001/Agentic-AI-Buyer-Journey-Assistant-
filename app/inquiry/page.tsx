"use client";

import { FormEvent, useState } from "react";
import styles from "./inquiry.module.css";

const API = "";

export default function InquiryPage() {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submitInquiry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    try {
      const response = await fetch(`${API}/api/inquiries`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(typeof result?.detail === "string" ? result.detail : "Please check the details and try again.");
      setSent(true);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "We could not submit your request. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <a className={styles.brand} href="/" aria-label="EstateFlow home"><span>E</span>estateflow</a>
        <span className={styles.headerNote}>PROPERTY ENQUIRY</span>
      </header>
      <div className={styles.layout}>
        <section className={styles.intro}>
          <div className={styles.kicker}><span /> YOUR NEXT MOVE, MADE CLEARER</div>
          <h1>Tell us what home looks like for you.</h1>
          <p>Share a few details with the agency team. They can use your budget and preferences to look for suitable properties.</p>
          <div className={styles.promiseList}>
            <div><span>01</span><p><b>Share what matters</b><small>Budget, location, and the details you care about.</small></p></div>
            <div><span>02</span><p><b>The agency reviews your request</b><small>Your information is added to its buyer enquiries.</small></p></div>
            <div><span>03</span><p><b>Continue the conversation</b><small>The team can follow up using the contact details you provide.</small></p></div>
          </div>
          <div className={styles.localNote}><span>⌂</span><p><b>Agency enquiry page</b><small>This page demonstrates the website intake flow for the local project build.</small></p></div>
        </section>

        <section className={styles.formCard}>
          {sent ? <div className={styles.success} role="status"><div className={styles.successIcon}>✓</div><p className={styles.kicker}>REQUEST RECEIVED</p><h2>Thanks for sharing your requirements.</h2><p>Your enquiry has been added for the agency team to review. They can follow up using the contact details you provided.</p><button type="button" className={styles.secondaryButton} onClick={() => { setSent(false); setError(""); }}>Submit another enquiry</button></div> : <>
            <div className={styles.formIntro}><p className={styles.kicker}>START YOUR ENQUIRY</p><h2>Your property brief</h2><p>Fields marked with <b>*</b> are required.</p></div>
            <form onSubmit={(event) => void submitInquiry(event)} className={styles.form}>
              <label>Your name *<input name="name" required minLength={2} maxLength={120} autoComplete="name" placeholder="Full name" /></label>
              <div className={styles.row}>
                <label>Phone number *<input name="phone" required minLength={5} maxLength={40} autoComplete="tel" placeholder="+234 …" /></label>
                <label>Email <span>(optional)</span><input name="email" type="email" maxLength={160} autoComplete="email" placeholder="you@example.com" /></label>
              </div>
              <div className={styles.row}>
                <label>Budget (₦) *<input name="budget" type="number" min="0" step="any" required placeholder="Your approximate budget" /></label>
                <label>Preferred area *<input name="preferred_location" required minLength={2} maxLength={160} placeholder="City, neighbourhood, or area" /></label>
              </div>
              <label>What kind of property are you looking for?<textarea name="requirement" rows={4} maxLength={1000} placeholder="Property type, bedrooms, must-haves, or anything else that would help…" /></label>
              <label className={styles.consent}><input type="checkbox" required /><span>I agree that the agency may use these details to respond to this property enquiry.</span></label>
              {error && <div className={styles.error} role="alert">{error}</div>}
              <button className={styles.submitButton} disabled={sending}>{sending ? "Sending enquiry…" : "Send property enquiry"}<span>→</span></button>
              <p className={styles.privacy}>Please share only the information needed for this enquiry.</p>
            </form>
          </>}
        </section>
      </div>
      <footer className={styles.footer}><span>EstateFlow</span><span>Buyer enquiry experience</span></footer>
    </main>
  );
}
