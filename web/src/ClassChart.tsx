import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
export default function ClassChart({
  data,
}: {
  data: { name: string; Attendance: number; Marks: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data}>
        <XAxis dataKey="name" fontSize={11} />
        <YAxis domain={[0, 100]} width={30} fontSize={11} />
        <Tooltip
          contentStyle={{
            background: "var(--card)",
            border: "1px solid var(--line)",
          }}
        />
        <Bar dataKey="Attendance" fill="#7160eb" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Marks" fill="#24af99" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
