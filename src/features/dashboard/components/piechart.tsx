'use client';

import {
  PieChart,
  ResponsiveContainer,
  Pie,
  Cell,
  Tooltip,
} from 'recharts';
import type { PieChartItem } from '../types';

// 緑の濃淡カラー（値の大きい順に濃く）
const COLORS = ['#166534', '#15803d', '#22c55e', '#4ade80', '#86efac', '#bbf7d0', '#dcfce6'];

// MBTI性格タイプ専用カラーマップ
const MBTI_COLORS: Record<string, string> = {
  'INTJ': '#1e3a8a', // 深い青（知的で戦略的）
  'ENTJ': '#dc2626', // 赤（リーダーシップと決断力）
  'INFP': '#a855f7', // ライトパープル（創造的で感受性豊か）
  'ENFP': '#f59e0b', // オレンジ（エネルギッシュで創造的）
  'ISTJ': '#6b7280', // グレー（実用的で安定）
  'ESTJ': '#a16207', // カーキ（組織的で責任感）
  'ISFJ': '#ec4899', // ピンク（温かく思いやりがある）
  'ESFJ': '#db2777', // 濃いピンク（社交的で協調性）
  'INTP': '#7c3aed', // 紫（論理的で独創的）
  'ENTP': '#059669', // エメラルド（革新的で適応性）
  'INFJ': '#065f46', // 深い緑（洞察力と共感性）
  'ENFJ': '#ea580c', // 暖かいオレンジ（カリスマ的で影響力）
  'ISTP': '#374151', // ダークグレー（実用的で独立）
  'ESTP': '#dc2626', // 明るい赤（行動的で社交的）
  'ISFP': '#be185d', // マゼンタ（芸術的で感受性）
  'ESFP': '#facc15', // 黄色（楽観的で表現豊か）
};

interface SimplePieChartProps {
  data: PieChartItem[];
}

// MBTIタイプかどうかを判定する関数
const isMBTIData = (data: PieChartItem[]): boolean => {
  return data.some(item => Object.keys(MBTI_COLORS).includes(item.name));
};

// 適切な色を取得する関数
const getColorForItem = (item: PieChartItem, index: number, isMBTI: boolean): string => {
  if (isMBTI && MBTI_COLORS[item.name]) {
    return MBTI_COLORS[item.name];
  }
  return COLORS[COLORS.length - 1 - (index % COLORS.length)];
};

// ✅ カスタムラベル（外側、項目名→改行→％、スタイル分け）
const renderCustomLabel = ({
  cx,
  cy,
  midAngle,
  outerRadius,
  percent,
  name,
}: any) => {
  const RADIAN = Math.PI / 180;
  const radius = outerRadius + 60; // 円の外に出す（線を長くして項目の重なりを防ぐ）
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="#1f2937" // Tailwind: text-gray-800
      textAnchor={x > cx ? 'start' : 'end'}
      dominantBaseline="central"
      fontFamily="ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial"
    >
      {/* 項目名（上） */}
      <tspan
        x={x}
        dy="-0.5em"
        fontSize={14} // Tailwind: text-sm
        fontWeight="500" // Tailwind: font-medium
      >
        {name}
      </tspan>
      {/* パーセンテージ（下） */}
      <tspan
        x={x}
        dy="1.2em"
        fontSize={18} // Tailwind: text-xl
        fontWeight="700" // Tailwind: font-bold
      >
        {(percent * 100).toFixed(0)}%
      </tspan>
    </text>
  );
};

export function SimplePieChart({ data }: SimplePieChartProps) {
  // データを値の小さい順にソート
  const sortedData = [...data].sort((a, b) => a.value - b.value);
  // MBTIデータかどうかを判定
  const isMBTI = isMBTIData(data);

  return (
    <div className="w-full md:px-4">
      <ResponsiveContainer width="100%" height={450}>
        <PieChart>
          <Pie
            data={sortedData}
            cx="50%"
            cy="50%"
            startAngle={90} // 頂点（12時の位置）から開始
            endAngle={450} // 右回りに一周
            innerRadius={60}
            outerRadius={120}
            labelLine={true} // 線を表示
            label={renderCustomLabel} // カスタムラベル適用
            dataKey="value"
          >
            {sortedData.map((item, index) => (
              <Cell key={`cell-${index}`} fill={getColorForItem(item, index, isMBTI)} />
            ))}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
