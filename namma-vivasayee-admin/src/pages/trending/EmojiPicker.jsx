import { EMOJIS } from "./posts.js";

export default function EmojiPicker({ t, selected, onPick, className = "emoji-row" }) {
  return (
    <div role="group" aria-label={t.reactPick} className={className}>
      {EMOJIS.map((e) => (
        <button key={e} type="button" className="emoji" aria-pressed={selected === e} onClick={() => onPick(e)}>
          {e}
        </button>
      ))}
    </div>
  );
}
