import { useState } from "react";
import { Icon } from "./ui";

interface CallScreenProps {
  name: string;
  initial: string;
  onHangup: () => void;
  onMessages: () => void;
}

export function CallScreen({ name, initial, onHangup, onMessages }: CallScreenProps) {
  const [muted, setMuted] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(false);

  return <div className="call-screen">
    <span className="call-state">APPEL AUDIO SÉCURISÉ</span>
    <div className="call-avatar">{initial}</div>
    <h1>{name}</h1>
    <p>Provisions du mois · mission en cours</p>
    <div className="call-duration">02:14</div>
    <span className="call-privacy"><Icon name="shield" size={14} />Appel audio · non enregistré</span>
    <div className="call-actions">
      <button className={`call-control${muted ? " is-active" : ""}`} type="button" aria-pressed={muted} onClick={() => setMuted((value) => !value)}>
        <span><Icon name="mic" size={21} /></span><small>{muted ? "Activer micro" : "Muet"}</small>
      </button>
      <button className={`call-control${speakerEnabled ? " is-active" : ""}`} type="button" aria-pressed={speakerEnabled} onClick={() => setSpeakerEnabled((value) => !value)}>
        <span><Icon name="volume" size={21} /></span><small>Haut-parleur</small>
      </button>
      <button className="call-control" type="button" onClick={onMessages}>
        <span><Icon name="chat" size={21} /></span><small>Message</small>
      </button>
    </div>
    <button className="call-end" type="button" onClick={onHangup}><Icon name="phone" size={21} />Raccrocher</button>
  </div>;
}
