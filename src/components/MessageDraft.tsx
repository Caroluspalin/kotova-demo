// Muokattava viestiluonnos ja kopiointinappi. Viestiä ei lähetetä mihinkään (ei integraatioita).

import { useState } from "react";

export function MessageDraft({ text }: { text: string }) {
  const [draft, setDraft] = useState(text);
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="message">
      <label>Viestiluonnos asiakkaalle</label>
      <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={9} />
      <button onClick={copy}>{copied ? "Kopioitu" : "Kopioi viesti"}</button>
    </div>
  );
}
