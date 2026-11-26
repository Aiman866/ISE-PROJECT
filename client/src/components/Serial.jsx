// The item's number in the whole list (1, 2, 3 …), shown as a circle on the card's corner (S21).
export default function Serial({ n }) {
  if (!n) return null;
  return (
    <span className="serial" aria-label={`Number ${n}`}>
      {n}
    </span>
  );
}
