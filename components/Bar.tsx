export default function Bar({ value }: { value: number }) {
  return (
    <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
      <div className="bar" style={{ width: 90 }}>
        <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
      <span>{value}%</span>
    </div>
  );
}
