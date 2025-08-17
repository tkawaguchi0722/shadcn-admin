import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from 'recharts'
import type { RankingItem } from '../types'

interface OverviewProps {
  data: RankingItem[]
}

const CustomTick = (props: any) => {
  const { x, y, payload } = props;
  const text = payload.value;
  const maxCharsPerLine =4; // 日本語文字列4文字分
  const lines = [];
  
  for (let i = 0; i < text.length; i += maxCharsPerLine) {
    lines.push(text.slice(i, i + maxCharsPerLine));
  }
  
  return (
    <g transform={`translate(${x},${y})`}>
      {lines.map((line, index) => (
        <text 
          key={index}
          x={0} 
          y={index * 14 + 8}
          textAnchor="middle" 
          fill="#888888"
          fontSize="12"
        >
          {line}
        </text>
      ))}
    </g>
  );
};

export function Overview({ data }: OverviewProps) {
  return (
    <ResponsiveContainer width='100%' height={350}>
      <BarChart data={data} margin={{ bottom: 60 }}>
        <XAxis
          dataKey='name'
          stroke='#888888'
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tick={<CustomTick />}
          interval={0}
        />
        <YAxis
          stroke='#888888'
          fontSize={12}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value) => `${value}`}
        />
        <Bar
          dataKey='value'
          radius={[4, 4, 0, 0]}
          fill='#06C42C'
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
